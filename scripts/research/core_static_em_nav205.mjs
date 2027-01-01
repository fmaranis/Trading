// NAV205 archived NAV82 data only. Node invocation: node scripts/research/core_static_em_nav205.mjs <NAV82.json> <plan.json> <result.json>
import fs from 'node:fs';
function sha256ASCII(s){
 const K=[],H=[];let i=2;while(K.length<64){if(Array.from({length:Math.floor(Math.sqrt(i))-1},(_,k)=>k+2).every(p=>i%p!==0)){if(H.length<8)H.push((Math.sqrt(i)%1*2**32)>>>0);K.push((Math.cbrt(i)%1*2**32)>>>0)}i++;}
 const bytes=[];for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c>127)throw Error("non-ascii");bytes.push(c)}const n=bytes.length*8;bytes.push(128);while(bytes.length%64!==56)bytes.push(0);for(let i=7;i>=0;i--)bytes.push(Math.floor(n/2**(8*i))%256);
 const rr=(x,y)=>(x>>>y)|(x<<(32-y)); for(let t=0;t<bytes.length;t+=64){const w=[];for(let i=0;i<16;i++)w[i]=(bytes[t+4*i]<<24)|(bytes[t+4*i+1]<<16)|(bytes[t+4*i+2]<<8)|bytes[t+4*i+3];for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(rr(a,7)^rr(a,18)^(a>>>3))+w[i-7]+(rr(b,17)^rr(b,19)^(b>>>10)))|0;}let [a,b,c,d,e,f,g,h]=H;for(let i=0;i<64;i++){let x=(h+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^(~e&g))+K[i]+w[i])|0,y=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b)^(a&c)^(b&c)))|0;[a,b,c,d,e,f,g,h]=[(x+y)|0,a,b,c,(d+x)|0,e,f,g]}[a,b,c,d,e,f,g,h].forEach((v,i)=>H[i]=(H[i]+v)|0)}return H.map(x=>(x>>>0).toString(16).padStart(8,"0")).join("");
}
function nav205(data,plan,sha256ASCII) {
 let checks=0;const ck=(b,m)=>{if(!b)throw Error(m);checks++};
 const expected={"IE0031786696":"2f9c2848bc438d19f729b8754e3c3c65f3ca6e12c1914eb4cb426742f842d110","IE00B5456744":"8c3f66a92a055507777a0ed911710f80e949bbbf97471d4a01396476625489c0","IE00BKV0W243":"cf7b44fde738474263978cef46e601c15a469dafed8d0eee268965e802e538fc","IE0007987708":"50349b1e0d95b8caeb5c4f3bf87901b899befe9368be1724177ea65343915bfd","IE0008248803":"7106e78323e79cfa3f479d9cead015bc426bc898c57c3e250bc7d164f219b800","IE00B03HD191":"6f5bf81e25625de5ef5746f0ac5afcd98ceffe49a0ae27e6e527639fedd83bf2","IE0007286036":"d35bdb74736461d41f852af597bf8d270a955b8f094a13bc2f7da0bc91b64eef","IE0032126645":"9ab00dd961908ca4dcf8ec934ca3a230d92173f16b7270440a2cb75fe0680dfc"};
 const abs=n=>n<0n?-n:n,gcd=(a,b)=>{a=abs(a);b=abs(b);while(b){[a,b]=[b,a%b]}return a||1n};
 const Q=(a,b=1n)=>{a=BigInt(a);b=BigInt(b);if(!b)throw Error("zero denominator");if(b<0n){a=-a;b=-b}let g=gcd(a,b);return[a/g,b/g]};
 const add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),sub=(a,b)=>Q(a[0]*b[1]-b[0]*a[1],a[1]*b[1]),mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]),div=(a,b)=>Q(a[0]*b[1],a[1]*b[0]),eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],cmp=(a,b)=>a[0]*b[1]-b[0]*a[1],absq=a=>Q(abs(a[0]),a[1]),val=a=>{let aa=abs(a[0]);let s=a[0]<0n?-1:1;return s*(Number(aa*1000000000000n/a[1])/1e12)};
 const one=Q(1),zero=Q(0),start=Q(10000),quant=x=>Math.round(x*1e6)/1e6, map={};
 ck(data.format==="CUSTODIA_CORE_NAV_PACKAGE_V1","format");for(const f of data.files){const id=f.name.replace(/\.csv$/,"");ck(!map[id]&&expected[id]===f.sha256&&sha256ASCII(f.csv)===expected[id],"exact file sha");const rows=f.csv.trimEnd().split("\n");ck(rows.shift()==="date,nav_eur","header");let prev="";map[id]=new Map();for(const line of rows){let [d,p]=line.split(",");ck(/^\d{4}-\d\d-\d\d$/.test(d)&&d>prev&&/^\d+(\.\d+)?$/.test(p),"ordered valid date price");const [a,b=""]=p.split(".");const px=Q(BigInt(a+b),10n**BigInt(b.length));ck(px[0]>0n,"positive");map[id].set(d,px);prev=d;}ck(prev===plan.end,"last date")}ck(Object.keys(map).length===8,"full universe");
 const run=(dates,prices,wPct,method,bp)=>{
  const w=Q(wPct,100),g= sub(one,w),f=Q(bp,10000),wf=wPct/100,ff=bp/10000;
  let sg=div(mul(start,g),prices[0][0]),se=div(mul(start,w),prices[1][0]),fees=zero,trades=0,fg=10000*(1-wf),fe=10000*wf,peak=10000,dd=0,curve=[],trace=[];
  for(let i=0;i<dates.length;i++){
   let A=mul(sg,prices[0][i]),B=mul(se,prices[1][i]),V=add(A,B);
   if(i){fg*=val(prices[0][i])/val(prices[0][i-1]);fe*=val(prices[1][i])/val(prices[1][i-1]);}
   if(i&&method==="ANNUAL_REBALANCE"&&dates[i].slice(0,4)!==dates[i-1].slice(0,4)&&wPct>0&&wPct<100){
    const direction=cmp(mul(w,V),B)>0n?1:-1;const signedF=mul(Q(direction),f);
    const post=div(sub(V,mul(signedF,sub(A,B))),add(one,mul(signedF,sub(mul(Q(2),w),one))));
    const a=mul(g,post),b=mul(w,post),notional=add(absq(sub(a,A)),absq(sub(b,B))),fee=mul(f,notional);
    ck(eq(sub(V,post),fee)&&eq(add(a,b),post)&&cmp(a,zero)>=0n&&cmp(b,zero)>=0n,"exact self financing + allocation");
    const fv=fg+fe;let lo=0,hi=fv;for(let j=0;j<70;j++){const v=(lo+hi)/2,fee0=ff*(Math.abs((1-wf)*v-fg)+Math.abs(wf*v-fe));if(v+fee0>fv)hi=v;else lo=v;}const pv=(lo+hi)/2;ck(Math.abs(val(post)-pv)<1e-8*Math.max(1,pv),"independent bisection");fg=(1-wf)*pv;fe=wf*pv;
    sg=div(a,prices[0][i]);se=div(b,prices[1][i]);fees=add(fees,fee);if(notional[0]!==0n){trades+=2;trace.push({date:dates[i],twoLegNotionalEUR:quant(val(notional)),feeEUR:quant(val(fee))})}
    A=a;B=b;V=post;
   }
   const v=val(V);ck(Math.abs(v-(fg+fe))<1e-8*Math.max(v,1),"independent wealth");ck(Math.abs(val(A)-fg)<1e-8*Math.max(v,1)&&Math.abs(val(B)-fe)<1e-8*Math.max(v,1),"independent holdings");peak=Math.max(peak,v);dd=Math.min(dd,v/peak-1);curve.push(v);
  }
  return {curve,endEUR:curve.at(-1),drawdownPct:dd*100,legCount:trades,feesEUR:val(fees),trace};
 };
 const cohorts=[];
 for(const c of plan.cohorts){let ids=Object.keys(map).filter(k=>c.name==="NAV82_RECENT"||k!=="IE00BKV0W243");let dates=[...map[ids[0]].keys()].filter(d=>ids.every(k=>map[k].has(d)));ck(dates.length===c.n&&dates[0]===c.from&&dates.at(-1)===plan.end,"exact common calendar");const prices=[plan.global,plan.em].map(k=>dates.map(d=>map[k].get(d)));const bench=run(dates,prices,0,"BUY_HOLD",0);const em=run(dates,prices,100,"BUY_HOLD",0);
  let rows=[];for(const w of plan.emWeightPct)for(const method of plan.methods)for(const fee of plan.feesBp){if(method==="BUY_HOLD"&&fee!==0)continue;const r=run(dates,prices,w,method,fee),years=(Date.parse(dates.at(-1))-Date.parse(dates[0]))/(86400000*365.2425);if(w===0)ck(Math.abs(r.endEUR-bench.endEUR)<1e-8,"global benchmark");if(w===100)ck(Math.abs(r.endEUR-em.endEUR)<1e-8,"em benchmark");
   if(method==="BUY_HOLD")for(let i=0;i<dates.length;i++)ck(Math.abs(r.curve[i]-((1-w/100)*bench.curve[i]+w/100*em.curve[i]))<1e-8*Math.max(1,r.curve[i]),"independent fixed share linear identity");
   const ys=[];let k=0;for(let i=1;i<dates.length;i++)if(i===dates.length-1||dates[i+1].slice(0,4)!==dates[i].slice(0,4)){ys.push({year:dates[i].slice(0,4),relativePP:quant(100*(r.curve[i]/r.curve[k]-bench.curve[i]/bench.curve[k]))});k=i}
   rows.push({weightEM:w,method,feeBpPerLeg:fee,endEUR:quant(r.endEUR),deltaEUR:quant(r.endEUR-bench.endEUR),cagrPct:quant(((r.endEUR/10000)**(1/years)-1)*100),drawdownPct:quant(r.drawdownPct),drawdownDeltaPP:quant(r.drawdownPct-bench.drawdownPct),legCount:r.legCount,feesEUR:quant(r.feesEUR),calendarRelativePP:ys,trace:r.trace});
  }
  cohorts.push({...c,end:dates.at(-1),globalEndEUR:quant(bench.endEUR),globalDrawdownPct:quant(bench.drawdownPct),emEndEUR:quant(em.endEUR),emDrawdownPct:quant(em.drawdownPct),rows});
 }
 return {schema:"NAV205_STATIC_GLOBAL_EM",scope:plan.scope,planSha256:sha256ASCII(JSON.stringify(plan)),inputs:expected,checks,cohorts};
}
if(sha256ASCII("abc")!=="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")throw Error("SHA vector");
const [source,plan,out]=process.argv.slice(2);if(!source||!plan||!out)throw Error("usage");
const result=nav205(JSON.parse(fs.readFileSync(source,"utf8")),JSON.parse(fs.readFileSync(plan,"utf8")),sha256ASCII);
fs.writeFileSync(out,JSON.stringify(result));console.log(result.checks);
