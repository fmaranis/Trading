"""NAV234: public issuer financial accounts, no private portfolio or trading."""
from pathlib import Path
from fractions import Fraction as F
from decimal import Decimal as D
import hashlib, json, subprocess, sys
root=Path(sys.argv[1])
sources={
'br':('5aecd9499778c80983116e5d8d6ba71f665781ba3cbf8e765c2e2ab3f3c70266','https://www.blackrock.com/gls-download/literature/annual-report/blackrock-index-selection-may-annual-gb-2026.pdf'),
'vg':('e02493d9235ccc0eddc3f51304d0cbbc440cb024413e27870392a77061834d7d','https://fund-docs.vanguard.com/AReportEN.pdf'),
'vg-semi':('f2c447a03dd49a62e5afe3081615bff5d5ad7303b3936faf8bd5baf75092ec6b','https://fund-docs.vanguard.com/SAReportEN.pdf')}
checks=0
def check(x):
 global checks
 assert x
 checks+=1
def extract(s,p,mode):
 return subprocess.check_output(['pdftotext','-f',str(p),'-l',str(p),mode,str(root/(s+'.pdf')),'-'],text=True).replace('\u200c','')
def verify(s,p,tokens):
 for mode in ('-layout','-raw'):
  txt=extract(s,p,mode)
  for token in tokens: check(token in txt)
for s,(sha,url) in sources.items(): check(hashlib.sha256((root/(s+'.pdf')).read_bytes()).hexdigest()==sha)
verify('br',1,['31 May 2026'])
verify('br',9,['27.60','27.49','0.01','0.12','0.03','iShares Developed World Index Fund'])
verify('br',43,['2,055,829','2,233,125','1,687,783','1,813,635'])
verify('br',28,['29,913,857','24,655,819'])
verify('br',50,['4,206','3,666','458,058','430,236'])
verify('br',267,['1,650','iShares Developed World Index Fund'])
verify('br',273,['37.5%'])
verify('vg',1,['31 December 2025'])
verify('vg',182,['6.65','6.77','6.73','12.98','13.06','11.19','11.28'])
verify('vg',200,['2,564,697','2,921,126','932,267','926,842','23,690,362,008','20,122,019,953'])
verify('vg-semi',1,['30 June 2026'])
verify('vg-semi',4,['9.65%','9.69%','0.035','Vanguard Global Stock Index Fund'])
# Independent layout row binding, not merely occurrence anywhere on page.
for s,p,tokens in [
 ('br',9,['27.60','27.49','0.01','0.12','0.03']),
 ('br',43,['2,055,829','2,233,125','1,687,783','1,813,635']),
 ('br',28,['29,913,857','24,655,819']),
 ('br',50,['4,206','3,666']),
 ('vg',200,['2,564,697','2,921,126']),
 ('vg',200,['932,267','926,842']),
 ('vg',182,['6.73','13.06','11.28'])]:
 check(any(all(t in l for t in tokens) for l in extract(s,p,'-layout').splitlines()))
def metrics(a,b,net,tx):
 denom=F(a+b,2)
 result={}
 for name,v in [('lending',net),('identifiable_transactions',tx),('net_minus_identifiable_transactions',net-tx)]:
  r=F(v*10000,1)/denom
  d=D(v)*D(20000)/D(a+b)
  check(abs(float(r)-float(d))<1e-12)
  result[name+'_bp_endpoint_mean_assets']=float(r)
 return result
br=metrics(24655819,29913857,4206,1650)
vg=metrics(20122019953,23690362008,2564697,932267)
# Rounded issuer figures, within same portfolio and same date.
for base,plus,benchmark in [('6.65','6.73','6.77'),('12.98','13.06','13.07'),('11.19','11.28','11.30')]:
 diff=F(plus)-F(base);check(diff-F('0.01')>0)
 check(F(plus)<F(benchmark))
result={'status':'DIAGNOSTIC_ONLY','sources':sources,'blackrock':{'period':'2025-06-01/2026-05-31','currency':'USD thousands','opening_assets':24655819,'closing_assets':29913857,'net_lending':4206,'identified_transaction_cost':1650,'agent_fee_share':.375,'usd_flexible_return_pct':27.60,'benchmark_pct':27.49,'TER_pct':.01,'gross_tracking_difference_pp':.12,'realised_tracking_error_pct':.03,**br},'vanguard':{'period':'2025-01-01/2025-12-31','currency':'USD','opening_assets':20122019953,'closing_assets':23690362008,'net_lending':2564697,'identified_transaction_cost':932267,'class_eur_acc_pct':[6.65,12.98,11.19],'institutional_plus_eur_acc_pct':[6.73,13.06,11.28],'benchmark_pct':[6.77,13.07,11.30],'institutional_plus_isin':'IE00BFPM9N11',**vg},'vanguard_interim':{'period_end':'2026-06-30','usd_return_pct':9.65,'benchmark_pct':9.69,'tracking_error_pct':.035},'limitations':['Different fiscal dates; no aligned fund-level attribution.','Endpoint mean assets is a rough scale, not daily average or contribution to return.','Portfolio-level USD lending and trading, not S/D/EUR share class expenses.','Actual NAV already contains these amounts; no double deduction or future guarantee.','Institutional Plus access not verified at broker.'],'checks':checks,'motor_changed':False,'orders':0}
print(json.dumps(result,ensure_ascii=False,indent=2,sort_keys=True))
