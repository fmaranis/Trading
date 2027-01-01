"""Issuer annual returns only, 2003–13 complete common years; no real orders."""
import json,sys,hashlib
from decimal import Decimal as D, localcontext
from pathlib import Path
from fractions import Fraction as F
ROOT=Path(__file__).parent
PLAN=ROOT/'core_pre2014_nav199_plan.json'
# 2003 from issuer interim June 2013 pp 97,181 (one decimal);
# 2004–13 from issuer interim June 2014 pp105,196 (two decimals).
USA=['6.2','1.98','19.93','2.72','-5.50','-34.28','21.47','22.00','4.57','13.14','25.52']
WORLD=['10.6','6.10','25.85','7.15','-1.94','-37.73','25.48','19.14','-2.63','13.77','20.87']
# Independently published annual chart reprints 2015, 2017, 2018, only pre-2014 years.
REPRINTS=[(2005,['19.93','2.72','-5.50','-34.28','21.47','22.00','4.57','13.14','25.52'],['25.85','7.15','-1.94','-37.73','25.48','19.14','-2.63','13.77','20.87']),(2008,['-34.28','21.47','22.00','4.57','13.14','25.52'],['-37.73','25.48','19.14','-2.63','13.77','20.87']),(2009,['21.47','22.00','4.57','13.14','25.52'],['25.48','19.14','-2.63','13.77','20.87'])]
def calc():
 with localcontext() as ctx:
  ctx.prec=50; checks=0
  for start,u,g in REPRINTS:
   for j,(a,b) in enumerate(zip(u,g)):
    assert USA[start+j-2003]==a and WORLD[start+j-2003]==b;checks+=2
  rows=[(year,D(a),D(b),D('.05') if year==2003 else D('.005')) for year,a,b in zip(range(2003,2014),USA,WORLD)]
  def prod(vals):
   p=D(1)
   for x in vals:p*=x
   return p
  def q(v):return float((v*100).quantize(D('.000001')))
  windows=[]
  for start,end in [(2000,2004),(2005,2009),(2010,2013),(2000,2013)]:
   r=[x for x in rows if start<=x[0]<=end];n=len(r)
   u=prod(1+x[1]/100 for x in r);g=prod(1+x[2]/100 for x in r)
   ur=F(1);gr=F(1)
   for _,a,b,_ in r:ur*=1+F(a)/100;gr*=1+F(b)/100
   assert abs(u-D(ur.numerator)/D(ur.denominator))<D('1e-45');assert abs(g-D(gr.numerator)/D(gr.denominator))<D('1e-45');checks+=2
   ulo=prod(1+(x[1]-x[3])/100 for x in r);uhi=prod(1+(x[1]+x[3])/100 for x in r);glo=prod(1+(x[2]-x[3])/100 for x in r);ghi=prod(1+(x[2]+x[3])/100 for x in r)
   lo=ulo/ghi;hi=uhi/glo;rel=u/g
   assert lo<=rel<=hi;checks+=1
   windows.append(dict(requested=[start,end],actual=[r[0][0],r[-1][0]],n=n,missingYears=[y for y in range(start,end+1) if y<2003],usaReturnPct=q(u-1),globalReturnPct=q(g-1),deltaPP=q(u-g),relativeReturnPct=q(rel-1),relativeRoundingBoundsPct=[q(lo-1),q(hi-1)],usaCagrPct=q(u**(D(1)/n)-1),globalCagrPct=q(g**(D(1)/n)-1),positiveYears=sum(a>b for _,a,b,_ in r)))
  # Exact independently published wealth endpoints for ten years through June 2013.
  # These endpoints are not spliced into calendar series.
  a,b=D(820381),D(866429);base=D(500000)
  mid=dict(start='2003-06-30',end='2013-06-30',initialEUR=int(base),usaFinalEUR=int(a),worldFinalEUR=int(b),relativeReturnPct=q(a/b-1),usaReturnPct=q(a/base-1),globalReturnPct=q(b/base-1),annualizedUSA=q((a/base)**D('.1')-1),annualizedWorld=q((b/base)**D('.1')-1))
  assert abs(D(str(mid['annualizedUSA']))-D('5.08'))<D('.01') and abs(D(str(mid['annualizedWorld']))-D('5.65'))<D('.01');checks+=2
  return dict(schema='NAV199_ISSUER_HISTORICAL_ANNUAL',scope='DESCRIPTIVE_EXISTING_PAST_WINDOWS_NOT_INDEPENDENT',planSha256=hashlib.sha256(PLAN.read_bytes()).hexdigest(),years=[dict(year=y,usaPct=str(a),worldPct=str(b),roundingHalfPP=str(r)) for y,a,b,r in rows],windows=windows,midyearPublishedTenYears=mid,checks=checks)
if __name__=='__main__':Path(sys.argv[1]).write_text(json.dumps(calc(),sort_keys=True,indent=2)+'\n')
