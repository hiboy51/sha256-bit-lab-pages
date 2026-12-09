import {s0,s1,hex} from './sha.mjs';
export const numberLabels=['①','②','③','④'];
export function scheduleItems(w,t){
 if(t<16)return [];
 return [[t-2,'σ1',s1],[t-7,'',x=>x],[t-15,'σ0',s0],[t-16,'',x=>x]].map(([i,op,fn],n)=>({i,op,tag:numberLabels[n],raw:w[i],value:fn(w[i])}));
}
export function showSum(values){
 const raw=values.reduce((a,b)=>a+(b>>>0),0);
 return {raw:'0x'+raw.toString(16),word:'0x'+hex(raw),overflow:raw>0xffffffff};
}
