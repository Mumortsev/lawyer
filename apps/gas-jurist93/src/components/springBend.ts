// Local coordinates start at the left end of the spring underline. The
// terminal point is the centre of the first pipe section, two diameters down.
export function springBend(svg:SVGSVGElement){
  const ink=svg.querySelector<SVGPathElement>('.ink')!;
  const metal=svg.querySelector<SVGPathElement>('.metal')!;
  const arc=svg.querySelector<SVGPathElement>('.arc')!;
  const neck=svg.querySelector<SVGRectElement>('.neck')!;
  const round=svg.querySelector<SVGRadialGradientElement>('radialGradient')!;
  let diameter=0, radius=0, width=0, straight=0, last=-1;
  function size(buttonWidth:number,span:number,bore:number){
    diameter=bore;
    radius=1.5*bore;
    width=buttonWidth;
    straight=span-radius;
    // Keep the SVG in the margin between the timer and the button text.
    svg.style.left=(bore/2-span)+'px';
    svg.style.width=(span+bore/2)+'px';
    svg.style.height=2.6*bore+'px';
    round.setAttribute('cx',String(straight));
    round.setAttribute('cy',String(radius));
    round.setAttribute('r',String(2*bore));
    arc.setAttribute('stroke-width',String(bore));
    neck.setAttribute('x',String(span-bore/2));
    neck.setAttribute('y',String(radius-.25));
    neck.setAttribute('width',String(bore));
    last=-1;
  }
  function draw(progress:number,fixed:boolean){
    if(progress===last)return;
    last=progress;
    svg.style.visibility=progress>0?'visible':'hidden';
    if(!progress)return;
    const ease=(a:number,b:number)=>{
      const t=Math.min(1,Math.max(0,(progress-a)/(b-a)));
      return t*t*(3-2*t);
    };
    const x=width+(straight-width)*ease(0,.5);
    const volume=ease(.13,.5);
    const h=1+(diameter/2-1)*volume;
    // A static pipe must not mark spring as selected when another season is active.
    const from=fixed?Math.min(width,x-diameter):0;
    const taper=Math.min(x-from,diameter*4.5);
    const left=x-taper;
    const mid=left+taper*.55;
    const shape=`M${from} -1H${left}C${mid} -1 ${mid} ${-h} ${x} ${-h}V${h}C${mid} ${h} ${mid} 1 ${left} 1H${from}Z`;
    ink.setAttribute('d',shape);
    ink.setAttribute('opacity',String(1-volume));
    metal.setAttribute('d',shape);
    const angle=ease(.5,.91)*Math.PI/2;
    const tipX=straight+radius*Math.sin(angle);
    const tipY=radius*(1-Math.cos(angle));
    arc.setAttribute('d',angle?`M${straight-.25} 0H${straight}A${radius} ${radius} 0 0 1 ${tipX} ${tipY}`:'');
    neck.setAttribute('height',String((diameter*.5+.25)*ease(.91,1)));
  }
  return {size,draw};
}
