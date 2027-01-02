"""NAV235: class-specific public evidence and same-period historical analysis.
No account, live orders, market collection beyond frozen historical period, or activation."""
from pathlib import Path
from fractions import Fraction as F
from decimal import Decimal as D
from math import prod
from html.parser import HTMLParser
import hashlib,json,re,subprocess,sys
root=Path(sys.argv[1])
sources={
'plus-kid.pdf':'4a04807f2a04e0989cfbc89521c721b5779b249c2839ea35244c5c635ec61d76',
'plus-fact.pdf':'5384bc23f7b9beef783303162773a19660635a2f984b43d460e3a8167fee82ea',
'indexa-model.html':'3ebd0e19dc82fe8467aa909f02d773d990f913ec53b9ccce5cd2391a99fefae4',
'indexa-management.html':'898ac1c744985ef14a19ece821ec1141021c2b503acae8842ff11a7698def949',
'indexa-custody.html':'2ae693d6d0c5c8bbada400831d9aeda55fa9dbe7696ec299148ba5787b3f4810',
'indexa-2027.html':'315df9ffe10c9828aa93621ba870d907a09733334e19fc905514625fdc2b0c6f',
'myinvestor-offer.html':'408bc932dbaed0ca81bf026e5e68512d589e76f9a1891afad81417c779fa6a20',
'prior229.json':'923d5f768718ce3ae9bd8741e0a23dcfe63408cd500ea961b01191afc8d0d4ac',
'prior231.json':'41bfdcd63e1926ae6615c59d5875cad0b29d193d961d0c1cc90427ba2ede4b91',
'prior232.json':'7ea7f1f5572b811f4c4eb1602b57c8cba1f42ffe437f7c615fb5d34930788a7d'}
checks=0
def check(x):
 global checks
 assert x
 checks+=1
for f,sha in sources.items(): check(hashlib.sha256((root/f).read_bytes()).hexdigest()==sha)
def pdf(f,mode):return subprocess.check_output(['pdftotext',mode,str(root/f),'-'],text=True)
def verify(f,tokens):
 for mode in ('-layout','-raw'):
  s=pdf(f,mode)
  for t in tokens: check(t in s)
verify('plus-kid.pdf',['IE00BFPM9N11','29/09/2026','0.11%','0.01%','EUR 11','EUR 1','EUR 12','MSCI World Index'])
verify('plus-fact.pdf',['IE00BFPM9N11','30 November 2026','€100,000,000','06 December 2013','0.11','T+2','11:00 Irish Time','15.50%','15.52%','17.52%','5.60%','29.40%','-2.56%','6.65%','32.03%','6.44%'])
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.out=[];self.skip=0
 def handle_starttag(self,t,a):
  if t in ['script','style']:self.skip+=1
 def handle_endtag(self,t):
  if t in ['script','style']:self.skip=max(0,self.skip-1)
 def handle_data(self,d):
  if not self.skip:self.out.append(d)
def visible(f):
 p=Parser();p.feed((root/f).read_text());return re.sub(r'\s+',' ',' '.join(p.out)).strip()
for f,tokens in {
'indexa-model.html':['Vanguard Global Stock Index Euro - Institutional Plus IE00BFPM9N11 MSCI World','Fecha de actualización: 30/06/2025'],
'indexa-management.html':['0,520 %','0,400 %','De 10 a 100 mil € 0,375 %','De 100 a 500 mil € 0,345 %'],
'indexa-custody.html':['Menos de 10 mil € 0,109 % 0,109 %','De 10 a 100 mil € 0,103 % 0,103 %','De 100 a 500 mil € 0,097 % 0,097 %'],
'indexa-2027.html':['01/01/2027','0,375 % en las carteras de fondos de 10 a 100 k€','0,345 % en las carteras de 100 a 500 k€'],
'myinvestor-offer.html':['IE000ZYRH0Q7','1 euro','sin comisiones de compraventa, traspaso y custodia']}.items():
 for t in tokens:check(t in visible(f))
# Verify rolling sequence on a single row of factsheet and same dates prior.
text=pdf('plus-fact.pdf','-layout')
row=next(x for x in text.splitlines() if '9.96%' in x and '17.52%' in x)
vals=re.findall(r'-?\d+\.\d+%',row);check(vals==['9.96%','5.44%','17.52%','5.60%','29.40%','-2.56%','6.65%','32.03%','6.44%','15.50%'])
raw=json.loads((root/'prior231.json').read_text());old=raw['annual'];check([x['endNov'] for x in old]==list(range(2019,2027)))
series={'Plus':[F(x[:-1]) for x in vals[2:]],'Global':[F(str(x['Global_pct'])) for x in old],'D':[F(str(x['D_pct'])) for x in old],'Fidelity':[F(str(x['Fidelity_pct'])) for x in old]}
rounding={'Plus':F('.005'),'Global':F('.005'),'D':F('.000005'),'Fidelity':F('.05')}
def value(xs,delta=F(0)):return 10000*prod(1+(x+delta)/100 for x in xs)
results={}
for name,xs in series.items():
 v=value(xs);eps=rounding[name];lo,hi=value(xs,-eps),value(xs,eps)
 dec=D(10000)
 for x in xs:dec*=1+D(x.numerator)/D(x.denominator)/100
 check(abs(float(dec)-float(v))<1e-8);check(lo<=v<=hi)
 results[name]={'terminal_eur':float(v),'bounds_eur':[float(lo),float(hi)],'cagr_pct':float((float(v)/10000)**(1/8)*100-100)}
for peer in ['Global','D','Fidelity']:
 a=results['Plus'];b=results[peer]
 a['difference_vs_'+peer]={'point':a['terminal_eur']-b['terminal_eur'],'bounds':[a['bounds_eur'][0]-b['bounds_eur'][1],a['bounds_eur'][1]-b['bounds_eur'][0]]}
# Source D's historical terminal rounding bounds are not determined from displayed
# approximate annual rates; preserve the archived actual bounds instead.
d=raw['Nov2018_Nov2026']['D'];results['D']['bounds_eur']=d['terminal_bounds_eur'];check(abs(results['D']['terminal_eur']-d['terminal_eur10k'])<1e-6)
a=results['Plus'];b=results['D'];a['difference_vs_D']['bounds']=[a['bounds_eur'][0]-b['bounds_eur'][1],a['bounds_eur'][1]-b['bounds_eur'][0]]
old_fees=json.loads((root/'prior232.json').read_text())['illustrative_KID_eur_per_10000']
fees={k:F(v)/100 for k,v in old_fees.items()};fees['Plus']=F('.12');check(fees=={'Global':F('.19'),'S':F('.07'),'D':F('.13'),'Fidelity':F('.14'),'Plus':F('.12')})
prev=json.loads((root/'prior229.json').read_text());check(prev['date']=='2026-11-30');pair=next(x for x in prev['rows'] if x['pair']=='S-vs-Global');check(pair['returnA_pct']=='15.54' and pair['returnB_pct']=='15.42');check(next(x for x in prev['rows'] if x['pair']=='S-vs-D')['returnB_pct']=='15.50')
scenarios=[]
for capital,mgmt,custody in [(1000,'.520','.109'),(5000,'.400','.109'),(50000,'.375','.103'),(250000,'.345','.097')]:
 mgmt,custody=F(mgmt),F(custody);cash=F('.005')
 ext=mgmt+(1-cash)*custody
 compare=ext+(1-cash)*fees['Plus'] # hypothetical 99.5% Plus, not offered portfolio
 for name in ['Global','S']:
  saving=fees[name]-fees['Plus']
  check(mgmt>max(F(0),saving))
  ext_eur=F(capital)*ext/100;cost=F(capital)*compare/100
  check(abs(float(ext_eur)-float(D(capital)*(D(mgmt.numerator)/D(mgmt.denominator)+D('.995')*D(custody.numerator)/D(custody.denominator))/100))<1e-9)
  scenarios.append({'capital_eur':capital,'comparator':name,'management_pct':float(mgmt),'custody_pct':float(custody),'external_cost_eur':float(ext_eur),'hypothetical_plus_total_cost_eur':float(cost),'direct_fund_cost_eur':float(F(capital)*fees[name]/100),'fund_only_plus_saving_eur':float(F(capital)*saving/100),'management_alone_exceeds_saving':True})
result={'scope':'PUBLIC_CLASS_ELIGIBILITY_AND_COST_DIAGNOSTIC_NOT_SELECTION','individual_plus_broker_offer_verified':False,'indexa_public_managed_portfolio_listing':True,'indexa_model_data_date':'2025-06-30','direct_minimum_eur':100000000,'plus_isin':'IE00BFPM9N11','kid_date':'2026-09-29','factsheet_date':'2026-11-30','estimated_internal_cost_pct':{k:float(v) for k,v in fees.items()},'one_year_pct':{'Plus':15.50,'Global':15.42,'S':15.54,'D':15.50},'rolling_years':'2018-11 to 2026-11','results':results,'fee_scenarios':scenarios,'daily_series':'NOT_RETRIEVED_UK_DISCLOSURE_REQUIRES_UK_REGISTRATION_ACKNOWLEDGEMENT_NOT_MADE','decision':'No direct access verified; no justification to open managed account solely to obtain this class; actual portfolio service not comparable to 100% MSCI World. S remains a lower-cost research candidate, no change to engine.','orders':0,'production_admitted':False,'sources_sha256':sources,'checks':checks}
print(json.dumps(result,ensure_ascii=False,indent=2))
