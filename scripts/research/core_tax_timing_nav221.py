"""Synthetic tax timing comparisons; not Spanish personal tax calculation or trade."""
import json,sys,hashlib,math
from pathlib import Path
from fractions import Fraction as F
from decimal import Decimal as D, localcontext
from functools import reduce
from operator import mul
PIN='496a1492e3ba5f8f1d66a98d746191e8a8b6995bae8f2cad6fcbbbfe2a28224e'
checks=0
def ck(v,m):
 global checks
 assert v,m;checks+=1
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def prod(xs):return reduce(mul,xs,F(1))
def dec(x):return D(x.numerator)/D(x.denominator)
def show(x):return format(dec(x),'.8f')
def ledger(path,initial,basis,rate,n,carry):
 v=initial;loss=F(0);taxes=F(0);gain_sum=F(0);events=[];period=len(path)//n
 for i in range(0,len(path),period):
  gross=v*prod(path[i:i+period]);g=gross-basis;gain_sum+=g
  used=min(loss,max(g,0)) if carry else F(0)
  loss=loss-used+max(-g,0) if carry else F(0)
  tax=rate*max(g-used,0);v=gross-tax;taxes+=tax
  ck(0<=tax<=gross and loss>=0,'nonnegative accounts')
  ck(v+tax==gross,'cash conservation')
  events.append((i+period,g,tax,loss))
  basis=v
 return v,taxes,loss,events
def independent(path,start,basis,rate,n,carry):
 # Decimal independent unit-price ledger, tax not supplied externally.
 price=D(1);shares=dec(start);cost=dec(basis);loss=D(0);taxes=D(0);period=len(path)//n
 for i,factor in enumerate(path,1):
  price*=dec(factor)
  if i%period:continue
  proceeds=shares*price;gain=proceeds-cost
  offset=min(loss,max(D(0),gain)) if carry else D(0)
  if carry:loss=max(D(0),loss-offset)+max(D(0),-gain)
  tax=max(D(0),gain-offset)*dec(rate);taxes+=tax
  shares=(proceeds-tax)/price;cost=shares*price
 return shares*price,taxes,loss
def threshold(s,r,n,target):
 # All 36 steady positive months; explicit block formula.
 period=36//n;R=dec(r);step=dec(s)
 def sale(f):
  gain=f**period-1
  return D(10000)*(1+(1-R)*gain)**n
 lo=step;hi=D('1.1');goal=dec(target)
 for _ in range(80):
  mid=(lo+hi)/2
  if sale(mid)<goal:lo=mid
  else:hi=mid
 ck(sale(lo)<=goal+D('1e-30') and sale(hi)>=goal-D('1e-30'),'monotone bracket')
 # Independent exact Fraction ledger at a conservative 12-decimal rounded upper bound.
 up=hi.quantize(D('0.000000000001'),rounding='ROUND_CEILING')
 down=up-D('0.000000000001')
 for f,sign in [(up,1),(down,-1)]:
  val,*_=ledger([F(f)]*36,F(10000),F(10000),r,n,False)
  ck((val-target)*sign>=0,'exact threshold bracket')
 return {'additionalAnnualGrowthPP':format((hi**12-step**12)*100,'.8f'),'requiredMonthlyGrossFactor':format(hi,'.15f'),'initialMonthlyGrossFactor':str(step)}
def main(planfile,nav220):
 ck(sha(planfile)==PIN,'plan pin');p=json.loads(Path(planfile).read_bytes());ck(sha(nav220)==p['nav220ResultSHA256'],'NAV220 evidence exact')
 prior=json.loads(Path(nav220).read_bytes());ck(len(prior['classes'])==8 and all(x['personal_transfer']=='UNVERIFIED' for x in prior['classes']),'no personal eligibility')
 rows=[];thresholds=[]
 with localcontext() as ctx:
  ctx.prec=80
  paths={k:[F(a) for a,n in b for _ in range(n)]*(18 if k=='alternating' else 1) for k,b in p['paths'].items()}
  ck(all(len(x)==36 for x in paths.values()),'36 months')
  ck(prod(paths['upThenDown'])==prod(paths['downThenUp'])==prod(paths['alternating']),'same gross wealth reordered')
  start=F(p['startMarketValueEUR'])
  for label,path in paths.items():
   for b in map(F,p['initialTaxBasisEUR']):
    for t in map(F,p['flatHypotheticalRates']):
     pre=start*prod(path);deferred=pre-t*max(pre-b,0);deferredtax=pre-deferred
     for n in p['realizationsIncludingTerminal']:
      for kind in p['lossPolicies']:
       carry=kind!='NO_OFFSET';value,tax,unused,events=ledger(path,start,b,t,n,carry);iv,it,il=independent(path,start,b,t,n,carry)
       ck(abs(dec(value)-iv)<D('1e-60') and abs(dec(tax)-it)<D('1e-60') and abs(dec(unused)-il)<D('1e-60'),'independent ledger agrees')
       ck(len(events)==n and events[-1][0]==36,'terminal sale')
       ck(n!=1 or (value==deferred and tax==deferredtax),'terminal only equals deferral')
       ck(t!=0 or (value==pre and tax==0),'zero tax invariance')
       if label=='steady' and b==start:
        period=36//n;closed=start*(1+(1-t)*(path[0]**period-1))**n
        ck(value==closed,'independent closed form')
       rows.append({'path':label,'basisEUR':show(b),'flatRate':show(t),'realizationsIncludingTerminal':n,'intermediateRotations':n-1,'lossPolicy':kind,'preTaxTerminalEUR':show(pre),'afterTaxDeferredEUR':show(deferred),'afterTaxTaxableEUR':show(value),'deferredAdvantageEUR':show(deferred-value),'taxDeferredEUR':show(deferredtax),'taxPaidTaxableEUR':show(tax),'unusedHypotheticalLossEUR':show(unused)})
  for t in map(F,p['flatHypotheticalRates']):
   for n in p['realizationsIncludingTerminal']:
    if n==1 or t==0:res={'additionalAnnualGrowthPP':'0.00000000','requiredMonthlyGrossFactor':'1.006000000000000','initialMonthlyGrossFactor':'1.006'}
    else:res=threshold(F('1.006'),t,n,start*prod(paths['steady'])-t*(start*prod(paths['steady'])-start))
    thresholds.append({'flatRate':show(t),'realizationsIncludingTerminal':n,**res})
  ck(len(rows)==600 and len(thresholds)==20,'predeclared matrix')
  # Carry must never reduce wealth under the same realized path (no refunds).
  # This is checked empirically rather than assumed, because tax timing changes future bases.
  compare={}
  for x in rows:
   key=(x['path'],x['basisEUR'],x['flatRate'],x['realizationsIncludingTerminal'])
   compare.setdefault(key,{})[x['lossPolicy']]=D(x['afterTaxTaxableEUR'])
  ck(len(compare)==300,'paired carry scenarios')
  violations=[k for k,v in compare.items() if v['HYPOTHETICAL_FORWARD_CARRY_WITHIN_PATH']<v['NO_OFFSET']]
  ck(not violations,'carry sensitivity monotone for this matrix')
 print(json.dumps({'scope':p['scope'],'activation':False,'checks':checks,'scenarios':rows,'steadyThresholds':thresholds,'noPersonalTaxRates':True},indent=2,ensure_ascii=False))
if __name__=='__main__':main(*sys.argv[1:])
