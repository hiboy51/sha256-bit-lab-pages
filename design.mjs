import {hash, enc} from './sha.mjs';

export function compareDesignRounds() {
 const left=hash(enc('abc'),true).blocks[0], right=hash(enc('abb'),true).blocks[0];
 return Array.from({length:65},(_,r)=>{
  const a=r?left.rounds[r-1].new:left.state, b=r?right.rounds[r-1].new:right.state;
  const bits=a.flatMap((x,j)=>Array.from({length:32},(_,i)=>((x^b[j])>>>(31-i))&1));
  return {bits,count:bits.reduce((sum,n)=>sum+n,0)};
 });
}
const chapter=typeof document==='undefined'?null:document.getElementById('design');
if(chapter){
 const range=chapter.querySelector('#design-round');
 const output=chapter.querySelector('#design-count');
 const grid=chapter.querySelector('#design-grid');
 const presets=Array.from(chapter.querySelectorAll('[data-design-round]'));
 const frames=compareDesignRounds();
 const bits=frames[0].bits.map(()=>document.createElement('i'));
 grid.append(...bits);
 function render(){
  const r=Number(range.value), frame=frames[r], label=r?'第 '+r+' 轮后':'混合前';
  range.setAttribute('aria-valuetext',label);
  output.value=label+'：256 位中有 '+frame.count+' 位不同';
  bits.forEach((cell,i)=>cell.classList.toggle('changed',!!frame.bits[i]));
  presets.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.designRound)===r)));
 }
 presets.forEach(btn=>btn.addEventListener('click',()=>{range.value=btn.dataset.designRound;render()}));
 range.addEventListener('input',render);
 render();
}
