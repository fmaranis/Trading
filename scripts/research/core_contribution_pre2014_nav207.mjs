import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const sha=s=>createHash('sha256').update(s).digest('hex');
function simulate(plan, a, raw, b) {
let checks=0; const ok=(v,m)=>{checks++;if(!v)throw Error(m)};
const series={GLOBAL:{},USA:{},EUROPE:{},EUROZONE:{},JAPAN:{}}, half={};
const frac=s=>{const [n,d]=String(s).split('/').map(Number);return d?n/d:n};
for(const x of a.years){series.GLOBAL[x.year]=Math.round(Number(x.worldPct)*100);series.USA[x.year]=Math.round(Number(x.usaPct)*100);}
for(const f of b.funds.filter(f=>f.years)){
 const key=f.label.toUpperCase();const orig=raw.funds.find(x=>x.isin===f.isin);
 for(const y of f.years){const values=orig.reports.filter(r=>y.year>=r.start&&y.year<r.start+r.values.length).map(r=>[Number(r.values[y.year-r.start]),r.precision]);const p=values.sort((x,y)=>y[1]-x[1])[0];ok(p&&Math.abs(p[0]-frac(y.fundPct))<1e-10,"exact issuer value");for(const [v,d] of values)ok(Math.abs(v-p[0])<=0.5*10**(-d)+1e-10,"rounding agreement");series[key][y.year]=Math.round(p[0]*100)}
}
const S=10n**18n,N=10000n, toNum=x=>Number(x)/Number(S);
const rows=[],detail=[];
for(const [start,end] of plan.windows)for(const fee of plan.feesBP){
 const names=Object.keys(series).filter(k=>Array.from({length:end-start+1},(_,i)=>start+i).every(y=>Number.isInteger(series[k][y]))).concat(["FIXED","DEFICIT"]);
 for(const name of names){
  const keys=name==="FIXED"||name==="DEFICIT"?["GLOBAL","USA"]:[name], bal=keys.map(()=>0n), fl=keys.map(()=>0), lots=keys.map(()=>[]);
  let fees=0n,buys=0,tw=1,peak=1,dd=0, fTw=1, fFees=0;
  let cum=0;const trace=[];
  for(let y=start;y<=end;y++){
   const contribution=y===start?plan.initialEUR:plan.subsequentAnnualStartEUR, deposit=BigInt(contribution)*S;
   const prev=bal.reduce((x,y)=>x+y,0n), fprev=fl.reduce((x,y)=>x+y,0);
   let budgets=[deposit], fbudgets=[contribution];const rate=1-fee/10000;
   if(keys.length===2){
    let u=name==="FIXED"?deposit/5n:((prev+deposit*BigInt(10000-fee)/N)/5n-bal[1])*N/BigInt(10000-fee);
    u=u<0n?0n:u>deposit?deposit:u;budgets=[deposit-u,u];
    const v=name==="FIXED"?contribution*.2:Math.min(contribution,Math.max(0,((fprev+contribution*rate)*.2-fl[1])/rate));fbudgets=[contribution-v,v];
   }
   ok(budgets.reduce((a,b)=>a+b,0n)===deposit,"cash conservation");
   cum+=contribution;
   for(let j=0;j<keys.length;j++){
    const k=keys[j], net=budgets[j]*BigInt(10000-fee)/N, fnet=fbudgets[j]*rate;
    ok(budgets[j]>=0n,"no sale");
    ok(Math.abs(toNum(net)-fnet)<1e-8,"independent allocation");
    fees+=budgets[j]-net;fFees+=fbudgets[j]-fnet;if(budgets[j]>0n)buys++;
    const factor=1+series[k][y]/10000;
    lots[j].push({amount:fnet,year:y});
    bal[j]=(bal[j]+net)*BigInt(10000+series[k][y])/N;
    fl[j]=(fl[j]+fnet)*factor;
    const separate=lots[j].reduce((sum,l)=>{let v=l.amount;for(let t=l.year;t<=y;t++)v*=1+series[k][t]/10000;return sum+v},0);
    ok(Math.abs(toNum(bal[j])-fl[j])<1e-8,"independent float recurrence");ok(Math.abs(separate-fl[j])<1e-8,"independent contribution cohorts");
   }
   const total=toNum(bal.reduce((a,b)=>a+b,0n)),ft=fl.reduce((a,b)=>a+b,0);
   tw*=total/(toNum(prev)+contribution);fTw*=ft/(fprev+contribution);
   peak=Math.max(peak,tw);dd=Math.min(dd,tw/peak-1);
   ok(Math.abs(tw-fTw)<1e-10,"flow-adjusted TWR");ok(Math.abs(toNum(fees)-fFees)<1e-8,"fee reconciliation");
   trace.push({year:y,contribution,portfolioEUR:total,netFeesEUR:toNum(fees),twr:tw,usaWeight:keys.length===2?toNum(bal[1])/total:name==="USA"?1:0});
  }
  const terminal=trace.at(-1).portfolioEUR, n=end-start+1;
  const fv=r=>Array.from({length:n},(_,i)=>(i?3000:10000)*(1+r)**(n-i)).reduce((a,b)=>a+b,0);
  let lo=-.9999,hi=2;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(fv(m)<terminal)lo=m;else hi=m}const irr=(lo+hi)/2;
  ok(Math.abs(fv(irr)-terminal)<1e-7,"IRR residual");
  const baseline=name==="GLOBAL"?terminal:rows.find(r=>r.start===start&&r.feeBP===fee&&r.strategy==="GLOBAL").terminalEUR;
  rows.push({start,end,feeBP:fee,strategy:name,totalContributedEUR:cum,terminalEUR:terminal,differenceVsGlobalEUR:terminal-baseline,annualIRRPct:irr*100,annualTWRPct:(tw**(1/n)-1)*100,yearEndMaxDrawdownPct:dd*100,feesEUR:toNum(fees),buys,endingUSAWeightPct:trace.at(-1).usaWeight*100});
  detail.push({start,end,feeBP:fee,strategy:name,trace});
 }
}
for(const r of rows.filter(r=>r.strategy==="FIXED")){const g=rows.find(x=>x.start===r.start&&x.feeBP===r.feeBP&&x.strategy==="GLOBAL"),u=rows.find(x=>x.start===r.start&&x.feeBP===r.feeBP&&x.strategy==="USA");ok(Math.abs(r.terminalEUR-(.8*g.terminalEUR+.2*u.terminalEUR))<1e-8,"fixed weighted identity")}
return {checks,rows,detail};
}

const planText=readFileSync('docs/CORE_CONTRIBUTION_PRE2014_NAV207_PLAN.json','utf8');
const plan=JSON.parse(planText);
const paths=['docs/CORE_PRE2014_NAV199_RESULT.json','docs/CORE_REGIONAL_PRE2014_NAV201_INPUT.json','docs/CORE_REGIONAL_PRE2014_NAV201_RESULT.json'];
const inputs=paths.map((path,i)=>{const s=readFileSync(path,'utf8');if(sha(s)!==plan.sourceSHA256[i])throw Error('source changed '+path);return JSON.parse(s)});
const r=simulate(plan,...inputs);if(JSON.stringify(r)!==JSON.stringify(simulate(plan,...inputs)))throw Error('repeat mismatch');
console.log(JSON.stringify({schema:'NAV207_ANNUAL_CONTRIBUTION_HISTORICAL',planSHA256:sha(planText),...r},null,2));
