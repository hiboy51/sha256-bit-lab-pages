import {scheduleItems,showSum} from './explain-values.mjs';
import {hash,enc,by,hex,s0,s1,ro,K,diff} from './sha.mjs';
import {explain} from './guide.mjs';
import {roundRoute} from './round-route.mjs';
import {ivEntry,primes} from './iv.mjs';
import {chapters,activeRule,roundSteps} from './stage-layout.mjs';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const press=(node,on)=>node.setAttribute('aria-pressed',String(on));
const code=x=>'<code>'+x+'</code>';
const C=n=>hex(n);
const X=n=>'0x'+hex(n);
function sumMarkup(values,name){
 const s=showSum(values);
 return '<div class="current-output"><span class="tag">普通相加</span> '+code(s.raw)+'<br><strong>只保留低 32 位：</strong> '+code(name+' = '+s.word)+'</div>';
}
const toWord=i=>'<button class="micro-link" data-to-word="'+i+'">回到字表 · W'+i+'</button>';
const toMath=()=>'<button class="micro-link" data-to-math>返回当前演算</button>';

const message=()=>enc($('#input').value);
let flipped=false,bit=0,byteIndex=2;
function change(bytes,j,k){let out=bytes.slice();if(out.length)out[j]^=1<<k;return out}
function drawFlip(){
 const source=message(),v=change(source,byteIndex,bit),a=hash(source).digest,b=hash(v).digest;
 $('#original').textContent=a;
 $('#variant').textContent=flipped&&source.length?b:'等待翻转';
 let label='翻位后的摘要';
 if(flipped&&source.length){try{const z=new TextDecoder('utf-8',{fatal:true}).decode(v);if(/^[a-zA-Z0-9 ]{1,24}$/.test(z))label+=' / '+z}catch{}}
 $('#variantLabel').textContent=label;
 $('#inpBytes').replaceChildren();
 const tx=document.createTextNode(source.length+' 字节');
 $('#inpBytes').append(tx);
 if(source.length){
  const lab=document.createElement('label');lab.textContent=' · 查看字节 ';
  const sel=document.createElement('select');sel.id='byte';sel.setAttribute('aria-label','选择要翻位的字节');
  source.forEach((n,i)=>sel.add(new Option('第 '+(i+1)+' 个字节（0x'+by(n)+'）',String(i),false,i===byteIndex)));
  sel.onchange=()=>{byteIndex=+sel.value;flipped=false;drawFlip();$('#byte')?.focus();syncCustom()};
  lab.append(sel);$('#inpBytes').append(lab);
 }
 $('#inpBits').innerHTML=source.length?[7,6,5,4,3,2,1,0].map(k=>'<button data-bit="'+k+'" aria-label="选择第 '+k+' 位" aria-pressed="'+(bit===k)+'">'+((source[byteIndex]>>k)&1)+'</button>').join(''):'<span class="muted">空输入也有摘要，但没有可以翻转的位。</span>';
 $('#beforeBitsLabel').hidden=!source.length;
 const afterByte=$('#afterByte');
 if(flipped&&source.length){
  const left=source[byteIndex], right=v[byteIndex];
  const leftBit=(left>>bit)&1, rightBit=(right>>bit)&1;
  const row=[7,6,5,4,3,2,1,0].map(k=>'<span'+(k===bit?' class="changed-bit"':'')+'>'+((right>>k)&1)+'</span>').join('');
  afterByte.innerHTML='<span class="tag">翻转后 · 第 '+(byteIndex+1)+' 个字节</span><div class="bit-preview" aria-label="翻转后的二进制：'+right.toString(2).padStart(8,'0')+'">'+row+'</div><p class="muted">第 '+bit+' 位（从右边第 0 位数起）：<b>'+leftBit+' → '+rightBit+'</b>；十六进制 <code>'+by(left)+' → '+by(right)+'</code>。</p>';
 }else{
  afterByte.textContent=source.length?'点击下方按钮，查看这个字节翻转后的样子。':'';
 }
 $('#flip').disabled=!source.length;
 const aBits=Array.from(a).map(x=>parseInt(x,16)), bBits=Array.from(b).map(x=>parseInt(x,16));
 let grid='';for(let i=0;i<256;i++){const flag=flipped&&(((aBits[i>>2]^bBits[i>>2])>>(3-(i%4)))&1);grid+='<i'+(flag?' class="changed"':'')+'></i>'}
 $('#diffgrid').innerHTML=grid;
 $('#diffnum').textContent=flipped&&source.length?'256 位中有 '+diff(aBits,bBits)+' 位不同':'256 位摘要';
 $('#diffHint').textContent=flipped&&source.length?'每格代表摘要的 1 位。橙色格表示前后不同。':'每格代表摘要的 1 位。翻一位原文，看多少格变色。';
 $('[data-copy="variant"]').disabled=!(flipped&&source.length);
 $('#copyStatus').textContent='';
 if(!flipped)document.dispatchEvent(new Event('sha:ambient-reset'));

}
$('#inpBits').onclick=e=>{if(e.target.dataset.bit!=null){bit=+e.target.dataset.bit;flipped=false;drawFlip();$('#inpBits [data-bit="'+bit+'"]')?.focus();syncCustom()}};
$('#input').oninput=()=>{byteIndex=Math.max(0,message().length-1);flipped=false;drawFlip();syncCustom()};
$('#flip').onclick=()=>{flipped=true;drawFlip();document.dispatchEvent(new Event('sha:ambient-flip'))};
$('#reset').onclick=()=>{$('#input').value='abc';byteIndex=2;bit=0;flipped=false;drawFlip();syncCustom()};
$('#quiet').onclick=()=>{const on=document.body.classList.toggle('still');press($('#quiet'),on);$('#quiet').textContent=on?'开启动效':'关闭动效';if(on){stop();stopCollision()}};
all('[data-copy]').forEach(btn=>{btn.onclick=async()=>{
 const value=document.getElementById(btn.dataset.copy).textContent;
 try{await navigator.clipboard.writeText(value);$('#copyStatus').textContent='已复制摘要。'}
 catch{$('#copyStatus').textContent='浏览器未允许自动复制，可选中上方摘要手动复制。'}
};});
drawFlip();
let A,B,bytes,stage=0,step=0,timer=null,round=0,word=16,op='Ch';
const bounds=[4,63,255,2];
function refresh(){
 const p=$('#preset').value;
 bytes=p==='custom'?message():enc(p==='abc'?'abc':'a'.repeat(+p));
 const k=p==='custom'?byteIndex:Math.max(0,bytes.length-1),n=p==='custom'?bit:0;
 A=hash(bytes,true);B=hash(change(bytes,k,n),true);
 $('#block').replaceChildren(...A.blocks.map((_,i)=>new Option((i+1)+' / '+A.blocks.length,String(i))));
 $('#length').textContent=bytes.length+' 字节 · '+A.blocks.length+' 块';
 $('#compare-bit').textContent=bytes.length?'对比翻转第 '+(k+1)+' 个字节的第 '+n+' 位（最右为第 0 位）':'空输入没有可翻转的位';
 $('#compare').disabled=!bytes.length;
 if(!bytes.length)$('#compare').checked=false;
}
function syncCustom(){if($('#preset').value==='custom'){stop();refresh();drawStage()}}
function regs(v,accent=[],names='abcdefgh'){return '<div class="registers">'+v.map((x,i)=>'<span class="'+(accent.includes(i)?'accent':'')+'"><b>'+(names[i])+'</b><code>'+hex(x)+'</code></span>').join('')+'</div>'}
function stop(){if(timer){clearInterval(timer);timer=null}$('#play').textContent='播放'}
let seedIndex=0;
function seedView(){
 const v=ivEntry(seedIndex), cards=[
  ['开平方','√'+v.p+' ≈ '+v.root],
  ['去掉整数部分','≈ '+v.fraction],
  ['乘 2³²，再向下取整','≈ '+v.product+'；取 '+v.word],
  ['写成十六进制','0x'+hex(v.word)+' → '+v.register]
 ];
 return '<section class="seed-panel" aria-labelledby="seed-heading"><h3 id="seed-heading" tabindex="-1">八个初始工作值从哪来？</h3><p>SHA-256 标准取前八个质数：<strong>2、3、5、7、11、13、17、19</strong>。对每个质数开平方，去掉整数部分，只取小数部分最前面的 32 个<strong>二进制</strong>位。等价的算法是乘以 2³²，再向下取整。</p><div class="seed-choices" role="group" aria-label="选择一个初始工作值">'+primes.map((p,i)=>{const v=ivEntry(i);return '<button data-seed="'+i+'" aria-pressed="'+(seedIndex===i)+'" aria-label="推导工作值 '+v.register+'，质数 '+p+'"><span>'+v.register+' · √'+p+'</span><code>0x'+hex(v.word)+'</code></button>'}).join('')+'</div><ol class="seed-steps">'+cards.map(x=>'<li><strong>'+x[0]+'</strong><code>'+x[1]+'</code></li>').join('')+'</ol><p class="muted">小数只近似显示，最终整数按精确规则计算。这整组公开的固定值叫 <strong>H₀</strong>，依次装入 a 到 h。H₀ 不是某一个数；H_in[0] 才表示一组状态里的第一项。它们不是密钥，也不取自正文。消息内容从 W0 开始参与第一轮；第 2 块则沿用第 1 块的输出，不重新加载 H₀。<a href="https://csrc.nist.gov/pubs/fips/180-4/final">NIST FIPS 180-4 §5.3.3</a></p></section>';
}
function routeView(blocks,idx,i,isExpansion){
 const route=roundRoute(blocks,idx,i), n=i+1;
 const current=code('W'+i+' = '+hex(route.word));
 const prev=route.predecessor;
 const origins=prev
  ?'<p>来源：'+route.from+'。这一轮拿到的是它已经算好的 8 个值。</p>'
  :'<p>来源：'+route.from+'。这 8 个值取自前八个质数平方根的小数部分，<strong>不是</strong>从 W0 到 W7 取八个字。</p>';
 const stateLink=prev&&!isExpansion
  ?'<button data-route="'+[prev.block,prev.stage,prev.step].join(',')+'">'+(i?'查看上一轮输出':'查看上一块输出')+'</button>'
  :!prev&&!isExpansion?'<button data-seed-open>查看初始值怎么算</button>':'';
 return '<section class="round-route" aria-label="消息字和工作值如何接力"><h3 data-route-heading tabindex="-1">'+(isExpansion?'这 64 个字怎样交给下一步？':'第 '+n+' 轮从哪里拿数据？')+'</h3>'+
 (isExpansion?'<p>不是把 64 个字缩成 8 个。它们走两条不同的路：消息字按顺序每轮取一个，工作值每轮带着计算结果继续往下走。</p><div class="round-sequence" aria-label="消息字对应的轮次"><button data-route="'+[idx,1,0].join(',')+'">W0 供第 1 轮</button><button data-route="'+[idx,1,1].join(',')+'">W1 供第 2 轮</button><span>…</span><button data-route="'+[idx,1,63].join(',')+'">W63 供第 64 轮</button></div>':'')+
 '<div class="route-grid"><div class="route-word"><span class="tag">来自消息扩展 · 本轮取 1 个</span><div class="route-value">'+current+'</div><p>用在第 '+n+' 轮的 T1。'+(i<63?'下一轮换用 W'+(i+1)+'。':'本块的消息字到此用完。若还有下一块，下一块会从自己的 W0 开始。')+'</p>'+
 (isExpansion?'<button class="primary" data-route="'+[idx,2,i*4].join(',')+'">去第 '+n+' 轮看 W'+i+' 怎么用</button>':'<button data-route="'+[idx,1,i].join(',')+'">查看 W'+i+' 的来源</button>')+'</div>'+
 '<div class="route-state"><span class="tag">来自计算状态 · 本轮带入 8 个</span>'+origins+'<p class="route-sample">'+code('a = '+hex(route.old[0]))+'、'+code('b = '+hex(route.old[1]))+' … 共 8 个</p>'+stateLink+'</div></div>'+
 '<p class="route-caption">本轮用到旧的 a 到 h、本轮消息字 '+code('W'+i)+' 和轮常数 '+code('K'+i)+'。公式算出新的一组 a 到 h。</p>'+toMath()+'</section>';
}
function relevantOperations(q){return q===2?['Σ0','Maj']:['Σ1','Ch']}
function operationNotes(r,q){
 const operations={
 Ch:['逐位选择：e 的这一位是 1 就取 f 的同一位，否则取 g 的同一位。',[r.old[4],r.old[5],r.old[6],r.ch],['e','f','g','Ch(e,f,g)']],
 Maj:['逐位比较 a、b、c：同一个位置至少有两位是 1，结果才是 1。',[r.old[0],r.old[1],r.old[2],r.maj],['a','b','c','Maj(a,b,c)']],
 'Σ0':['把 a 分别循环右移 2、13、22 位，再把三份结果逐位异或。',[ro(r.old[0],2),ro(r.old[0],13),ro(r.old[0],22),r.v],['右旋 2 位','右旋 13 位','右旋 22 位','Σ0(a)']],
 'Σ1':['把 e 分别循环右移 6、11、25 位，再把三份结果逐位异或。',[ro(r.old[4],6),ro(r.old[4],11),ro(r.old[4],25),r.u],['右旋 6 位','右旋 11 位','右旋 25 位','Σ1(e)']]
 };
 const offered=relevantOperations(q), current=offered.includes(op)?op:offered[0];
 const [description,data,labels]=operations[current];
 return '<div class="mini-controls">'+offered.map(s=>'<button data-op="'+s+'" aria-pressed="'+(s===current)+'">'+s+'</button>').join('')+'</div><p>'+description+'</p>'+
 '<dl class="term-list">'+data.map((v,i)=>'<div><dt>'+labels[i]+'</dt><dd>'+code(X(v))+'</dd></div>').join('')+'</dl>'+
 (current==='Ch'||current==='Maj'?'<p class="muted">只看最右一位：'+data.slice(0,3).map(x=>x&1).join('、')+' 得到 '+(data[3]&1)+'。</p>':'<p class="muted">异或：同一位置的两位不同得 1，相同得 0。</p>');
}
function roundTerms(r,t,q){
 return q===1?[['h',r.old[7]],['Σ1(e)',r.u],['Ch(e,f,g)',r.ch],['K'+t,K[t]],['W'+t,A.blocks[+$('#block').value||0].w[t]]]:[['Σ0(a)',r.v],['Maj(a,b,c)',r.maj]];
}
function roundView(t,b,z,idx){
 const q=t%4,r=b.rounds[round],x=z.rounds[round],term=q===1||q===2?roundTerms(r,round,q):null;
 return '<div class="round-sim-head"><span class="tag">第 '+(round+1)+' 轮（公式里 t = '+round+'）</span><label>跳到轮次 <select id="roundsel" aria-label="跳到轮次">'+Array.from({length:64},(_,i)=>'<option value="'+i+'" '+(i===round?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label></div>'+
 '<div class="round-source-line"><span class="tag">轮前的 8 个工作值</span>'+(idx===0&&round===0?'<button class="micro-link" id="iv-origin" data-seed-open>固定初始值 H₀ · 查看推导</button>':'')+'</div>'+regs(r.old)+
 (term?'<dl class="term-list round-terms" aria-label="本步各项数值">'+term.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+code(X(v))+'</dd></div>').join('')+'</dl>':'')+
 (q===3?'<div class="round-output"><span class="tag">本轮输出 · 8 个新工作值</span>'+regs(r.new,[0,4])+'</div>':'')+
 ($('#compare').checked?'<details class="compare-pair" id="round-compare"'+(q===3?' open':'')+'><summary>对照两组轮后状态 · '+diff(r.new,x.new)+' / 256 位不同</summary>'+regs(x.new,x.new.flatMap((v,i)=>v!==r.new[i]?[i]:[]))+'<small>这里比较的是本轮输出，不是最终摘要。差异位数不一定逐轮增加。</small></details>':'');
}
function roundOverview(q){
 return '<div class="round-overview"><h4>每轮怎么更新这 8 个值？</h4><ol aria-label="每轮的四个演算步骤">'+
 roundSteps.map(([title,hint],i)=>'<li'+(i===q?' aria-current="step"':'')+'><span aria-hidden="true">'+(i+1)+'</span><div><strong>'+title+'</strong><small>'+hint+'</small></div></li>').join('')+'</ol></div>';
}
function briefMarkup(ch){
 return '<header class="chapter-brief"><h3 class="stage-title" tabindex="-1">'+ch.name+'</h3><dl><div><dt>目的</dt><dd>'+ch.purpose+'</dd></div><div><dt>输入</dt><dd>'+ch.input+'</dd></div><div><dt>输出</dt><dd>'+ch.output+'</dd></div></dl></header>';
}
function mainFormula(ch,k,info,lastBlock,b,opened){
 const rule=activeRule(k,step), q=step%4, readingRound=k===2&&q===0;
 const inline=k===2&&[1,2].includes(q)?operationNotes(b.rounds[round],q):
 k===1?'<p><code>σ0(x) = ROTR7(x) ⊕ ROTR18(x) ⊕ SHR3(x)</code><br><code>σ1(x) = ROTR17(x) ⊕ ROTR19(x) ⊕ SHR10(x)</code></p><p>ROTR 把移出的位绕回开头，SHR 从左边补零；⊕ 是异或：两位不同得 1，相同得 0。</p>':'';
 const quick=k===2?(q===2?'展开 Σ0、Maj':'展开 Σ1、Ch'):k===1?'展开 σ0、σ1':'';
 let work='<code>'+info.formula+'</code>',label='代入与结果';
 if(k===1&&step>=16){const terms=scheduleItems(b.w,step);work='<div class="term-equation">'+terms.map(v=>'<span>'+v.tag+' '+code(X(v.value))+'</span>').join('<b> + </b>')+'</div>'+sumMarkup(terms.map(v=>v.value),'W'+step)+toWord(step)}
 else if(k===1){work+='<br>'+toWord(step)}
 if(k===2){
  const r=b.rounds[round];
  if(q===1||q===2){work=sumMarkup(roundTerms(r,round,q).map(x=>x[1]),q===1?'T1':'T2');label='本步结果'}
  else if(q===0)label='本步读取的数据';
  else work=sumMarkup([r.t1,r.t2],'新 a')+sumMarkup([r.old[3],r.t1],'新 e');
 }
 if(k===3&&step===0)label='本步核对的输入';
 if(k===3&&step===1){
  const col=b.state.findIndex((v,i)=>showSum([v,b.final[i]]).overflow);
  work=sumMarkup([b.state[0],b.final[0]],'H_out[0]');
  if(col>0)work+=sumMarkup([b.state[col],b.final[col]],'H_out['+col+']');
 }
 return '<div class="bench-heading"><span class="guide-tag">演算台</span><h4>'+info.title+'</h4></div>'+
 (readingRound?'':'<div class="active-equation"><span class="tag">'+(rule<0?'接下来用的公式':'当前公式')+'</span><code>'+ch.rules[Math.max(0,rule)]+'</code></div>')+
 '<p class="step-copy">'+info.operation+'</p><div class="live-arithmetic"><span class="tag">'+label+'</span>'+work+'</div>'+
 (readingRound?'':'<p class="compact-legend">'+ch.legend+'</p>')+
 '<div class="inline-notes">'+(inline?noteBlock('inline-symbols',quick,inline,opened.has('inline-symbols')):'')+
 noteBlock('inline-rules',k===2?'本轮公式速查':'查看本阶段全部公式','<div class="quiet-rules">'+ch.rules.map(x=>code(x)).join('')+'</div>',opened.has('inline-rules'))+'</div>';
}
function noteBlock(id,title,body,open){
 return '<details class="stage-note" id="'+id+'"'+(open?' open':'')+'><summary>'+title+'</summary><div class="note-body">'+body+'</div></details>';
}
function drawStage(){
 const idx=+$('#block').value||0, b=A.blocks[idx], z=B.blocks[idx], out=$('#stage-sim');let body='';
 const notes=$('#stage-notes');
 const opened=new Set(all('#stage-notes details[open], #stage-math details[open]').map(e=>e.id));
 all('[data-stage]').forEach(x=>press(x,+x.dataset.stage===stage));
 $('#compare-wrap').hidden=stage<2;
 $('#seek').max=bounds[stage];$('#seek').value=step;
 $('#prev').disabled=step===0;$('#next').disabled=step===bounds[stage];
 if(stage===0){
  const N=bytes.length;
  body='<div class="two"><div><div class="bytegrid mono">'+Array.from(b.bytes,(v,i)=>{const j=idx*64+i,tail=A.blocks.length*64-8;const type=j<N?'message':j===N?'marker':j>=tail?'size':'zero';const need={message:0,marker:1,zero:2,size:3}[type];return '<span class="'+type+(step<need?' hidden':step===need?' reveal':'')+'">'+(step<need?'':by(v))+'</span>'}).join('')+'</div><p class="muted">蓝：原文；橙：追加的 1 位所在字节（80）；深蓝：长度字段。数值为十六进制。</p></div><div class="well"><strong>为什么 55 → 56 字节会多一块？</strong><p>一块有 64 字节。留 1 字节放结束标记、8 字节记原始长度，原文最多占 55 字节。到了 56 字节，长度字段放不下，就得另开一块。</p><div class="mini-controls"><button data-demo="55">看 55 字节</button><button data-demo="56">看 56 字节</button>'+(A.blocks.length>1?'<button data-block="'+((idx+1)%A.blocks.length)+'">切换块</button>':'')+'</div></div></div>';
 }else if(stage===1){
  word=step;
  const parts=scheduleItems(b.w,word);
  body='<div class="sim-heading"><h4>消息字 W0–W63</h4><span class="tag">完整字表 · 64 个</span></div>'+
   '<p class="word-legend muted"><span><i class="legend-current" aria-hidden="true"></i>选中的字</span><span><i class="legend-source" aria-hidden="true"></i>参与本次计算的字</span></p>'+
   '<div class="wordgrid wordgrid-full" role="group" aria-label="全部 64 个消息字">'+b.w.map((v,i)=>{
     const dep=parts.find(x=>x.i===i);
     return '<button class="'+(dep?'source':'')+(i<16?' raw-word':'')+'" data-word="'+i+'" aria-pressed="'+(i===word)+'" '+(dep?'aria-label="W'+i+'，第 '+dep.tag+' 项输入" ':'')+'title="'+hex(v)+'">W'+i+(dep?'<span class="source-index" aria-hidden="true">'+dep.tag+'</span>':'')+'</button>';
    }).join('')+'</div>'+
   '<div class="word-source"><span class="tag">'+(parts.length?'按公式顺序看四项输入':'取自当前块的四个字节')+'</span>'+
   (parts.length?'<div class="operands">'+parts.map(v=>'<div><span>'+v.tag+' '+(v.op?v.op+'(W'+v.i+')':'W'+v.i+' 原值相加')+'</span>'+code(X(v.raw)+(v.op?' → '+X(v.value):''))+'</div>').join('')+'</div>':
   '<p>'+code(Array.from(b.bytes.slice(4*word,4*word+4),by).join(' '))+'</p>')+'</div>';

 }else if(stage===2){
  round=Math.floor(step/4);body=roundView(step,b,z,idx);
 }else{
  const live=step>0?b.out:b.final, final=idx===A.blocks.length-1;
  body='<span class="tag">块起始 H_in</span>'+regs(b.state,[],'01234567')+'<span class="tag">第 64 轮后的工作值 V</span>'+regs(b.final,[],'01234567')+'<span class="tag">'+(step===0?'等待逐列相加':'块输出 H_out')+'</span>'+(step===0?'<p class="muted">点「下一步」完成相加。</p>':regs(live,[0],'01234567'))+(step===2?(final?'<p>这是最后一块，依序拼成 32 字节的摘要：</p><code class="digest">'+A.digest+'</code>':'<p>这八个值直接成为下一块的起始状态，不是给每个块各算一个独立摘要。</p><button data-block="'+(idx+1)+'">进入下一块</button>'):'')+
  ($('#compare').checked&&step>0?'<p>两份块输出有 '+diff(b.out,z.out)+' / 256 位不同</p>':'');
 }
 const info=explain({stage,step,bytes,blocks:A.blocks,idx});
 $('#stage-brief').innerHTML=briefMarkup(chapters[stage])+(stage===2?roundOverview(step%4):'');
 $('#stage-math').innerHTML=mainFormula(chapters[stage],stage,info,idx===A.blocks.length-1,b,opened);
 out.innerHTML=body;
 let supplements='';
 if(stage===1||stage===2){
  supplements+=noteBlock('route-note',stage===1?'补充：消息字与下一阶段的交接':'补充：本轮输入从哪里来',routeView(A.blocks,idx,stage===1?step:round,stage===1),opened.has('route-note'));
 }
 if(stage===2){
  if(idx===0&&round===0)supplements+=noteBlock('seed-note','补充：八个初始值如何得出',seedView()+toMath(),opened.has('seed-note'));
  supplements+=noteBlock('constant-note','补充：轮常数 K[t] 如何得出','<p>取前 64 个质数立方根的小数部分，分别取其前 32 个二进制位。例如第一个质数是 2，<code>K0 = floor((∛2 − 1) × 2³²) = 0x428a2f98</code>。</p><p>每轮使用自己对应的公开常数。这组数不是密钥；其选取规则可复现，并不单独证明算法安全。<a href="https://csrc.nist.gov/pubs/fips/180-4/final">NIST FIPS 180-4 §4.2.2</a></p>',opened.has('constant-note'));
 }
 notes.innerHTML=supplements;notes.hidden=!supplements;
 $('#counter').textContent=stage===2?'第 '+(round+1)+' / 64 轮 · 第 '+(step%4+1)+' / 4 步':(step+1)+' / '+(bounds[stage]+1);
}

function showMathOnPhone(moveFocus=false){
 if(stage!==1||!matchMedia('(max-width:760px)').matches)return false;
 const math=$('#stage-math');
 if(moveFocus)math.focus({preventScroll:true});
 requestAnimationFrame(()=>{
  const offset=$('.site').getBoundingClientRect().height+10;
  window.scrollTo({top:window.scrollY+math.getBoundingClientRect().top-offset,behavior:'instant'});
 });
 return true;
}
function gotoStage(n){stop();$('#stage-notes').replaceChildren();$('#stage-math').replaceChildren();stage=n;step=[0,16,0,0][n];drawStage()}
all('[data-stage]').forEach(el=>el.onclick=()=>{
 gotoStage(+el.dataset.stage);
 if(matchMedia('(min-width:761px)').matches)requestAnimationFrame(()=>{
  if($('#next').getBoundingClientRect().bottom<=window.innerHeight-12)return;
  const tabs=$('.stage-tabs'), offset=$('.site').getBoundingClientRect().height+10;
  window.scrollTo({top:window.scrollY+tabs.getBoundingClientRect().top-offset,behavior:'instant'});
 });
});
$('#preset').onchange=()=>{stop();refresh();drawStage()};
$('#block').onchange=()=>{stop();drawStage()};
$('#compare').onchange=()=>drawStage();
$('#seek').oninput=()=>{stop();step=+$('#seek').value;drawStage()};
$('#prev').onclick=()=>{stop();step=Math.max(0,step-1);drawStage();showMathOnPhone()};
$('#next').onclick=()=>{stop();step=Math.min(bounds[stage],step+1);drawStage();showMathOnPhone()};
$('#speed').onchange=()=>{if(timer){stop();$('#play').click()}};
$('#play').onclick=()=>{
 if(timer){stop();return}
 if(step>=bounds[stage])step=0;
 drawStage();$('#play').textContent='暂停';
 timer=setInterval(()=>{if(step>=bounds[stage])return stop();step++;drawStage();if(step>=bounds[stage])stop()},Number($('#speed').value))
};
function focusAt(el){
 if(!el)return;
 el.focus({preventScroll:true});
 requestAnimationFrame(()=>{const offset=$('.site').getBoundingClientRect().height+12;window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-offset,behavior:'instant'});});
}
function openNote(id){
 const el=document.getElementById(id);
 if(!el)return;
 el.open=true;focusAt(el.querySelector('summary'));
}
function stageClick(e){
 const x=e.target.closest('button');if(!x)return;
 if(x.dataset.toMath!=null){stop();const note=x.closest('details');if(note)note.open=false;focusAt($('#stage-math'));return}
 if(x.dataset.toWord!=null){stop();focusAt($('#stage [data-word="'+x.dataset.toWord+'"]'));return}
 if(x.dataset.noteJump!=null){stop();openNote(x.dataset.noteJump);return}
 if(x.hasAttribute('data-seed-open')){stop();openNote('seed-note');return}
 if(x.dataset.seed!=null){
  stop();seedIndex=+x.dataset.seed;drawStage();$('#stage-notes [data-seed="'+seedIndex+'"]')?.focus({preventScroll:true});return;
 }
 if(x.dataset.route!=null){
  stop();
  const [nextBlock,nextStage,nextStep]=x.dataset.route.split(',').map(Number);
  $('#block').value=String(nextBlock);stage=nextStage;step=nextStep;
  $('#stage-notes').replaceChildren();drawStage();$('.stage-title')?.focus();
  return;
 }
 if(x.dataset.word!=null){
  stop();step=+x.dataset.word;drawStage();
  if(!showMathOnPhone(true))$('#stage [data-word="'+step+'"]')?.focus({preventScroll:true});
 }
 if(x.dataset.op!=null){stop();op=x.dataset.op;drawStage();$('#stage-math [data-op="'+op+'"]')?.focus({preventScroll:true})}
 if(x.dataset.demo!=null){stop();$('#preset').value=x.dataset.demo;refresh();step=4;drawStage()}
 if(x.dataset.block!=null){stop();$('#block').value=x.dataset.block;if(stage===3)step=0;drawStage()}
}
$('#stage').onclick=stageClick;
$('#stage-notes').onclick=stageClick;
$('#stage').onchange=e=>{if(e.target.id==='roundsel'){stop();step=+e.target.value*4;drawStage();$('#roundsel')?.focus()}};
refresh();drawStage();
let width=8,found=null,seq=0,attempts=new Map(),walk=null,mode=0,salt=0;
function stopCollision(){if(walk){clearInterval(walk);walk=null}$('#auto').textContent='连续生成'}
function find(){
 if(found||width>16)return;
 const m='样本 '+salt+' · '+(++seq), h=hash(enc(m)).digest, k=h.slice(0,width/4);
 if(attempts.has(k))found={k,a:attempts.get(k),b:{m,h}};else attempts.set(k,{m,h});
}
function drawCollision(){
 const model=width>16,g=$('#buckets');
 g.classList.toggle('compact',width!==8);
 g.hidden=model;g.style.display=model?'none':'grid';
 const used=new Set(Array.from(attempts.keys(),k=>parseInt(k.slice(0,2),16))),hit=found?parseInt(found.k.slice(0,2),16):-1;
 g.innerHTML=model?'':Array.from({length:256},(_,i)=>'<i class="'+(i===hit?'hit':used.has(i)?'used':'')+'"></i>').join('');
 $('#bucketlegend').textContent=model?'模型模式，不运行碰撞搜索。':width===8?'一格一个桶。蓝色已占用，橙色表示重复。':'一个大格按前 8 位分组，包含 256 个不同的 16 位桶。两个样本进了同一个大格不算撞上，前 16 位都相同才算。';
 $('#findactions').hidden=model;$('#findactions').style.display=model?'none':'flex';
 $('#inc').disabled=!!found;$('#auto').disabled=!!found;
 const rr=$('#result');rr.classList.toggle('hot',!!found&&!model);
 if(model)rr.innerHTML='<strong>概率模型 / '+width+' 位</strong><p>生成约 1.18 × 2<sup>'+width/2+'</sup> 条不同消息时，至少有一对的前 '+width+' 位相同，概率约为一半。完整 SHA-256 的经典通用碰撞搜索量级是 2¹²⁸。</p>';
 else if(found)rr.innerHTML='<strong>试到第 '+seq+' 条：前 '+width+' 位相同（0x'+found.k+'）'+'</strong><p>两条不同消息的前 '+width+' 位相同，下面的完整摘要并不相同。</p>'+[found.a,found.b].map(q=>'<span class="tag">'+q.m+'</span><code class="digest"><mark>'+q.h.slice(0,width/4)+'</mark>'+q.h.slice(width/4)+'</code>').join('');
 else rr.innerHTML='<strong>已试 '+seq+' 条 · 尚未碰撞</strong><p>每次生成一条新消息，和此前所有消息比摘要的前 '+width+' 位。</p><p class="muted">试得越多越可能遇到重复，但没有固定次数。</p>';
}
function resetCollision(){stopCollision();found=null;seq=0;attempts=new Map();salt++;drawCollision()}
$('#width').onchange=()=>{width=+$('#width').value;resetCollision()};
$('#clear').onclick=resetCollision;
$('#inc').onclick=()=>{find();drawCollision()};
$('#auto').onclick=()=>{if(walk){stopCollision();return}$('#auto').textContent='暂停';walk=setInterval(()=>{for(let j=0;j<(width===8?1:12)&&!found;j++)find();if(found)stopCollision();drawCollision()},width===8?115:65)};
function drawMode(){
 all('[data-mode]').forEach(x=>press(x,+x.dataset.mode===mode));
 $('#mode').innerHTML=[
 '<div class="estimate">任意一对：经典通用搜索量级 2¹²⁸</div><p>第 100 条消息可以和前面 99 条比较。n 条有 n(n−1)/2 对，抽样数一多，机会就呈平方增长。这就是生日悖论。</p><p>按理想均匀模型，哪怕有 1 万亿份不同文件，出现任意一次偶然碰撞的概率也只有约 4 × 10⁻⁵⁴。</p>',
 '<div class="estimate">第二原像：原文件已经指定</div><p>要找另一份文件，且只允许和这一份原文件匹配。不能在一堆候选里任选两条，所以不能把生日悖论的 2¹²⁸ 直接套进来。</p><p>理想固定目标模型下，每次随机尝试的命中概率约 2⁻²⁵⁶。这是直觉模型，不是对所有消息长度的严格安全下界。</p>',
 '<div class="estimate">原像：只知道目标摘要</div><p>只给一个摘要，找任何能产生它的输入。对于理想的 256 位输出，经典通用搜索的量级是 2²⁵⁶。</p><p>但如果事先知道消息只能是几个常见密码，逐个正向计算就很容易。这和找到通用反推算法是两回事。</p>'
 ][mode]+'<small>这些是经典通用搜索估算或概率模型，不是对 SHA-256 安全性的数学证明。</small>';
}
all('[data-mode]').forEach(x=>x.onclick=()=>{mode=+x.dataset.mode;drawMode()});drawCollision();drawMode();
let verification=0;
const good=hash(enc('示例游戏安装包 v1.0 · 原版')).digest,bad=hash(enc('示例游戏安装包 v1.0 · 内容被替换')).digest;
function verify(){
 all('[data-verify]').forEach(x=>press(x,+x.dataset.verify===verification));
 $('#verdict').innerHTML='<div class="verify-outcome '+(verification===1?'failed':verification===2?'untrusted':'matched')+'"><span class="tag">校验结论</span><h3>'+['摘要一致','摘要不一致','摘要一致，但不能确认来源'][verification]+'</h3><p>'+['可信参考来自真正的发布者时，这种比对能核验文件完整性。','被换过的文件算出了另一份摘要。','对方同时换掉了文件和参考值。摘要相同并不代表文件来自你信任的发布者。'][verification]+'</p></div><details class="hash-details"><summary>查看用于比对的两份摘要</summary><div class="two"><div><span class="tag">手上文件的实际摘要</span><code class="digest">'+(verification?bad:good)+'</code></div><div><span class="tag">公布的参考摘要</span><code class="digest">'+(verification===2?bad:good)+'</code></div></div></details>';

}
all('[data-verify]').forEach(x=>x.onclick=()=>{verification=+x.dataset.verify;verify()});verify();
