"""NAV226 read-only evaluator. No networking, market data acquisition or order execution."""
from decimal import Decimal as D, localcontext
from datetime import date, datetime, timezone
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2]
PLAN_PATH=ROOT/'docs/CORE_USA_SLEEVE_PROSPECTIVE_NAV226_PLAN.json'
PLAN=json.loads(PLAN_PATH.read_text())
HEX=re.compile(r'^[0-9a-f]{64}$')
def check(v,label):
 if not v:raise ValueError(label)
def instant(s):
 v=datetime.fromisoformat(s);check(v.tzinfo is not None and v.utcoffset() is not None,'timestamp timezone');return v.astimezone(timezone.utc)
def dec(v):
 n=D(str(v));check(n.is_finite(),'finite');return n
def validate(package,asof,fixture=False):
 check(isinstance(asof,datetime) and asof.tzinfo is not None,'asof')
 check(package['classification']==('SYNTHETIC_FIXTURE' if fixture else 'FINAL_ISSUER_OBSERVATIONS'),'classification')
 check(asof>=instant(PLAN['earliest_evaluation_utc']),'evaluation embargo')
 cal=package['calendar'];dates=[]
 for year in range(2027,2030):
  p=cal[str(year)];labels=p['labels'];check(len(labels)>=200 and len(labels)<=270,'calendar count')
  check(labels==sorted(set(labels)),'calendar order/duplicates')
  check(all(date.fromisoformat(x).year==year and date.fromisoformat(x).weekday()<5 for x in labels),'calendar year/weekday')
  check(labels[0]>=max(PLAN['first_permitted_valuation'],f'{year}-01-01') and labels[-1]<=PLAN['last_permitted_valuation'],'calendar bounds')
  check(date.fromisoformat(labels[0]).day<=12 and date.fromisoformat(labels[-1]).month==12 and date.fromisoformat(labels[-1]).day>=20,'calendar endpoints')
  check(instant(p['frozen_at']).date()<date.fromisoformat(labels[0]),'late calendar')
  check(HEX.fullmatch(p['source_sha256']) and p['provenance']=='OFFICIAL_COMMON_CALENDAR','calendar provenance')
  dates+=labels
 rows=package['rows'];check([x['date'] for x in rows]==dates,'incomplete/unexpected calendar')
 for r in rows:
  d=date.fromisoformat(r['date'])
  check(set(r['marks'])=={PLAN['benchmark'],PLAN['sleeve']},'exact classes')
  for key,m in r['marks'].items():
   check(m['isin']==key and m['currency']=='EUR' and m['status']=='FINAL','mark identity/status')
   check(HEX.fullmatch(m['source_sha256']),'mark provenance')
   at=instant(m['published_at']);check(d<=at.date() and at<=asof,'publication chronology')
   check(dec(m['nav'])>0,'positive VL')
 return rows
def stats(rows,bp):
 with localcontext() as ctx:
  ctx.prec=45
  a=PLAN['benchmark'];b=PLAN['sleeve'];w=D(PLAN['initial_sleeve_weight']);fee=D(bp)/10000;capital=D(PLAN['initial_eur'])
  price=lambda r,k:dec(r['marks'][k]['nav'])
  g0=price(rows[0],a);u0=price(rows[0],b)
  base=[capital*price(r,a)/g0 for r in rows]
  mix=[capital*((1-w)*price(r,a)/g0+w*(1-fee)*price(r,b)/u0) for r in rows]
  mix[-1]-=capital*w*(1-fee)*price(rows[-1],b)/u0*fee
  def dd(v):
   top=capital;worst=D(0)
   for x in v:top=max(top,x);worst=min(worst,x/top-1)
   return worst
  n=(date.fromisoformat(rows[-1]['date'])-date.fromisoformat(rows[0]['date'])).days;check(n>0,'nonzero block')
  ratio=mix[-1]/base[-1];delta=ratio**(D('365.2425')/n)-1
  down=[i for i in range(1,len(base)) if base[i]<base[i-1]]
  capture=None if not down else sum(mix[i]/mix[i-1]-1 for i in down)/sum(base[i]/base[i-1]-1 for i in down)
  return dict(terminal_global=str(base[-1]),terminal_candidate=str(mix[-1]),terminal_difference=str(mix[-1]-base[-1]),relative_cagr=str(delta),global_mdd=str(dd(base)),candidate_mdd=str(dd(mix)),mdd_worsening=str(dd(base)-dd(mix)),down_capture=None if capture is None else str(capture),down_count=len(down),days=n,labels=len(rows))
def evaluate(package,asof,fixture=False):
 # This draft must never treat caller-supplied digest strings as verified real provenance.
 # The scoring core is executable; a later independently verified archive adapter is required.
 check(fixture,'REAL_ARCHIVE_ADAPTER_NOT_ACTIVATED')
 rows=validate(package,asof,fixture);out=[]
 for bp in PLAN['incremental_cost_bp_per_sleeve_leg']:
  full=stats(rows,bp);blocks=[stats([r for r in rows if r['date'].startswith(str(y))],bp) for y in range(2027,2030)]
  c=PLAN['criteria'];criteria={'relative_cagr':dec(full['relative_cagr'])>=dec(c['relative_cagr_min']),'drawdown':dec(full['mdd_worsening'])<=dec(c['max_drawdown_delta']),'annual_blocks':sum(dec(b['terminal_difference'])>0 for b in blocks)>=c['annual_blocks_positive_min'],'down_capture':full['down_capture'] is not None and dec(full['down_capture'])<=dec(c['max_down_capture'])}
  out.append(dict(bp=bp,full=full,blocks=blocks,criteria=criteria))
 passed=all(all(x['criteria'].values()) for x in out)
 return {'status':('SYNTHETIC_ONLY' if fixture else 'REVIEW_ONLY') if passed else 'CRITERIA_FAIL','fixture':fixture,'passed':passed,'scenarios':out,'motor_admitted':False,'trade_authorized':False,'collection_enabled':False}
