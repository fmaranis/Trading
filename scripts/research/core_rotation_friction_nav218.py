"""Dated issuer terms and illustrative adverse swing arithmetic; no market series or execution."""
from pathlib import Path
from fractions import Fraction as F
from decimal import Decimal as D, getcontext, ROUND_CEILING
import hashlib,json,re,subprocess,sys
getcontext().prec=60
checks=0
def ck(v,msg):
 global checks
 assert v,msg;checks+=1
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dec(v):return D(v.numerator)/D(v.denominator) if isinstance(v,F) else D(str(v))
def out(v):return str(dec(v).quantize(D('0.000001')))
def norm(t):return re.sub(r'\s+',' ',t.replace('p.m.','pm').replace('a.m.','am').replace('pm.','pm').replace('am.','am').replace('’',"'")).strip()
def main(pdf,inputs,previous):
 data=json.loads(inputs.read_bytes());ck(sha(pdf)==data['source']['sha256'],'exact issuer PDF');ck(sha(previous)==data['nav217InputSHA'],'universe binding')
 prev=json.loads(previous.read_bytes());ck([r['isin'] for r in data['classes']]==[r['isin'] for r in prev['classes']],'exact eight classes');pages=subprocess.check_output(['pdftotext','-layout',str(pdf),'-'],text=True).split('\f');ck(len(pages)-1==494,'page count');ck('29 July 2026' in pages[0],'dated issuer document')
 def page(n):return norm(pages[n-1])
 def pg(n):return re.sub(r'\b[0-9]{1,3} 63862202\.55\b','', ' '.join(page(i) for i in (n if isinstance(n,list) else [n])))
 for r in data['classes']:
  ck(r['fund'] in page(r['startPage']),'fund name');h=r['issuerCETCutoffHour'];literal={12:'11.00 am (Irish time) or 12.00 pm (Central European Time)',15:'2.00 pm (Irish time) or 3.00 pm (Central European Time)',17:'4.00 pm (Irish time) or 5.00 pm (Central European Time)'}[h];a=pg(r['subscriptionPage']);b=pg(r['redemptionPage']);
  ck('Dealing Deadline' in a and 'Subscriptions' in a and literal in a,'issuer subscription cutoff');ck('Dealing Deadline' in b and 'Redemptions' in b and literal in b,'issuer redemption cutoff');
  a=re.sub(r'\bSubscriptions\b','',a);a=norm(a);b=re.sub(r'\bRedemptions\b','',b);b=norm(b)
  if r['businessDaysBeforeDealing']:
   ck('Business Day immediately preceding the relevant Dealing Day' in a,'preceding subscription');ck('Business Day immediately preceding the relevant Dealing Day' in b,'preceding redemption')
  else:ck(re.search(re.escape(literal)+r' on the relevant Dealing Day',a) is not None,'same day subscription');ck(re.search(re.escape(literal)+r' on the relevant Dealing Day',b) is not None,'same day redemption')
  # Subscription settlement may continue to next page for EM.
  settlement=pg([r['subscriptionPage'],r['subscriptionPage']+1]);ck(re.search(r'3\.15 pm \(London Time\) on the Settlement Date',settlement,re.I),'EUR receipt');ck('second Business Day after the relevant Dealing Day' in settlement,'settlement')
  fees=pg(r['feePages']);ck(bool(re.search(r'Sales Charge \(Load\) imposed on (?:Purchases\s+)?(?:None\s+){1,3}',fees)),'entry none');ck(bool(re.search(r'Exchange Fee\s+None',fees)),'exchange none');ck(bool(re.search(r'Redemption Fee\s+None',fees)),'exit none');ck(r['brokerSpecificReceiptVerified'] is False,'no account claim')
 body=pg([54,55]);ck('Market Timing and Frequent Trading' in body and 'reject any purchase request' in body and 'history of excessive trading' in body,'frequent trade discretion');ck('switching of Shares' in body,'switch refusal');sw=pg([382,383]);ck('Swing Threshold' in sw and 'swung upwards' in sw and 'swung downwards' in sw,'direction at fund level');ck('prior to the application of swing pricing' in sw,'unadjusted can request');conv=pg([60,61]);ck('redemption request' in conv and 'subscription request' in conv,'conversion both legs');ck('adverse tax consequences' in conv,'no tax assumption');
 config=data['scenarios'];rows=[];hold=[];cash=[]
 for bps in config['adverseEachSideBps']:
  s=F(bps,10000);factor=(1-s)/(1+s)
  for n in config['transfers']:
   remaining=factor**n;necessary=1/remaining-1;ck(remaining*(1+necessary)==1,'exact break-even');ind=(dec(1+s)/dec(1-s))**n-1;ck(abs(dec(necessary)-ind)<D('1e-52'),'independent decimal');rows.append({'eachSideBps':bps,'transfers':n,'initialLossEUR':out(config['capitalEUR']*(1-remaining)),'grossRelativeAdvantageRequiredPct':out(necessary*100)})
  for n in [1,2]:
   target=1/(factor**n)
   for growth in config['relativeAnnualGrowthPct']:
    g=1+F(growth,100);days=int((dec(target).ln()/dec(g).ln()*365).to_integral_value(rounding=ROUND_CEILING));ck(g**days>=target**365,'days sufficient exact');ck(days==0 or g**(days-1)<target**365,'days minimal exact');hold.append({'eachSideBps':bps,'transfers':n,'hypotheticalRelativeAnnualGrowthPct':growth,'minCalendarDaysExposed':days})
  for gap in config['assumedBenchmarkReturnWhileOutPct']:
   # One transfer, benchmark evolves during assumed period with zero cash yield.
   # Gap return is a separate scenario, not an actual or forecasted cash gap.
   target=(1+F(gap,100))/factor;ck(target*factor==1+F(gap,100),'gap reconciliation');cash.append({'eachSideBps':bps,'hypotheticalBenchmarkGapPct':gap,'requiredSubsequentRelativeAdvantagePct':out((target-1)*100)})
 for v in ['exactAccountClassEntitlementOrCutoff','actualSwingFactor','actualCashGap','actualTax']:ck(data['brokerPublic'][v] is None,'unverified remains null')
 print(json.dumps({'scope':data['scope'],'status':'NO_ACTIVATION_ISSUER_TERMS_ONLY','checks':checks,'sources':data['source'],'classes':data['classes'],'hypotheticalFriction':rows,'hypotheticalHolding':hold,'hypotheticalGap':cash,'brokerPublic':data['brokerPublic'],'warnings':data['warnings']},ensure_ascii=False,indent=2,sort_keys=True))
if __name__=='__main__':main(*map(Path,sys.argv[1:]))
