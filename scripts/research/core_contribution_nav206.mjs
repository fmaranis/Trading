// NAV206 archive-only. Node: node scripts/research/core_contribution_nav206.mjs <NAV82.json> <plan.json> <result.json>
import fs from 'node:fs';
function sha256ASCII(s){
 const K=[],H=[];let i=2;while(K.length<64){if(Array.from({length:Math.floor(Math.sqrt(i))-1},(_,k)=>k+2).every(p=>i%p!==0)){if(H.length<8)H.push((Math.sqrt(i)%1*2**32)>>>0);K.push((Math.cbrt(i)%1*2**32)>>>0)}i++;}
 const bytes=[];for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c>127)throw Error("non-ascii");bytes.push(c)}const n=bytes.length*8;bytes.push(128);while(bytes.length%64!==56)bytes.push(0);for(let i=7;i>=0;i--)bytes.push(Math.floor(n/2**(8*i))%256);
 const rr=(x,y)=>(x>>>y)|(x<<(32-y)); for(let t=0;t<bytes.length;t+=64){const w=[];for(let i=0;i<16;i++)w[i]=(bytes[t+4*i]<<24)|(bytes[t+4*i+1]<<16)|(bytes[t+4*i+2]<<8)|bytes[t+4*i+3];for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(rr(a,7)^rr(a,18)^(a>>>3))+w[i-7]+(rr(b,17)^rr(b,19)^(b>>>10)))|0;}let [a,b,c,d,e,f,g,h]=H;for(let i=0;i<64;i++){let x=(h+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^(~e&g))+K[i]+w[i])|0,y=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b)^(a&c)^(b&c)))|0;[a,b,c,d,e,f,g,h]=[(x+y)|0,a,b,c,(d+x)|0,e,f,g]}[a,b,c,d,e,f,g,h].forEach((v,i)=>H[i]=(H[i]+v)|0)}return H.map(x=>(x>>>0).toString(16).padStart(8,"0")).join("");
}
function nav206(data,plan,sha) {
 const expected={"IE0031786696":"2f9c2848bc438d19f729b8754e3c3c65f3ca6e12c1914eb4cb426742f842d110","IE00B5456744":"8c3f66a92a055507777a0ed911710f80e949bbbf97471d4a01396476625489c0","IE00BKV0W243":"cf7b44fde738474263978cef46e601c15a469dafed8d0eee268965e802e538fc","IE0007987708":"50349b1e0d95b8caeb5c4f3bf87901b899befe9368be1724177ea65343915bfd","IE0008248803":"7106e78323e79cfa3f479d9cead015bc426bc898c57c3e250bc7d164f219b800","IE00B03HD191":"6f5bf81e25625de5ef5746f0ac5afcd98ceffe49a0ae27e6e527639fedd83bf2","IE0007286036":"d35bdb74736461d41f852af597bf8d270a955b8f094a13bc2f7da0bc91b64eef","IE0032126645":"9ab00dd961908ca4dcf8ec934ca3a230d92173f16b7270440a2cb75fe0680dfc"};
 const M=10n**19n,P=10000n,oneBP=10000n, map={};let checks=0;
 const ck=(ok,msg)=>{if(!ok)throw Error(msg);checks++},fval=x=>Number(x)/Number(M),quant=x=>Math.round(x*1e6)/1e6,clamp=(x,l,h)=>x<l?l:x>h?h:x;
 ck(data.format==="CUSTODIA_CORE_NAV_PACKAGE_V1","format");for(const f of data.files){const id=f.name.replace(/\.csv$/,"");ck(!map[id]&&sha(f.csv)===expected[id]&&f.sha256===expected[id],"exact csv");const rows=f.csv.trimEnd().split("\n");ck(rows.shift()==="date,nav_eur","header");let last="";map[id]=new Map();for(const line of rows){let [d,p]=line.split(",");ck(d>last&&/^\d{4}-\d\d-\d\d$/.test(d)&&/^\d+(\.\d{1,4})?$/.test(p),"ordered price");let [a,b=""]=p.split(".");const px=BigInt(a)*P+BigInt(b.padEnd(4,"0"));ck(px>0n,"positive");map[id].set(d,px);last=d}ck(last===plan.end,"last date")}ck(Object.keys(map).length===8,"no missing price files");
 function run(dates,ids,method,bp) {
  const num=ids.length,prices=ids.map(id=>dates.map(d=>map[id].get(d))),shares=Array(num).fill(0n),independent=Array(num).fill(0),feeBp=BigInt(bp),rate=bp/10000;let cash=0n,fees=0n,paid=0n,prev=0n,prevFloat=0,twr=1,peak=1,dd=0,altTwr=1,altPeak=1,altDD=0,operations=0,flows=[],curve=[],twrCurve=[],maxCash=0n;
  for(let i=0;i<dates.length;i++){
   let mark=shares.map((s,k)=>s*prices[k][i]);if(i)for(let k=0;k<num;k++)independent[k]*=Number(prices[k][i])/Number(prices[k][i-1]);
   let deposit=(i===0?BigInt(plan.initialEUR):dates[i].slice(0,7)!==dates[i-1].slice(0,7)?BigInt(plan.monthlyEUR):0n)*M;
   if(deposit){
    flows.push({date:dates[i],amount:Number(deposit/M)});paid+=deposit;cash+=deposit;
    const gross=cash,preMark=mark.reduce((s,x)=>s+x,0n),net=gross*oneBP/(oneBP+feeBp);
    const target=num===1?[net]:(()=>{let u=method==="CONTRIBUTION_REBALANCE"?clamp((preMark+net)*20n/100n-mark[1],0n,net):net*20n/100n;return [net-u,u]})();
    const floatDeposit=fval(deposit)/(1+rate),floatTotal=independent.reduce((s,x)=>s+x,0)+floatDeposit;
    let floatTargets=num===1?[floatDeposit]:(()=>{let u=method==="CONTRIBUTION_REBALANCE"?Math.max(0,Math.min(floatDeposit,floatTotal*.2-independent[1])):floatDeposit*.2;return [floatDeposit-u,u]})();
    ck(target.reduce((s,x)=>s+x,0n)===net&&target.every(x=>x>=0n),"cash allocated once");
    const priorCash=cash;let spent=0n,depositFees=0n;
    for(let k=0;k<num;k++){
     const px=prices[k][i],units=target[k]/px,notional=units*px;const fee=(notional*feeBp+oneBP-1n)/oneBP;
     // Net total rounded down; 1 last money unit fee rounding on each leg may exceed gross by one.
     // Reduce one least share unit if final amount would exceed residual.
     let q=units,b=notional,f=fee;if(b+f>cash){q-=1n;ck(q>=0n,"round correction");b=q*px;f=(b*feeBp+oneBP-1n)/oneBP}
     ck(b+f<=cash&&b>=0n&&f>=0n&&target[k]-b>=0n&&target[k]-b<=2n*px,"bounded rounding");
     shares[k]+=q;cash-=b+f;spent+=b;depositFees+=f;if(q>0n)operations++;independent[k]+=floatTargets[k];
    }
    ck(priorCash===cash+spent+depositFees,"integer cash self financing");fees+=depositFees;maxCash=cash>maxCash?cash:maxCash;
    ck(cash>=0n&&cash<=prices.reduce((sum,p)=>sum+2n*p[i],0n)+5n,"microscopic remainder");
   }
   mark=shares.map((q,k)=>q*prices[k][i]);const wealth=mark.reduce((s,x)=>s+x,cash),fw=independent.reduce((s,x)=>s+x,0);
   ck(wealth>0n&&cash>=0n&&mark.every(x=>x>=0n),"long-only positive");ck(Math.abs(fval(wealth)-fw)<=1e-8*Math.max(1,fw),"independent floated wealth");ck(mark.every((x,k)=>Math.abs(fval(x)-independent[k])<=1e-8*Math.max(1,fw)),"independent holding values");
   if(i===0){twr=fval(wealth)/plan.initialEUR;altTwr=fw/plan.initialEUR}else{twr*=fval(wealth-deposit)/fval(prev);altTwr*=(fw-fval(deposit))/prevFloat}
   ck(Math.abs(twr-altTwr)<=1e-8*Math.max(1,twr),"TWR independent");peak=Math.max(peak,twr);altPeak=Math.max(altPeak,altTwr);dd=Math.min(dd,twr/peak-1);altDD=Math.min(altDD,altTwr/altPeak-1);prev=wealth;prevFloat=fw;curve.push(fval(wealth));twrCurve.push(twr);
  }
  ck(Math.abs(dd-altDD)<1e-9,"drawdown independent");
  const years=flows.map(x=>(Date.parse(dates.at(-1))-Date.parse(x.date))/(86400000*365.2425)),terminal=curve.at(-1);
  function npvTerminal(r){return flows.reduce((s,x,i)=>s+x.amount*Math.pow(1+r,years[i]),0)-terminal}
  let l=-.99,h=5;ck(npvTerminal(l)<0&&npvTerminal(h)>0,"IRR bracket");for(let i=0;i<100;i++){let m=(l+h)/2;if(npvTerminal(m)>0)h=m;else l=m}let irr=(l+h)/2;
  const independentNPV=terminal/Math.pow(1+irr,years[0])-flows.reduce((s,x,i)=>s+x.amount/Math.pow(1+irr,years[0]-years[i]),0);
  ck(Math.abs(npvTerminal(irr))<1e-7*Math.max(1,terminal)&&Math.abs(independentNPV)<1e-7*Math.max(1,terminal),"IRR residual");
  return {method,ids,feeBpPerLeg:bp,terminalEUR:quant(terminal),contributedEUR:fval(paid),gainEUR:quant(terminal-fval(paid)),moneyWeightedPct:quant(irr*100),timeWeightedPct:quant((twr-1)*100),timeWeightedDrawdownPct:quant(dd*100),feesEUR:quant(fval(fees)),buyLegs:operations,contributionCount:flows.length,endingUSAWeightPct:num===2?quant(fval(shares[1]*prices[1].at(-1))/terminal*100):null,maxResidualCashEUR:fval(maxCash)};
 }
 const cohorts=[];for(const c of plan.cohorts){const ids=Object.keys(map).filter(k=>c.name==="NAV82_RECENT"||k!=="IE00BKV0W243");const dates=[...map[ids[0]].keys()].filter(d=>ids.every(k=>map[k].has(d)));ck(dates.length===c.n&&dates[0]===c.from&&dates.at(-1)===plan.end,"calendar");const rows=[];for(const bp of plan.feesBp){for(const id of ids)rows.push(run(dates,[id],"SINGLE_FUND",bp));rows.push(run(dates,["IE00B03HD191","IE0032126645"],"FIXED_BUYS",bp));rows.push(run(dates,["IE00B03HD191","IE0032126645"],"CONTRIBUTION_REBALANCE",bp));}
  for(const row of rows){const b=rows.find(x=>x.method==="SINGLE_FUND"&&x.ids[0]==="IE00B03HD191"&&x.feeBpPerLeg===row.feeBpPerLeg);ck(row.contributedEUR===b.contributedEUR&&row.contributionCount===b.contributionCount,"same contributions");row.deltaVsGlobalEUR=quant(row.terminalEUR-b.terminalEUR);row.ddDeltaPP=quant(row.timeWeightedDrawdownPct-b.timeWeightedDrawdownPct)}
  cohorts.push({...c,end:dates.at(-1),rows});
 }return {schema:"NAV206_MONTHLY_CONTRIBUTION_CORE",scope:plan.scope,planSha256:sha(JSON.stringify(plan)),inputs:expected,checks,cohorts};
}
const [source,plan,out]=process.argv.slice(2);if(!source||!plan||!out)throw Error('usage');const r=nav206(JSON.parse(fs.readFileSync(source,'utf8')),JSON.parse(fs.readFileSync(plan,'utf8')),sha256ASCII);fs.writeFileSync(out,JSON.stringify(r));console.log(r.checks);
