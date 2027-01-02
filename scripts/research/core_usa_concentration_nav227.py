"""Issuer snapshot concentration, no historical return inference, no account/engine."""
from pathlib import Path
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import hashlib,json
ROOT=Path(__file__).resolve().parents[2];DOC=ROOT/'docs'
def read(n):return json.loads((DOC/n).read_text())
def sha(n):return hashlib.sha256((DOC/n).read_bytes()).hexdigest()
inp='CORE_USA_CONCENTRATION_NAV227_INPUT.json';p=read(inp)
for k,v in p['prior_inputs'].items():assert sha(k)==v
g=read('CORE_STRUCTURAL_NAV216_INPUT.json');k=read('CORE_UNIVERSE_STRUCTURE_NAV217_INPUT.json')
assert g['portfolioSnapshotDate']==p['holdings_date']==k['holdingsDate'];assert g['global']['isin']=='IE00B03HD191'
assert p['usa_isin']=='IE0032126645'
a={n:sum(map(D,v)) for n,v in g['global']['top10Pct'].items()};b={n:sum(map(D,v)) for n,v in p['usa_top_securities_pct'].items()}
assert set(a)==set(b) and len(a)==9 and sum(map(len,g['global']['top10Pct'].values()))==sum(map(len,p['usa_top_securities_pct'].values()))==10
gu=D(g['global']['countriesPct']['USA']);uu=D(p['usa_country_pct']);ga=sum(a.values());ua=sum(b.values())
cost={x['isin']:D(x['ocf'])+D(x['transaction']) for x in k['classes']}
gc,uc=cost[g['global']['isin']],cost[p['usa_isin']];checks=0
def ck(v):
 global checks
 assert v;checks+=1
def calc(v,w,q):return v*(1-q)+w*q
def eq(a,b):return abs(F(a)-b)<F(1,10**24)
with localcontext() as c:
 c.prec=40;rows=[]
 for w in p['weights_pct']:
  s=D(w)/100;q=F(w,100)
  country=calc(gu,uu,s);group=calc(ga,ua,s);issuers={n:calc(a[n],b[n],s) for n in a}
  ck(eq(country,F(gu)*(1-q)+F(uu)*q));ck(eq(group,F(ga)*(1-q)+F(ua)*q));ck(group==sum(issuers.values()))
  for n,x in issuers.items():ck(eq(x,F(a[n])*(1-q)+F(b[n])*q))
  costpct=calc(gc,uc,s);ck(eq(costpct,F(gc)*(1-q)+F(uc)*q))
  hhi=sum(x*x for x in issuers.values())/10000;ck(eq(hhi,sum((F(a[n])*(1-q)+F(b[n])*q)**2 for n in a)/10000))
  # Rounding bounds (assuming nearest reported precision and exactly these ten securities).
  country_lower=calc(gu-D('.005'),uu-D('.005'),s);country_upper=calc(gu+D('.005'),min(D(100),uu+D('.005')),s)
  top_lower=group-D('.00005');top_upper=group+D('.00005')
  ck(country_lower<=country<=country_upper and top_lower<=group<=top_upper)
  stress=[]
  for us,other in p['stress_pairs_pct']:
   base=(gu*D(us)+(100-gu)*D(other))/100;mix=(country*D(us)+(100-country)*D(other))/100
   delta=mix-base;ck(eq(delta,(F(country)-F(gu))*F(us-other,100)))
   stress.append(dict(US=us,other=other,global_return_pct=str(base),mix_return_pct=str(mix),delta_pp=str(delta)))
  rows.append(dict(sleeve_pct=w,usa_weight_pct=str(country),usa_increase_pp=str(country-gu),usa_display_interval_pct=[str(country_lower),str(country_upper)],shared9_pct=str(group),shared9_increase_pp=str(group-ga),shared9_display_interval_pct=[str(top_lower),str(top_upper)],issuers_pct={n:str(v) for n,v in issuers.items()},partial_hhi_lower_bound=str(hhi),estimated_internal_cost_pct=str(costpct),estimated_saving_eur_per_10000=str((gc-costpct)*100),hypothetical_country_stress=stress))
 def caps(values,start,end):
  out=[]
  for cap in map(D,values):
   w=(cap-start)/(end-start);ck(w>=0 and w<=1);ck(eq(w,(F(cap)-F(start))/(F(end)-F(start))))
   out.append(dict(cap_pct=str(cap),max_sleeve_pct=str(w*100)))
  return out
 result=dict(scope=p['scope'],input_sha256=sha(inp),holdings_date=p['holdings_date'],shared_issuers=9,overlap_lower_bound_pct=str(sum(min(a[i],b[i]) for i in a)),whole_holdings_overlap_known=False,rows=rows,us_caps=caps(p['illustrative_us_caps_pct'],gu,uu),issuer_caps=caps(p['illustrative_shared_issuer_caps_pct'],ga,ua),checks=checks,market_returns_used=0,motor_admitted=False)
 print(json.dumps(result,indent=2))
