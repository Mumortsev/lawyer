// Each WebP is a contact sheet of six consecutive frames from the Blender camera.
const sheets = 10;
const cells = 6;
const clamp = (x:number) => Math.min(1,Math.max(0,x));
const phase = (p:number,a:number,b:number) => clamp((p-a)/(b-a));

export function initPassage(){
  const track=document.querySelector<HTMLElement>('.passage');
  if(!track) return;
  const hero=track.querySelector<HTMLElement>('.hero')!;
  const canvas=track.querySelector('canvas')!;
  const context=canvas.getContext('2d');
  if(!context) return;
  const frames: (HTMLImageElement|undefined)[]=[];
  const media=matchMedia('(prefers-reduced-motion:no-preference) and (min-height:560px)');
  const network=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
  if(network?.saveData) return;
  const titles=Array.from(track.querySelectorAll<HTMLElement>('.inscription'));
  const copy=track.querySelector<HTMLElement>('.copy')!;
  let active=false, distance=0, pending=0, current=-1, loading=false, failed=false;
  async function load(){
    if(loading || !media.matches) return;
    loading=true;
    try{
      // Fetch out of order so fast swipes also have a near-by frame.
      for(const pair of [[0,5],[2,8],[1,3],[6,9],[4,7]]){
        if(!media.matches)break;
        await Promise.all(pair.map(async index=>{
          if(frames[index])return;
          const img=new Image();
          img.src=track!.dataset.source!+index+'.webp';
          await img.decode();
          frames[index]=img;
          update();
        }));
      }
    }catch{
      failed=true;
      resize();
    }finally{loading=false}
  }
  function draw(p:number){
    const target=Math.round(phase(p,.015,.96)*(sheets*cells-1));
    let closest=-1;
    for(let i=0;i<frames.length;i++){
      if(!frames[i])continue;
      const frame=Math.min(i*cells+cells-1,Math.max(i*cells,target));
      if(closest<0 || Math.abs(frame-target)<Math.abs(closest-target))closest=frame;
    }
    if(closest<0 || current===closest)return;
    const source=frames[Math.floor(closest/cells)]!;
    const w=canvas.width,h=canvas.height;
    const cell=closest%cells;
    context!.drawImage(source,(cell%3)*w,Math.floor(cell/3)*h,w,h,0,0,w,h);
    current=closest;
  }
  function update(){
    if(pending || !active)return;
    pending=requestAnimationFrame(()=>{
      pending=0;
      if(!active)return;
      const p=clamp(-track!.getBoundingClientRect().top/distance);
      hero.style.setProperty('--travel',String(p));
      hero.style.setProperty('--enter',String(phase(p,0,.16)));
      hero.style.setProperty('--exit',String(phase(p,.85,1)));
      copy.inert=p>=.16;
      draw(p);
      titles.forEach((text,i)=>{
        const local=(p-.12-i*.253)/.253;
        const alpha=phase(local,0,.22)*(1-phase(local,.76,1));
        text.style.opacity=String(alpha);
        text.style.transform='translateY('+((.5-clamp(local))*38)+'px)';
      });
    });
  }
  function resize(){
    active=!failed && media.matches && hero.offsetHeight<=innerHeight+6;
    track!.classList.toggle('running',active);
    distance=Math.max(1,track!.offsetHeight-hero.offsetHeight);
    if(active){load();update()}
    else{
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

// A case folder opens around its lower hinge while entering the viewport.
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
        const t=clamp((innerHeight-rect.top-Math.min(rect.height*.46,innerHeight*.23))/Math.min(rect.height*.87,innerHeight*.48));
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
