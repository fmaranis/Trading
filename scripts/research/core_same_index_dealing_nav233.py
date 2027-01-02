"""Reproduce documentary evidence and hypothetical direct-issuer dealing-date comparison.
Usage: python core_same_index_dealing_nav233.py INPUT_DIRECTORY OUTPUT_JSON
Requires PyMuPDF and pdftotext. Does not read market prices, account data or order systems.
"""
from pathlib import Path
import hashlib,json,subprocess,re,sys
from datetime import datetime,date,timedelta
from zoneinfo import ZoneInfo
from fractions import Fraction
import fitz

root=Path(sys.argv[1]);out=Path(sys.argv[2])
pins={
'blackrock-s-kid.pdf':'0f8dce26bf9da1feb4c841321a7313915c9f6390e57f76ab657dac42e3607d53',
'br-d-kid.pdf':'0a27bb239622698dca5eb46737b3e5abecafc0f53beb5454d5af864408364a5d',
'br-prospectus.pdf':'bfeeb34caa7b9606e60a88f4380e5901c77e1ef8efbb113bff8c4d56bbb6de65',
'fi-2026-r4.pdf':'3cfb416e4f36adea80702b5543c737cf41708c1d0c07bf8ba0ce029d60b289eb',
'fi-kid-r4.pdf':'40f316255fcbd968d5a8e261aaa59ce7686982df8e835992e5dcd96d75385fe3',
'nav218.json':'ac36b7f25548227fd42257105cbde7c091819358b6e8393350edf91e13fab007',
'nav232.json':'7ea7f1f5572b811f4c4eb1602b57c8cba1f42ffe437f7c615fb5d34930788a7d'}
checks=0
def ck(x,why):
 global checks
 assert x,why
 checks+=1
def norm(x):return ' '.join(x.lower().split())
def texts(name,p):
 path=root/name
 with fitz.open(path) as d:a=norm(d[p-1].get_text())
 b=norm(subprocess.check_output(['pdftotext','-layout','-f',str(p),'-l',str(p),str(path),'-'],text=True))
 return a,b
def both(name,p,terms):
 for t in texts(name,p):
  for term in terms:ck(norm(term) in t,(name,p,term))
for k,v in pins.items():ck(hashlib.sha256((root/k).read_bytes()).hexdigest()==v,k)
b='br-prospectus.pdf';f='fi-2026-r4.pdf'
both(b,1,['23 April 2026','BlackRock Index Selection Fund'])
both(b,402,['iShares','Developed','World Index','Fund (IE)'])
# Distinguish S/D unhedged exact rows using two layouts: PyMuPDF reading order,
# then pdftotext layout with line-aligned class, cutoff, currency and settlement.
a,layout=texts(b,403)
for cls,minimum,holding in [('d','€100,000','€10,000'),('s','€200,000,000','€50,000,000')]:
 m=re.search(r'euro '+cls+r' accumulating class (.*?) euro '+cls+r' distributing class',a)
 ck(m is not None,cls)
 for token in ['2.30pm (irish time) on dd- 1bd','closes for business on dd',minimum,holding,'dd+3bd eur']:ck(token in m.group(1),(cls,token))
 raw=subprocess.check_output(['pdftotext','-layout','-f','403','-l','403',str(root/b),'-'],text=True)
 lines=raw.splitlines();ix=next(i for i,l in enumerate(lines) if re.search('Euro '+cls.upper()+r'\s+2\.30pm',l))
 ck('DD+3BD' in lines[ix] and minimum in lines[ix] and holding in lines[ix],cls+' settlement')
 ck('Accumulating' in lines[ix+1] and 'time) on DD-' in lines[ix+1] and '1BD' in lines[ix+2],cls+' previous BD')
both(b,263,['BD','Business Day','DD','Dealing Day','DD + 3BD','third BD'])
both(b,10,['Ireland, England and New York'])
both(b,11,['some Business Days will not be Dealing Days'])
both(b,139,['Switching between Classes within Sub-Funds','switching fee','conditions applicable to that Class'])
both(b,140,['two Business Days before a Dealing Day','lesser period'])
both(b,131,['anti-dilution controls'])
both(f,449,['6 November 2026','Fidelity MSCI World Index Fund'])
both(f,450,['5:00 pm (Irish time)','Business Day prior to','relevant Dealing Day'])
both(f,451,['second Business Day','11 pm (Irish time)','Valuation Day'])
# The layout extraction interleaves columns, so use row-provenance separately.
a,layout=texts(f,452)
ck('p eur acc eur no accumulating 0.12' in a,'exact P EUR Acc') 
ck(bool(re.search(r'p eur acc\s+eur\s+no\s+accumulating\s+0\.12',layout)),'layout class')
both(f,63,['market timing','excessive, short-term trading','reject'])
both(f,456,['10 Business Days from the Dealing Deadline'])
both('fi-kid-r4.pdf',1,['IE00BYX5NX33','30-04-2026'])
both('fi-kid-r4.pdf',3,['18.00','17.00','fecha de valoración','2 días hábiles'])
both('blackrock-s-kid.pdf',1,['IE000ZYRH0Q7'])
both('br-d-kid.pdf',1,['IE00BD0NCM55'])
old=json.loads((root/'nav218.json').read_text());tax=json.loads((root/'nav232.json').read_text())
g=next(x for x in old['classes'] if x['isin']=='IE00B03HD191')
ck(g['issuerCETCutoffHour']==12 and g['businessDaysBeforeDealing']==0,'prior Global')
ck(tax['illustrative_KID_eur_per_10000']=={'S':'7','D':'13','Fidelity':'14','Global':'19'},'prior costs')
# Artificial shared calendar only: generic Monday–Friday, no holidays, no live dates.
# Reject exact boundary as qualifying; these are issuer deadline models, NOT
# receipt, acceptance, NAV label, settlement, cash exposure or execution predictions.
names=['Global','S','D','Fidelity']
cutoffs={'Global':(720,0),'S':(930,1),'D':(930,1),'Fidelity':(1080,1)}
def advance(d,n):
 while n:
  d+=timedelta(days=1)
  if d.weekday()<5:n-=1
 return d
def prev(d,n):
 while n:
  d-=timedelta(days=1)
  if d.weekday()<5:n-=1
 return d
def earliest(instant,hh,lag):
 for n in range(10):
  d=instant.date()+timedelta(days=n)
  if d.weekday()>=5:continue
  cutoff=datetime.combine(prev(d,lag),datetime.min.time()).replace(tzinfo=ZoneInfo('Europe/Madrid'))+timedelta(minutes=hh)
  if instant<cutoff:return d
 raise AssertionError('no eligible date')
def independent(d,mins,hh,lag):
 start=d if d.weekday()<5 else advance(d,1)
 if d.weekday()<5 and mins>=hh:start=advance(start,1)
 return advance(start,lag)
rows=[];diff=0
# Two hypothetical weeks, represented by unremarkable pre-cutoff dates solely for timezone arithmetic.
for start in [date(2026,6,8),date(2026,11,9)]:
 for day in range(7):
  d=start+timedelta(days=day)
  for m in [719,720,721,929,930,931,1079,1080,1081]:
   instant=datetime.combine(d,datetime.min.time()).replace(tzinfo=ZoneInfo('Europe/Madrid'))+timedelta(minutes=m)
   irish=instant.astimezone(ZoneInfo('Europe/Dublin'))
   ck((instant.hour*60+instant.minute)-(irish.hour*60+irish.minute)==60,'time zone conversion')
   values={}
   for k,(hh,lag) in cutoffs.items():
    a=earliest(instant,hh,lag);z=independent(d,m,hh,lag);ck(a==z,(d,m,k))
    values[k]=a.isoformat()
   ck(values['S']==values['D'],'S/D same ordinary cut')
   diff+=values['S']!=values['Global']
   # Same-subfund S/D direct conversion requires two business days' notice;
   # hour not stated. Only derive lower bound ignoring intraday acceptance.
   direct_lb=advance(d if d.weekday()<5 else advance(d,1),2)
   rows.append({'receipt_hypothetical_madrid':instant.isoformat(),'earliest_dealing_label':values,'same_subfund_conversion_earliest_date_lower_bound':direct_lb.isoformat()})
# Simple economic scale for possible gap, not actual transfer costs or a backtest.
savings={'S_vs_Global':12,'D_to_S':6}
equivalent={k:{str(gap):str(Fraction(gap,v)) for gap in (25,50,100)} for k,v in savings.items()}
for k,v in savings.items():
 for gap in (25,50,100):ck(Fraction(equivalent[k][str(gap)])*v==gap,'exact euro scale')
result={'scope':'DOCUMENTARY_AND_SYNTHETIC_ISSUER_CUTOFF_ONLY','as_of':'2027-01-02','source_sha256':pins,'issuer_terms':{
'Global':{'cutoff_madrid':'12:00','business_days_before_dealing':0,'subscription_eur_receipt':'D+2, 15:15 London','redemption_cash_receipt_verified':False},
'S':{'isin':'IE000ZYRH0Q7','cutoff_ireland':'14:30','cutoff_madrid':'15:30','business_days_before_dealing':1,'valuation':'last relevant market close on dealing day','settlement_max_business_days_after_dealing':3,'direct_initial_min_eur':200000000},
'D':{'isin':'IE00BD0NCM55','cutoff_ireland':'14:30','cutoff_madrid':'15:30','business_days_before_dealing':1,'valuation':'last relevant market close on dealing day','settlement_max_business_days_after_dealing':3,'direct_initial_min_eur':100000},
'Fidelity':{'isin':'IE00BYX5NX33','cutoff_ireland':'17:00','cutoff_madrid':'18:00','business_days_before_dealing':1,'valuation_point_ireland':'23:00 on valuation day','valuation_date_to_dealing_date_not_certified':True,'subscription_settlement_business_days_after_dealing':2,'redemption_outer_limit_business_days_from_deadline':10,'kid_typical_settlement_business_days':2,'market_timing_rejection':True}},
'blackrock_direct_intrasubfund_conversion':{'notice_business_days':2,'shorter_discretionary':True,'fee_intent_none_not_guarantee':True,'broker_offers_pair_verified':False,'tax_eligibility_verified':False},
'synthetic_no_holidays':rows,'s_different_global_count':diff,'hypothetical_euro_gap_simple_years_equivalent':equivalent,'independent_future_data':False,'broker_received_or_accepted':False,'actual_nav_gap_verified':False,'production_admitted':False,'order':False,'checks':checks}
out.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
print(f'{checks} checks; {len(rows)} synthetic dates; {diff} S vs Global dealing date differences')
