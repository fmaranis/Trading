const PLAN={
  "scope": "SYNTHETIC_ROTATION_HURDLE_NOT_TRADE",
  "prior": {
    "NAV218": "7c5c6bc7735087a83cf0ba693a1ff69e83f11a74ecc5f7e689c1ad8ee5acb6c3",
    "NAV220": "94299af8e2943cd4bcf5008f73956ff38bc9c79ffa78475d8a50bc3b1104df9c",
    "NAV221": "340dd3ef126c7bca501c9b77288468d50948d6945d6660dee1f1d2fa1609339a"
  },
  "initialEUR": 10000,
  "basisEUR": [
    8000,
    10000
  ],
  "dailyBenchmarkGross": "1.000231",
  "tradingDaysPerYear": 252,
  "alternativeInvestedDays": [
    21,
    63,
    126,
    252
  ],
  "cashGapEachSwitchDays": [
    0,
    3,
    5
  ],
  "haircutEachLegBP": [
    0,
    25
  ],
  "flatHypotheticalTaxRate": [
    "0",
    "0.25"
  ],
  "routes": [
    "DEFERRED_IF_ELIGIBLE",
    "TAXABLE_REALIZATION"
  ],
  "postReturnCoreDays": 63,
  "assumptions": "Same total elapsed sessions; initial transfer from core to alternative, each gap cash unremunerated, then return to core, 63 further invested sessions and common terminal liquidation without surcharge. Four hypothetical adverse NAV haircuts, not actual fund fees and not subtracted from adjusted historical VL. Deferred path preserves original basis. Taxable path realizes on each source sale after haircut, reinvests remaining cash, basis is amount paid for purchase before adverse acquisition NAV adjustment. No refunds or loss carry, no other income, no fees/delays actually verified, flat rates illustrative. No orders/activation."
};
function run(){
 let checks=0;const ck=(b,m)=>{if(!b)throw Error(m);checks++};
 // exact reduced rational operations
 function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a}
 const f=(a,b=1n)=>{if(b<0n){a=-a;b=-b}const g=gcd(a,b);return [a/g,b/g]};
 const a=(x,y)=>f(x[0]*y[1]+y[0]*x[1],x[1]*y[1]),s=(x,y)=>f(x[0]*y[1]-y[0]*x[1],x[1]*y[1]),m=(x,y)=>f(x[0]*y[0],x[1]*y[1]),d=(x,y)=>f(x[0]*y[1],x[1]*y[0]),cmp=(x,y)=>x[0]*y[1]-y[0]*x[1];
 const q=x=>f(BigInt(x)),zero=q(0),one=q(1),pos=x=>cmp(x,zero)>0?x:zero;
 const pow=(x,n)=>f(x[0]**BigInt(n),x[1]**BigInt(n));const num=x=>Number(x[0]*10000000000000000n/x[1])/1e16;
 const D=x=>Number(x.toFixed(9));
 const B=f(1000231n,1000000n),V=q(PLAN.initialEUR);
 const post=(gross,base,t)=>s(gross,m(t,pos(s(gross,base))));
 const inv=(net,base,t)=>cmp(net,base)<=0?net:d(s(net,m(t,base)),s(one,t));
 const rows=[];
 for(const H of PLAN.alternativeInvestedDays)for(const g of PLAN.cashGapEachSwitchDays)for(const bp of PLAN.haircutEachLegBP)for(const base of PLAN.basisEUR)for(const rate of PLAN.flatHypotheticalTaxRate)for(const route of PLAN.routes){
  const tax=rate==="0"?zero:f(1n,4n),basis=q(base),k=s(one,f(BigInt(bp),10000n)),bh=pow(B,H),br=pow(B,63),btotal=pow(B,H+2*g+63);
  const target=post(m(V,btotal),basis,tax);let x,firstTax=zero;
  if(route==="DEFERRED_IF_ELIGIBLE"){
   x=d(inv(target,basis,tax),m(m(m(V,pow(k,4)),bh),br));
  }else{
   const first=m(V,k),cash=post(first,basis,tax);firstTax=s(first,cash);
   const vafter=m(k,br),coef=s(vafter,m(tax,pos(s(vafter,one))));
   const cash2=d(target,coef),gross2=inv(cash2,cash,tax);
   x=d(gross2,m(m(cash,pow(k,2)),bh));
  }
  // independently execute exact forward ledger at the closed-form solution
  const forward=(z)=>{
   let val=m(V,k),tb=basis,taxPaid=zero;
   if(route==="TAXABLE_REALIZATION"){const c=post(val,tb,tax);taxPaid=s(val,c);val=c;tb=c}
   val=m(m(m(val,k),bh),z);
   val=m(val,k);
   if(route==="TAXABLE_REALIZATION"){const c=post(val,tb,tax);taxPaid=a(taxPaid,s(val,c));val=c;tb=c}
   val=m(m(val,k),br);const terminal=post(val,tb,tax),terminalTax=s(val,terminal);
   return {terminal,taxPaid:a(taxPaid,terminalTax),terminalTax};
  }
  const exact=forward(x);ck(cmp(exact.terminal,target)===0n,"exact inverse and forward match");
  const noextra=forward(one).terminal;
  ck(cmp(x,one)>=0n,"hurdle nonnegative on these positive paths");
  if(rate==="0")ck(cmp(x,d(pow(B,2*g),pow(k,4)))===0n,"zero-tax exact formula");
  if(g===0&&bp===0&&route==="DEFERRED_IF_ELIGIBLE")ck(cmp(x,one)===0n,"zero friction, deferral equals benchmark");
  // independent numerical forward ledger and bisection; no use of rational inversion
  const nB=1.000231,nt=Number(rate),nk=1-bp/10000;
  const nTax=(v,c)=>v-nt*Math.max(v-c,0);
  const ntarget=nTax(10000*nB**(H+2*g+63),base);
  const sim=z=>{let v=10000*nk,c=base;if(route==="TAXABLE_REALIZATION"){v=nTax(v,c);c=v}
   v=v*nk*nB**H*z*nk;if(route==="TAXABLE_REALIZATION"){v=nTax(v,c);c=v}
   v=v*nk*nB**63;return nTax(v,c)};
  let lo=0.5,hi=2;for(let i=0;i<60;i++){let mid=(lo+hi)/2;if(sim(mid)<ntarget)lo=mid;else hi=mid}
  const nx=num(x);ck(Math.abs((lo+hi)/2-nx)<1e-12&&Math.abs(sim(nx)-num(target))<1e-7,"independent bisection");
  rows.push({H,g,bp,base,rate,route,benchmarkNetEUR:D(num(target)),sameReturnRouteNetEUR:D(num(noextra)),costOfSameReturnEUR:D(num(s(target,noextra))),requiredAlternativeCumulativeExcessPct:D((nx-1)*100),annualizedRelativeExcessPct:D((nx**(252/H)-1)*100),firstSaleTaxEUR:D(num(firstTax)),totalTaxAtHurdleEUR:D(num(exact.taxPaid))});
 }
 ck(rows.length===192,"case count");
 const key=x=>[x.H,x.g,x.bp,x.base,x.rate,x.route].join("|"),map=new Map(rows.map(x=>[key(x),x]));
 for(const r of rows){
  const find=o=>map.get(key({...r,...o})); 
  if(r.bp===25)ck(r.requiredAlternativeCumulativeExcessPct>=find({bp:0}).requiredAlternativeCumulativeExcessPct,"haircut monotone");
  if(r.g>0)ck(r.requiredAlternativeCumulativeExcessPct>=find({g:0}).requiredAlternativeCumulativeExcessPct,"cash gap monotone");
  if(r.rate==="0"&&r.route==="TAXABLE_REALIZATION")ck(r.requiredAlternativeCumulativeExcessPct===find({route:"DEFERRED_IF_ELIGIBLE"}).requiredAlternativeCumulativeExcessPct,"zero tax route equivalence");
 }
 return {scope:PLAN.scope,activation:false,checks,rows,benchmarkAnnualGrossPct:D((1.000231**252-1)*100)};
}
console.log(JSON.stringify(run(),null,2));
