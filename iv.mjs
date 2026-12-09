export const primes=Object.freeze([2,3,5,7,11,13,17,19]);
const isqrt=n=>{
 if(n<2n)return n;
 let x=n,y=(x+1n)>>1n;
 while(y<x){x=y;y=(x+n/x)>>1n}
 return x;
};
export function ivEntry(index){
 const p=primes[index], n=BigInt(p), whole=isqrt(n);
 const scale=1n<<32n;
 // floor(2^32 * sqrt(p)) minus the integral part times 2^32
 const word=Number(isqrt(n<<64n)-whole*scale);
 const approx=Math.sqrt(p), fraction=approx-Number(whole);
 return {p,word,root:approx.toFixed(12),fraction:fraction.toFixed(12),product:(fraction*Number(scale)).toFixed(6),register:'abcdefgh'[index]};
}
