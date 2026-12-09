const NS='http://www.w3.org/2000/svg';
const hero=document.querySelector('.hero');
const bench=hero.querySelector('.flip');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover: hover) and (pointer: fine)');
const quiet=document.getElementById('quiet');
const motionAllowed=()=>!reduce.matches&&!document.body.classList.contains('still');

function make(name,attrs={}){
 const el=document.createElementNS(NS,name);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 return el;
}
const display=make('svg',{
 class:'ambient-signal',viewBox:'0 0 390 285',preserveAspectRatio:'xMaxYMid meet','aria-hidden':'true',focusable:'false'
});
const trace=make('path',{
 class:'ambient-trace',d:'M27 110h56l20 20h26M16 135h56l25 25h32M269 91h13l30-31h48M269 156h33l21-24h61M269 183h19l39 34h27'
});
const frame=make('rect',{class:'ambient-frame',x:'129',y:'74',width:'140',height:'140',rx:'5'});
const pixels=make('g',{class:'ambient-pixels'});
display.append(trace,frame,pixels);
hero.append(display);

let frameRequest=0,x=0,y=0,stopPulse=0;
function clearHover(){
 if(frameRequest)cancelAnimationFrame(frameRequest);
 frameRequest=0;
 hero.classList.remove('ambient-tracking');
}
hero.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!fine.matches||!motionAllowed())return;
 x=e.clientX;y=e.clientY;
 if(frameRequest)return;
 frameRequest=requestAnimationFrame(()=>{
  frameRequest=0;
  const box=hero.getBoundingClientRect();
  hero.style.setProperty('--signal-x',Math.round(x-box.left)+'px');
  hero.style.setProperty('--signal-y',Math.round(y-box.top)+'px');
  hero.classList.add('ambient-tracking');
 });
},{passive:true});
hero.addEventListener('pointerleave',clearHover);
fine.addEventListener('change',clearHover);

function clearPulse(){
 clearTimeout(stopPulse);
 bench.classList.remove('ambient-energized');
 hero.classList.remove('ambient-pulse');
 pixels.replaceChildren();
}
document.addEventListener('sha:ambient-reset',clearPulse);
quiet.addEventListener('click',()=>{if(!motionAllowed()){clearHover();clearPulse()}});
reduce.addEventListener('change',()=>{if(!motionAllowed()){clearHover();clearPulse()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearHover();clearPulse()}});
document.addEventListener('sha:ambient-flip',()=>{
 if(!motionAllowed())return;
 const bits=[...document.querySelectorAll('#diffgrid > i')];
 if(!bits.some(cell=>cell.classList.contains('changed')))return;
 clearPulse();
 // The chip uses the same row-major 16×16 mapping as the visible digest grid.
 bits.forEach((cell,i)=>{
  if(!cell.classList.contains('changed'))return;
  const col=i%16,row=i>>4;
  const rect=make('rect',{x:(139+col*7.6).toFixed(1),y:(84+row*7.6).toFixed(1),width:'5.3',height:'5.3',rx:'.8','data-bit':i});
  rect.style.setProperty('--signal-delay',(Math.hypot(15-col,8-row)*28).toFixed(0)+'ms');
  pixels.append(rect);
 });
 // Flush the removed state so consecutive flips replay the one-shot pulse.
 void display.getBoundingClientRect();
 hero.classList.add('ambient-pulse');
 bench.classList.add('ambient-energized');
 stopPulse=setTimeout(clearPulse,1850);
});
