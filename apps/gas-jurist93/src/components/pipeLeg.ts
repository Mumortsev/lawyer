import {crossing} from './crossing';

export function pipeLeg(node:HTMLElement){
  const rack=node.querySelector<HTMLElement>('.sections')!;
  const bend=crossing(node.querySelector<SVGSVGElement>('.crossing')!);
  let pieces:HTMLElement[]=[];
  let from=0,to=0,across=0;
  let previous=-1;
  function size(start:number,x:number,y:number,corner:number,nextX:number,d:number,lead:number,lag:number){
    const length=corner-1.5*d-y;
    node.style.left=x+'px';
    node.style.top=y-start+'px';
    node.style.height=length+'px';
    bend.size(nextX-x,d);
    from=y+lead;
    to=corner-lag;
    across=2*lag;
    previous=-1;
    const count=Math.max(1,Math.round(length/Math.min(440,Math.max(225,innerHeight*.38))));
    if(count===pieces.length)return;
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
  function draw(front:number,terminal?:number){
    // Reserve a scroll interval at each boundary for the horizontal movement.
    const clamped=Math.min(1,Math.max(0,(front-to)/across));
    bend.draw(terminal??clamped*clamped*(3-2*clamped));
    const grown=Math.max(0,Math.min(1,(front-from)/(to-from)))*pieces.length;
    if(grown===previous)return;
    previous=grown;
    pieces.forEach((part,i)=>{
      const f=Math.min(1,Math.max(0,grown-i));
      const state=f===1?'yes':f===0?'no':'active';
      if(state!=='active' && part.dataset.finished===state)return;
      part.dataset.finished=state;
      part.style.setProperty('--cut',(100-100*f)+'%');
      part.style.setProperty('--lock',String(Math.max(0,(f-.8)*5)));
    });
  }
  return {size,draw};
}
