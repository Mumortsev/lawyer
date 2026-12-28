import {gallery} from './gallery';
const clamp = (x:number) => Math.min(1,Math.max(0,x));
const phase = (p:number,a:number,b:number) => clamp((p-a)/(b-a));

export function initPassage(){
  const track=document.querySelector<HTMLElement>('.passage');
  if(!track) return;
  const hero=track.querySelector<HTMLElement>('.hero')!;
  const canvas=track.querySelector('canvas')!;
  const media=matchMedia('(prefers-reduced-motion:no-preference) and (min-height:560px)');
  const network=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
  if(network?.saveData) return;
  const titles=Array.from(track.querySelectorAll<HTMLElement>('.inscription'));
  const copy=track.querySelector<HTMLElement>('.copy')!;
  let active=false, distance=0, pending=0, current=-1;
  let scene:ReturnType<typeof gallery>;
  let unavailable=false;
  // A single frame from the same camera replaces the final bay without WebGL2.
  function showStill(){
    if(!active || current<=0 || hero.querySelector('.final-frame'))return;
    const frame=new Image();
    frame.className='final-frame';
    frame.alt='';
    frame.src=import.meta.env.BASE_URL+'assets/hall/arrival.webp';
    canvas.after(frame);
  }
  function draw(p:number){
    if(p===current && (scene || unavailable || p===0))return;
    current=p;
    // The entrance render covers the first frame. Avoid compiling shaders
    // on initial load and when the visitor jumps straight to the services.
    if(!scene && (p===0 || track!.getBoundingClientRect().bottom<=0))return;
    if(!scene && !unavailable){
      scene=gallery(canvas,showStill);
      unavailable=!scene;
      canvas.hidden=!scene;
      scene?.resize();
    }
    if(unavailable)showStill();
    scene?.draw(phase(p,0,.98));
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    scene=undefined;
    unavailable=true;
    showStill();
    canvas.hidden=true;
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    unavailable=false;
    hero.querySelector('.final-frame')?.remove();
    resize();
  });
  window.addEventListener('pagehide',()=>{
    scene?.dispose();
    scene=undefined;
  });
  function update(){
    if(pending || !active)return;
    pending=requestAnimationFrame(()=>{
      pending=0;
      if(!active)return;
      const p=clamp(-track!.getBoundingClientRect().top/distance);
      hero.style.setProperty('--travel',String(p));
      hero.style.setProperty('--enter',String(phase(p,0,.16)));
      hero.style.setProperty('--exit',String(phase(p,.79,.98)));
      copy.inert=p>=.16;
      draw(p);
      titles.forEach((text,i)=>{
        const local=(p-.12-i*.222)/.222;
        const alpha=phase(local,0,.22)*(1-phase(local,.76,1));
        text.style.opacity=String(alpha);
        text.style.transform='translateY('+((.5-clamp(local))*38)+'px)';
      });
    });
  }
  function resize(){
    active=media.matches && hero.offsetHeight<=innerHeight+6;
    track!.classList.toggle('running',active);
    distance=Math.max(1,track!.offsetHeight-hero.offsetHeight);
    if(active){
      canvas.hidden=!scene;
      current=-1;
      scene?.resize();
      update();
    }
    else{
      canvas.hidden=true;
      scene?.dispose();
      scene=undefined;
      copy.inert=false;
      for(const key of ['--travel','--enter','--exit'])hero.style.removeProperty(key);
    }
  }
  media.addEventListener('change',resize);
  new ResizeObserver(resize).observe(hero);
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('pageshow',resize);
  resize();
}

// Keep the cover closed until the whole folder is in view on portrait screens.
const folders=Array.from(document.querySelectorAll<HTMLElement>('.home #praktika .record'));
if(folders.length && 'IntersectionObserver' in window){
  let pending=false;
  const visible=new Set<HTMLElement>();
  function fold(){
    if(pending || !visible.size)return;
    pending=true;
    requestAnimationFrame(()=>{
      pending=false;
      const rects=Array.from(visible,node=>({node,rect:node.getBoundingClientRect()}));
      for(const {node,rect} of rects){
        const start=Math.min(innerHeight*.55,Math.max(innerHeight*.45,innerHeight-rect.height));
        const end=Math.max(innerHeight*.27,start-Math.min(innerHeight*.25,rect.height*.8));
        const t=clamp((start-rect.top)/(start-end));
        node.style.setProperty('--fold',String(t*t*(3-2*t)));
        node.classList.add('fold');
      }
    });
  }
  const watcher=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const folder=entry.target as HTMLElement;
      if(entry.isIntersecting)visible.add(folder);
      else visible.delete(folder);
    }
    fold();
  },{rootMargin:'80px'});
  folders.forEach(node=>watcher.observe(node));
  window.addEventListener('scroll',fold,{passive:true});
  window.addEventListener('resize',fold);
}
