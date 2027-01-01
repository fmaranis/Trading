import fs from 'node:fs';
import {createHash} from 'node:crypto';
const sha=s=>createHash('sha256').update(s).digest('hex');
function compute(plan,data,sha){
const expected={"IE0031786696":"2f9c2848bc438d19f729b8754e3c3c65f3ca6e12c1914eb4cb426742f842d110","IE00B5456744":"8c3f66a92a055507777a0ed911710f80e949bbbf97471d4a01396476625489c0","IE00BKV0W243":"cf7b44fde738474263978cef46e601c15a469dafed8d0eee268965e802e538fc","IE0007987708":"50349b1e0d95b8caeb5c4f3bf87901b899befe9368be1724177ea65343915bfd","IE0008248803":"7106e78323e79cfa3f479d9cead015bc426bc898c57c3e250bc7d164f219b800","IE00B03HD191":"6f5bf81e25625de5ef5746f0ac5afcd98ceffe49a0ae27e6e527639fedd83bf2","IE0007286036":"d35bdb74736461d41f852af597bf8d270a955b8f094a13bc2f7da0bc91b64eef","IE0032126645":"9ab00dd961908ca4dcf8ec934ca3a230d92173f16b7270440a2cb75fe0680dfc"};
const map={},M=10n**19n,P=10000n;const fv=n=>Number(n)/Number(M);let checks=0;const ck=(b,m)=>{checks++;if(!b)throw Error(m)};
ck(data.format==="CUSTODIA_CORE_NAV_PACKAGE_V1","format");
for(const f of data.files){const id=f.name.replace(/\.csv$/,"");ck(!map[id]&&sha(f.csv)===expected[id]&&f.sha256===expected[id],"CSV hash");const lines=f.csv.trimEnd().split("\n");ck(lines.shift()==="date,nav_eur","header");let last="";map[id]=new Map();for(const line of lines){const [d,p]=line.split(",");ck(d>last&&/^\d{4}-\d\d-\d\d$/.test(d)&&/^\d+(\.\d{1,4})?$/.test(p),"order");const [a,b=""]=p.split(".");const px=BigInt(a)*P+BigInt(b.padEnd(4,"0"));ck(px>0n,"positive");map[id].set(d,px);last=d}ck(last===plan.end,"end")};ck(Object.keys(map).length===8,"inputs");
const out=[];
for(const cohort of plan.cohorts){const ids=Object.keys(map).filter(k=>cohort.name==="NAV82_RECENT"||k!=="IE00BKV0W243");const dates=[...map[ids[0]].keys()].filter(d=>ids.every(k=>map[k].has(d)));ck(dates.length===cohort.n&&dates[0]===cohort.from&&dates.at(-1)===plan.end,"common labels");
const prices=["IE00B03HD191","IE0032126645"].map(k=>dates.map(d=>map[k].get(d))), start=plan.warmupCommonLabels;
const orders=new Map(),trace=[];let total=0,mom=0,contra=0;
for(let i=start+1;i<dates.length;i++){if(dates[i].slice(0,7)===dates[i-1].slice(0,7))continue;const j=i-plan.informationLag,k=j-plan.lookback;ck(k>=0&&j<i,"causal");let g=prices[0],u=prices[1];const n=u[j]*g[k]-g[j]*u[k],den=u[k]*g[k],m=n*100n>=5n*den,c=n*100n<=-5n*den;const f=Number(u[j])/Number(u[k])-Number(g[j])/Number(g[k]);ck(m===(f>=.05)&&c===(f<=-.05)&&!(m&&c),"independent threshold");total++;mom+=Number(m);contra+=Number(c);orders.set(i,{m,c});trace.push({date:dates[i],observation:dates[j],base:dates[k],relativePP:f*100,momentum:m,contrarian:c})}
const rows=[];
for(const bp of plan.feesBp)for(const method of plan.methods){let shares=[0n,0n],cash=0n,fees=0n,prev=0n,twr=1,peak=1,dd=0,fl=[0,0],ft=1,fp=1,fdd=0,prevF=0,totalContrib=0,buys=0,usaGross=0n,usaTargetGross=0,flows=[],maxResidual=0;
for(let i=start;i<dates.length;i++){
 if(i>start)for(let k=0;k<2;k++)fl[k]*=Number(prices[k][i])/Number(prices[k][i-1]);
 const flow=i===start?plan.initialEUR:orders.has(i)?plan.monthlyEUR:0;
 if(flow){let [pn,pd]=[0n,1n];if(i>start){if(method==="FIXED20")[pn,pd]=[1n,5n];if(method==="MOMENTUM20"&&orders.get(i).m||method==="CONTRARIAN20"&&orders.get(i).c)[pn,pd]=[1n,5n];if(method==="MATCHED_MOMENTUM_EXPOST")[pn,pd]=[BigInt(mom),5n*BigInt(total)];if(method==="MATCHED_CONTRARIAN_EXPOST")[pn,pd]=[BigInt(contra),5n*BigInt(total)];}
 const dep=BigInt(flow)*M;cash+=dep;totalContrib+=flow;const gross=cash,net=gross*P/(P+BigInt(bp));const USA=net*pn/pd;const budgets=[net-USA,USA];const floatNet=flow/(1+bp/10000);const frac=Number(pn)/Number(pd);usaTargetGross+=flow*frac;
 const fbudgets=[floatNet*(1-frac),floatNet*frac];let invested=0n;for(let k=0;k<2;k++){const delta=budgets[k]/prices[k][i];const v=delta*prices[k][i];shares[k]+=delta;invested+=v;if(delta>0n)buys++;if(k===1)usaGross+=v;fl[k]+=fbudgets[k];ck(v>=0n&&v<=budgets[k],"buy only");}
 const charge=(invested*BigInt(bp)+P-1n)/P;fees+=charge;cash-=invested+charge;ck(cash>=0n&&cash<2n*(prices[0][i]+prices[1][i])+100n,"cash residual");maxResidual=Math.max(maxResidual,fv(cash));flows.push({i,amount:flow,frac});}
 const balance=shares[0]*prices[0][i]+shares[1]*prices[1][i]+cash,balF=fl[0]+fl[1];ck(Math.abs(fv(balance)-balF)<1e-7*Math.max(1,balF),"integer/float ledger");twr*=fv(balance)/ (fv(prev)+flow);ft*=balF/(prevF+flow);peak=Math.max(peak,twr);fp=Math.max(fp,ft);dd=Math.min(dd,twr/peak-1);fdd=Math.min(fdd,ft/fp-1);ck(Math.abs(twr-ft)<1e-10,"TWR identity");prev=balance;prevF=balF;
 }
 const terminal=fv(prev),ind=flows.reduce((s,f)=>s+f.amount/(1+bp/10000)*((1-f.frac)*Number(prices[0].at(-1))/Number(prices[0][f.i])+f.frac*Number(prices[1].at(-1))/Number(prices[1][f.i])),0);ck(Math.abs(ind-terminal)<1e-7,"terminal cohort identity");ck(Math.abs(dd-fdd)<1e-10,"drawdown");rows.push({method,bp,terminalEUR:terminal,totalContribEUR:totalContrib,twrPct:(twr-1)*100,ddPct:dd*100,feesEUR:fv(fees),buys,usaTargetGrossEUR:usaTargetGross,usaNetPurchasedEUR:fv(usaGross),maxResidual,usaEndWeightPct:fv(shares[1]*prices[1].at(-1))/terminal*100});}
for(const r of rows){const g=rows.find(x=>x.bp===r.bp&&x.method==="GLOBAL");r.deltaGlobalEUR=r.terminalEUR-g.terminalEUR;r.ddDeltaPP=r.ddPct-g.ddPct;ck(r.totalContribEUR===g.totalContribEUR,"same flows");}
for(const bp of plan.feesBp)for(const [x,y] of [["MOMENTUM20","MATCHED_MOMENTUM_EXPOST"],["CONTRARIAN20","MATCHED_CONTRARIAN_EXPOST"]]){const r=rows.find(z=>z.bp===bp&&z.method===x),m=rows.find(z=>z.bp===bp&&z.method===y);ck(Math.abs(r.usaTargetGrossEUR-m.usaTargetGrossEUR)<1e-8,"matched allocation");r.deltaMatchedEUR=r.terminalEUR-m.terminalEUR;}
out.push({name:cohort.name,loadedLabels:dates.length,investStart:dates[start],end:dates.at(-1),monthlyOrders:total,momentumOrders:mom,contrarianOrders:contra,trace,rows});
}
return {checks,inputSHA256:expected,cohorts:out}
}
const [source,planPath,out]=process.argv.slice(2);if(!source||!planPath||!out)throw Error('usage');const text=fs.readFileSync(planPath,'utf8'),plan=JSON.parse(text),data=JSON.parse(fs.readFileSync(source,'utf8')),r=compute(plan,data,sha);if(JSON.stringify(r)!==JSON.stringify(compute(plan,data,sha)))throw Error('repeat');fs.writeFileSync(out,JSON.stringify({schema:'NAV209_CAUSAL_CONTRIBUTION_HISTORICAL',planSHA256:sha(text),...r},null,2)+'\n');console.log(r.checks);
