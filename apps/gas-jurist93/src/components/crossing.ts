// Each turn is tangent to the adjoining sections. All three strokes use
// the same distance scale, including when rewinding a partially built turn.
export function crossing(svg:SVGSVGElement){
  const paths=Array.from(svg.querySelectorAll('path'));
  const curves=svg.querySelectorAll('radialGradient');
  const level=svg.querySelector('linearGradient')!;
  let arc=0,line=0,previous=-1;
  function size(dx:number,d:number){
    const w=Math.abs(dx),r=1.5*d;
    svg.style.width=w+'px';
    svg.style.transform=dx<0?'scaleX(-1)':'none';
    svg.setAttribute('stroke-width',String(d));
    level.setAttribute('y1',String(d));
    level.setAttribute('y2',String(2*d));
    curves.forEach((g,i)=>{
      g.setAttribute('r',String(2*d));
      g.setAttribute('cx',String(i?w-r:r));
      g.setAttribute('cy',String(i?2*r:0));
    });
    paths[0].setAttribute('d',`M0 -.5V0A${r} ${r} 0 0 0 ${r} ${r}`);
    paths[1].setAttribute('d',`M${r-.4} ${r}H${w-r+.4}`);
    paths[2].setAttribute('d',`M${w-r} ${r}A${r} ${r} 0 0 1 ${w} ${2*r}v.5`);
    arc=Math.PI*r/2;
    line=w-2*r;
    previous=-1;
  }
  function draw(f:number){
    if(f===previous)return;
    previous=f;
    const length=f*(arc*2+line);
    const progress=[length/arc,(length-arc)/line,(length-arc-line)/arc];
    paths.forEach((path,i)=>path.setAttribute('stroke-dashoffset',String(1-Math.max(0,Math.min(progress[i],1)))));
  }
  return {size,draw};
}
