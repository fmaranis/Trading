import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const sha=s=>createHash("sha256").update(s).digest("hex");
function compute(plan, source){
 let checks=0;const ck=(b,m)=>{checks++;if(!b)throw Error(m)};
 const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a||1n};
 const q=(n,d=1n)=>{if(d<0n){n=-n;d=-d}const g=gcd(n,d);return [n/g,d/g]};
 const add=(a,b)=>q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),neg=a=>[-a[0],a[1]],sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>q(a[0]*b[0],a[1]*b[1]),div=(a,b)=>q(a[0]*b[1],a[1]*b[0]), num=a=>Number(a[0])/Number(a[1]), str=a=>a[0]+"/"+a[1], eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const fee=q(BigInt(10000-plan.buyFeeBP),10000n);
 const parse=s=>{let [a,b=""]=String(s).split(".");let n=BigInt(a)*10n**BigInt(b.length)+(a.startsWith("-")?-1n:1n)*BigInt(b||"0");return q(n,10n**BigInt(b.length));};
 const years=new Map(source.years.map(x=>[x.year,x]));
 const factor=(k,y,sign=0)=>{const a=years.get(y),r=parse(k==="USA"?a.usaPct:a.worldPct),epsilon=mul(q(BigInt(sign)),parse(a.roundingHalfPP));return add(q(1n),div(add(r,epsilon),q(100n)))};
 const cohort=(k,start,end,sign=0)=>{let f=q(1n),others=q(0n);for(let y=end;y>=start;y--){f=mul(f,factor(k,y,sign));if(y>start)others=add(others,f)}return {initial:mul(f,fee),subsequent:mul(others,fee)}};
 const value=(c,A)=>add(mul(c.initial,q(BigInt(plan.initialEUR))),mul(c.subsequent,q(BigInt(A))));
 const rows=[],windows=[];
 for(const start of plan.startYears)for(const end of plan.endYears.filter(y=>y>=start)){
  const g=cohort("GLOBAL",start,end),u=cohort("USA",start,end),gi=cohort("GLOBAL",start,end,-1),ga=cohort("GLOBAL",start,end,1),ui=cohort("USA",start,end,-1),ua=cohort("USA",start,end,1);
  const a=mul(sub(u.initial,g.initial),q(BigInt(plan.initialEUR))),b=sub(u.subsequent,g.subsequent);
  const kind=b[0]===0n?(a[0]>0n?"USA_ALWAYS_WINS":a[0]<0n?"GLOBAL_ALWAYS_WINS":"TIE_ALL"):a[0]*b[0]>=0n?(b[0]>0n?"USA_WINS_POSITIVE_FLOW":"GLOBAL_WINS_POSITIVE_FLOW"):b[0]>0n?"USA_WINS_ABOVE_THRESHOLD":"USA_WINS_BELOW_THRESHOLD";
  const threshold=b[0]!==0n&&a[0]*b[0]<0n?div(neg(a),b):null;
  if(threshold){ck(eq(add(a,mul(b,threshold)),q(0n)),"exact break-even");ck(num(threshold)>0,"positive threshold")}
  windows.push({start,end,initialDeltaEUR:num(a),deltaPerAnnualEUR:num(b),kind,thresholdAnnualEUR:threshold?num(threshold):null,thresholdExact:threshold?str(threshold):null});
  for(const A of plan.subsequentAnnualStartDepositsEUR){
   const G=value(g,A),U=value(u,A),fixed=add(mul(G,q(4n,5n)),mul(U,q(1n,5n))),delta=sub(U,G),mix=sub(fixed,G);
   ck(eq(delta,add(a,mul(b,q(BigInt(A))))),"cohort identity");
   ck(eq(mix,mul(delta,q(1n,5n))),"fixed buy identity");
   const ind=(k)=>{let balance=q(0n),f=0;for(let y=start;y<=end;y++){const d=y===start?plan.initialEUR:A;balance=mul(add(balance,mul(q(BigInt(d)),fee)),factor(k,y));f=(f+d*num(fee))*(1+Number(k==="USA"?years.get(y).usaPct:years.get(y).worldPct)/100)}return [balance,f]};
   const [ig,fg]=ind("GLOBAL"),[iu,fu]=ind("USA");ck(eq(G,ig)&&eq(U,iu),"exact independent forward recurrence");ck(Math.abs(num(G)-fg)<1e-8&&Math.abs(num(U)-fu)<1e-8,"float independent");
   const lower=sub(value(ui,A),value(ga,A)),upper=sub(value(ua,A),value(gi,A));ck(num(lower)<=num(delta)&&num(delta)<=num(upper),"source precision bounds");
   rows.push({start,end,annualContributionEUR:A,totalContributedEUR:plan.initialEUR+(end-start)*A,globalEUR:num(G),usaEUR:num(U),fixed80_20EUR:num(fixed),usaDeltaEUR:num(delta),fixedDeltaEUR:num(mix),usaDeltaRoundingBoundsEUR:[num(lower),num(upper)],robustSign:lower[0]>0n?"USA":upper[0]<0n?"GLOBAL":"INDETERMINATE"});
  }
 }
 return {checks,windows,rows};
}
const text=readFileSync("docs/CORE_CONTRIBUTION_SENSITIVITY_NAV208_PLAN.json","utf8"),plan=JSON.parse(text),input=readFileSync(plan.sourcePath,"utf8");if(sha(input)!==plan.sourceSHA256)throw Error("source hash");const source=JSON.parse(input),r=compute(plan,source);if(JSON.stringify(r)!==JSON.stringify(compute(plan,source)))throw Error("non-determinism");console.log(JSON.stringify({schema:"NAV208_CONTRIBUTION_SENSITIVITY_HISTORICAL",planSHA256:sha(text),...r},null,2));
