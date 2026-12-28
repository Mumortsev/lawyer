import {pipeLeg} from './pipeLeg';
import {springBend} from './springBend';

// Orthographic renders share one unit (the tube diameter). Only the actively
// extending section and its joint change during a typical scroll frame.
export function initPipeline(){
  const pipe=document.querySelector<HTMLElement>('.pipeline')!;
  const legs=Array.from(pipe.querySelectorAll<HTMLElement>('.leg'),pipeLeg);
  const inlet=pipe.querySelector<HTMLElement>('.inlet')!;
  const help=document.querySelector<HTMLElement>('#help')!;
  const results=document.querySelector<HTMLElement>('#results')!;
  const story=document.querySelector<HTMLElement>('.story')!;
  const stage=story.querySelector<HTMLElement>('.stage')!;
  const spring=stage.querySelector<HTMLButtonElement>('.chapters button:last-child')!;
  const bend=springBend(pipe.querySelector<SVGSVGElement>('.spring-bend')!);
  const box=document.querySelector<HTMLElement>('.callback')!;
  const circuit=box.querySelectorAll<SVGPathElement>('.trace path');
  const motion=matchMedia('(prefers-reduced-motion:no-preference)');
  const data=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
  const clamp=(v:number)=>Math.min(1,Math.max(0,v));
  const ease=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
  let origin=0,start=0,end=0,diameter=0;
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
    const center=target.left+w/2;
    const right=rail.left+rail.width/2;
    const left=document.body.clientWidth-right;
    const d=diameter;
    end=target.top-top;
    const first=help.getBoundingClientRect().top-top;
    const second=results.getBoundingClientRect().top-top;
    const band=Math.min(innerHeight*.16,200);
    legs[0].size(start,0,start+2*d,first,left-right,d,0,band);
    legs[1].size(start,left-right,first+1.5*d,second,0,d,band-1.5*d,band);
    legs[2].size(start,0,second+1.5*d,end-4*d,center-right,d,band-1.5*d,1.5*d);
    inlet.style.left=(center-right)+'px';
    // Two lights travel the same distance from the socket to the bottom centre.
    circuit.forEach((path,i)=>{
      const edge=i?w:0;
      const tangent=i?w-r:r;
      path.setAttribute('d',`M${w/2} 0H${tangent}Q${edge} 0 ${edge} ${r}V${h-r}Q${edge} ${h} ${tangent} ${h}H${w/2}`);
    });
    finish=Math.min(end-innerHeight*.34,document.documentElement.scrollHeight-innerHeight-8);
    begin=Math.min(end-innerHeight*.79,finish-innerHeight*.38);
    if(!pipe.dataset.ready) pipe.dataset.ready='true';
    pipe.style.top=start+'px';
    pipe.style.height=(end-start)+'px';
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
    legs[0].draw(reach);
    legs[1].draw(reach);
    legs[2].draw(reach,ease((phase-.22)/.32));
    if(phase===lastPhase)return;
    lastPhase=phase;
    const turn=ease((phase-.15)/.33);
    const attach=ease((phase-.54)/.15);
    pipe.style.setProperty('--turn',turn*255+'deg');
    pipe.style.setProperty('--reveal',String(ease((phase-.1)/.13)));
    pipe.style.setProperty('--elbow',String(ease((phase-.52)/.035)));
    pipe.style.setProperty('--join',String(attach));
    pipe.style.setProperty('--buckle',String(Math.sin(attach*Math.PI)));
    box.style.setProperty('--light',String(ease((phase-.67)/.32)));
    box.style.setProperty('--flash',String(Math.sin(clamp((phase-.64)/.36)*Math.PI)));
  }
  function update(){
    if(!frame)frame=requestAnimationFrame(paint);
  }
  function resize(){dirty=true;update();}
  const observer=new ResizeObserver(resize);
  for(const item of document.querySelectorAll('body, .story, .stage, .calendar, .chapters button:last-child, .callback, #documents, .paper, #help, #results, #steps, #contacts'))observer.observe(item);
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',resize);
  window.addEventListener('pageshow',resize);
  motion.addEventListener('change',resize);
  resize();
}
