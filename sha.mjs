const H = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225];
export const K = [1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221, 3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580, 3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986, 2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895, 666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037, 2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344, 430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779, 1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298];
export const hex=(x)=>(x>>>0).toString(16).padStart(8,'0');
export const by=(x)=>x.toString(16).padStart(2,'0');
export const enc=(x)=>new TextEncoder().encode(x);
export const ro=(x,n)=>(x>>>n)|(x<<(32-n));
export const s0=(x)=>(ro(x,7)^ro(x,18)^(x>>>3))>>>0;
export const s1=(x)=>(ro(x,17)^ro(x,19)^(x>>>10))>>>0;
export const S0=(x)=>(ro(x,2)^ro(x,13)^ro(x,22))>>>0;
export const S1=(x)=>(ro(x,6)^ro(x,11)^ro(x,25))>>>0;
export function hash(msg, trace=false){
 const N=Math.ceil((msg.length+9)/64)*64, bytes=new Uint8Array(N), view=new DataView(bytes.buffer);
 bytes.set(msg);bytes[msg.length]=128;
 view.setBigUint64(N-8,BigInt(msg.length)*8n);
 let state=H.slice(); const blocks=[];
 for(let off=0;off<N;off+=64){
  const w=Array(64);for(let i=0;i<16;i++)w[i]=view.getUint32(off+i*4);
  for(let i=16;i<64;i++)w[i]=(s1(w[i-2])+w[i-7]+s0(w[i-15])+w[i-16])>>>0;
  let [a,b,c,d,e,f,g,h]=state;const rounds=[];
  for(let i=0;i<64;i++){
   const ch=((e&f)^(~e&g))>>>0, maj=((a&b)^(a&c)^(b&c))>>>0, u=S1(e),v=S0(a);
   const t1=(h+u+ch+K[i]+w[i])>>>0,t2=(v+maj)>>>0;
   const old=trace?[a,b,c,d,e,f,g,h]:null;
   [a,b,c,d,e,f,g,h]=[(t1+t2)>>>0,a,b,c,(d+t1)>>>0,e,f,g];
   if(trace)rounds.push({old,new:[a,b,c,d,e,f,g,h],ch,maj,u,v,t1,t2});
  }
  const final=[a,b,c,d,e,f,g,h], out=state.map((v,i)=>(v+final[i])>>>0);
  if(trace)blocks.push({bytes:bytes.slice(off,off+64),w,rounds,state,final,out});
  state=out;
 }
 return {digest:state.map(hex).join(''),blocks};
}
export function diff(a,b){let n=0;for(let i=0;i<a.length;i++){let v=(a[i]^b[i])>>>0;while(v){v=(v&(v-1))>>>0;n++}}return n}
