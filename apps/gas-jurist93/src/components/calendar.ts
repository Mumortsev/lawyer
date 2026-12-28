// One sheet per month. Progress between months advances the printed day.
// The interval is an illustration, independent of the visitor's time zone.
export function calendar(stage:HTMLElement){
  const months=['Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь','Январь','Февраль','Март','Апрель'];
  const offsets=months.map((_,i)=>(Date.UTC(2025,6+i,1)-Date.UTC(2025,6,1))/86400000);
  const month=stage.querySelector<HTMLElement>('#month')!;
  const elapsed=stage.querySelector<HTMLElement>('#elapsed')!;
  const leaf=stage.querySelector<HTMLElement>('.leaf')!;
  const under=stage.querySelector<HTMLElement>('.under')!;
  const year=(i:number)=>i<6?'2025':'2026';
  function print(sheet:HTMLElement,index:number,day:number){
    const value=String(day).padStart(2,'0');
    if(sheet.children[0].textContent!==months[index]){
      sheet.children[0].textContent=months[index];
      sheet.children[2].textContent=year(index);
    }
    if(sheet.children[1].textContent!==value)sheet.children[1].textContent=value;
  }
  let previous=-1, printed=-1;
  return (progress:number,moving:boolean)=>{
    const position=Math.round(progress*900)/100;
    const i=Math.floor(position), next=Math.min(i+1,9);
    const t=position-i, days=offsets[next]-offsets[i];
    // Switch the counter to the next month when the old page clears the date.
    const day=Math.round(Math.min(1,t/.93)*days);
    const count=offsets[i]+day;
    if(count!==previous || printed!==i){
      printed=i;
      previous=count;
      const show=day===days?next:i;
      month.textContent=months[show]+' '+year(show);
      const n=count%10;
      const word=count%100>=11 && count%100<=14?'дней':n===1?'день':n>1 && n<5?'дня':'дней';
      elapsed.textContent=count+' '+word;
      print(under,next,1);
      print(leaf,i,Math.min(day+1,days||1));
    }
    // A curled corner lifts first, then the paper detaches and falls away.
    const u=moving?Math.max(0,Math.min(1,(t-.52)/.46)):0;
    const lift=Math.sin(u*Math.PI);
    leaf.style.setProperty('--turn',`translate3d(${-95*u*u}%,${90*u*u*u}%,${lift*.7}em) rotateZ(${26*u*u}deg) rotateY(${-35*lift}deg) rotateX(${55*lift}deg)`);
    leaf.style.setProperty('--alpha',String(Math.min(1,(1-u)*3)));
    leaf.style.setProperty('--corner',(.1+.25*lift)+'em');
    leaf.style.setProperty('--curve',String(lift));
    leaf.style.setProperty('--lift',(.1*lift)+'em');
  };
}
