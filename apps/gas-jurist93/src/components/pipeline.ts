import {springBend} from './springBend';

// Orthographic renders share one unit (the tube diameter). Only the actively
// extending section and its joint change during a typical scroll frame.
export function initPipeline(){
  const pipe=document.querySelector<HTMLElement>('.pipeline')!;
  const rack=pipe.querySelector<HTMLElement>('.sections')!;
  const story=document.querySelector<HTMLElement>('.story')!;
  const stage=story.querySelector<HTMLElement>('.stage')!;
  const spring=stage.querySelector<HTMLButtonElement>('.chapters button:last-child')!;
  const bend=springBend(pipe.querySelector<SVGSVGElement>('.spring-bend')!);
  const box=document.querySelector<HTMLElement>('.callback')!;
  const circuit=box.querySelector<SVGPathElement>('.trace path')!;
  const motion=matchMedia('(prefers-reduced-motion:no-preference)');
  const data=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
  const clamp=(v:number)=>Math.min(1,Math.max(0,v));
  const ease=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
  let origin=0,start=0,end=0,diameter=0,pitch=0;
  let pieces:HTMLElement[]=[];
  let frame=0,dirty=true,begin=0,finish=0;
  let lastPhase=-1;
  function measure(){
    diameter=parseFloat(getComputedStyle(pipe).fontSize);
    const top=document.body.getBoundingClientRect().top;
    const source=spring.getBoundingClientRect();
    const rail=pipe.getBoundingClientRect();
    const hero=stage.getBoundingClientRect();
    const target=box.getBoundingClientRect();
    // At the end of sticky travel the source and page share a coordinate system.
    origin=story.getBoundingClientRect().bottom-top-hero.height;
    // The active underline is 2 CSS pixels tall.
    start=origin+(source.top-hero.top)+1;
    bend.size(source.width,rail.left+rail.width/2-source.left,diameter);
    const w=target.width,h=target.height,r=parseFloat(getComputedStyle(box).borderRadius);
    const port=Math.min(152,h*.36);
    end=target.top-top+port;
    // Measure the contour in CSS pixels so both rounded corners and dash length
    // are correct when the draft expands or the phone rotates.
    circuit.setAttribute('d',`M${w} ${port}V${h-r}Q${w} ${h} ${w-r} ${h}H${r}Q0 ${h} 0 ${h-r}V${r}Q0 0 ${r} 0H${w-r}Q${w} 0 ${w} ${r}Z`);
    finish=Math.min(end-innerHeight*.34,document.documentElement.scrollHeight-innerHeight-8);
    begin=Math.min(end-innerHeight*.79,finish-innerHeight*.38);
    if(!pipe.dataset.ready) pipe.dataset.ready='true';
    pipe.style.top=start+'px';
    pipe.style.height=(end-start)+'px';
    const length=end-start-4*diameter;
    const count=Math.max(2,Math.round(length/Math.min(440,Math.max(225,innerHeight*.38))));
    pitch=length/count;
    if(count!==pieces.length){
      pieces=Array.from({length:count},(_,i)=>{
        const section=document.createElement('div');
        section.className='section';
        section.style.top=(i*100/count)+'%';
        section.style.height=(100/count)+'%';
        if(i%3===0 && i!==count-1){
          const label=document.createElement('b');
          label.textContent='ГАЗ';
          section.appendChild(label);
        }
        return section;
      });
      rack.replaceChildren(...pieces);
    }
  }
  function paint(){
    frame=0;
    if(dirty){measure();dirty=false;}
    const fixed=!motion.matches || !!data?.saveData;
    const y=scrollY;
    const sourceProgress=y-origin;
    const phase=fixed?1:clamp((y-begin)/(finish-begin));
    const travel=Math.min(180,innerHeight*.21);
    bend.draw(fixed?1:clamp(sourceProgress/travel),fixed);
    const after=Math.max(0,sourceProgress-travel);
    const tip=start+2*diameter+after;
    const front=tip+(y+innerHeight*.65-tip)*ease(after/(innerHeight*.45));
    const reach=front+(end-front)*ease(phase/.22);
    const grown=(reach-(start+2*diameter))/pitch;
    for(let i=0;i<pieces.length;i++){
      const part=pieces[i];
      const f=clamp(grown-i);
      const state=f===1?'yes':f===0?'no':'active';
      if(state!=='active' && part.dataset.finished===state)continue;
      part.dataset.finished=state;
      part.style.setProperty('--cut',(100-100*f)+'%');
      part.style.setProperty('--lock',String(ease((f-.8)/.2)));
    }
    if(phase===lastPhase)return;
    lastPhase=phase;
    const turn=ease((phase-.15)/.33);
    const attach=ease((phase-.44)/.21);
    pipe.style.setProperty('--turn',turn*255+'deg');
    pipe.style.setProperty('--reveal',String(ease((phase-.1)/.13)));
    pipe.style.setProperty('--elbow',String(ease((phase-.20)/.1)));
    pipe.style.setProperty('--join',String(attach));
    pipe.style.setProperty('--buckle',String(Math.sin(attach*Math.PI)));
    box.style.setProperty('--light',String(ease((phase-.62)/.36)));
    box.style.setProperty('--flash',String(Math.sin(clamp((phase-.58)/.42)*Math.PI)));
  }
  function update(){
    if(!frame)frame=requestAnimationFrame(paint);
  }
  function resize(){dirty=true;update();}
  const observer=new ResizeObserver(resize);
  for(const item of document.querySelectorAll('body, .story, .stage, .calendar, .chapters button:last-child, .callback, #documents, .paper, #steps, #contacts'))observer.observe(item);
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',resize);
  window.addEventListener('pageshow',resize);
  motion.addEventListener('change',resize);
  resize();
}
