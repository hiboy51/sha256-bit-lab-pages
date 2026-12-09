// The message schedule and the running state are distinct input streams.
export function roundRoute(blocks, blockIndex, roundIndex){
 const block=blocks[blockIndex];
 let from, predecessor;
 if(roundIndex>0){
  from='第 '+roundIndex+' 轮的输出';
  predecessor={block:blockIndex,stage:2,step:(roundIndex-1)*4+3};
 }else if(blockIndex>0){
  from='第 '+blockIndex+' 块的输出 H';
  predecessor={block:blockIndex-1,stage:3,step:2};
 }else{
  from='标准规定的固定初始值 H₀';
  predecessor=null;
 }
 return {word:block.w[roundIndex], old:block.rounds[roundIndex].old,newValues:block.rounds[roundIndex].new,from,predecessor};
}
