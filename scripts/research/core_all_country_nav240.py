"""Public CNMV data, exact ISIN and price labels. Historical comparison, not live advice."""
import pathlib,json,hashlib,zipfile,xml.etree.ElementTree as ET,re,calendar,datetime,sys
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import core_monthly_relative_nav193 as prev
ROOT=pathlib.Path(__file__).resolve().parents[2];PLAN=ROOT/'docs/CORE_ALL_COUNTRY_NAV240_PLAN.json';sha=lambda b:hashlib.sha256(b).hexdigest();ISIN='ES0184894006'
def main(folder,navpath,out):
 p=pathlib.Path(folder);plan=json.loads(PLAN.read_bytes());assert sha(PLAN.read_bytes())=='5aeed51810ac964c142d9ee68c7c0b8836b924288d943bf627bf9820f3816b18'
 links=json.loads((p/'links.json').read_text());marks={};sources=[];checks=0
 for month in sorted(links):
  y,m=map(int,month.split('-'));n=calendar.monthrange(y,m)[1];stamp=month.replace('-','')
  f=p/(month+'.zip');raw=f.read_bytes()
  with zipfile.ZipFile(f) as z:
   data=z.read('FONDMENS_'+stamp+'.xml');reg=z.read('FONDREGISTRO_'+stamp+'.xml')
  root=ET.fromstring(data);regs=ET.fromstring(reg)
  assert root.findtext('FechaDatos')==regs.findtext('FechaDatos')==stamp
  ent=[e for e in root.findall('Entidad') if e.findtext('Tipo')=='FI' and e.findtext('NumeroRegistro')=='5539'];rege=[e for e in regs.findall('Entidad') if e.findtext('Tipo')=='FI' and e.findtext('NumeroRegistro')=='5539'];assert len(ent)==len(rege)==1
  cl=[c for c in ent[0].findall('.//Clase') if c.findtext('ISIN')==ISIN];rcl=[c for c in rege[0].findall('.//Clase') if c.findtext('ISIN')==ISIN];assert len(cl)==len(rcl)==1 and cl[0].findtext('NumeroClase')==rcl[0].findtext('NumeroClase')=='0' and rege[0].findtext('ETF')=='NO'
  vals={int(v.tag.removeprefix('VL_Dia')):D(v.text) for v in cl[0].find('VLDiario')};assert set(vals)==set(range(1,32))
  # Independent byte-level selection anchored by exact ISIN and next VLDiario block.
  exact=re.findall(rb'<ISIN>ES0184894006</ISIN>\s*<VLDiario>(.*?)</VLDiario>',data,re.S);assert len(exact)==1
  independent={int(k):D(v.decode()) for k,v in re.findall(rb'<VL_Dia(\d+)>(.*?)</VL_Dia\1>',exact[0])};assert vals==independent
  for day,x in vals.items():
   if day>n:assert x==0
   else:
    assert x>0 and x.is_finite();d=datetime.date(y,m,day).isoformat();assert d not in marks;marks[d]=x
   checks+=1
  sources.append(dict(month=month,url=links[month],zipSha256=sha(raw),xmlSha256=sha(data),registerSha256=sha(reg),name=rege[0].findtext('Denominacion'),etf=False,first=str(vals[1]),last=str(vals[n]),naturalDays=n))
  checks+=8
 assert len(sources)==20 and len(marks)==608
 # CNMV official issuer report VL values and first-semester return reconcile against downloaded daily files.
 assert marks['2025-01-01']==D('1.1227') and marks['2025-12-31']==D('1.2136') and marks['2026-06-30']==D('1.3712')
 with localcontext() as ctx:
  ctx.prec=50;data=prev.load(navpath);glob=data['IE00B03HD191'];em=data['IE0031786696'];dates=sorted(set(marks)&set(glob)&set(em));assert dates[0]>='2025-01-01' and dates[-1]=='2026-08-31'
  curves={'myinvestor':[D(10000)*marks[d]/marks[dates[0]] for d in dates],'global':[D(10000)*glob[d]/glob[dates[0]] for d in dates],'blend90_10':[D(9000)*glob[d]/glob[dates[0]]+D(1000)*em[d]/em[dates[0]] for d in dates]}
  rational={'myinvestor':[F(10000)*F(marks[d])/F(marks[dates[0]]) for d in dates],'global':[F(10000)*F(glob[d])/F(glob[dates[0]]) for d in dates],'blend90_10':[F(9000)*F(glob[d])/F(glob[dates[0]])+F(1000)*F(em[d])/F(em[dates[0]]) for d in dates]}
  def q(x):return float(x.quantize(D('0.000001')))
  res={}
  for k,curve in curves.items():
   rc=rational[k];assert all(abs(a-D(b.numerator)/D(b.denominator))<D('1e-40') for a,b in zip(curve,rc));checks+=len(curve)
   peak=curve[0];dd=D(0)
   for v in curve:peak=max(peak,v);dd=min(dd,v/peak-1)
   exact=min(v/max(rc[:i+1])-1 for i,v in enumerate(rc));assert abs(dd-D(exact.numerator)/D(exact.denominator))<D('1e-40')
   res[k]={'endEUR':q(curve[-1]),'returnPct':q((curve[-1]/10000-1)*100),'drawdownPct':q(-dd*100),'curveEUR':[q(x) for x in curve]};checks+=1
  # The 4-decimal CNMV daily values are rounded; bound endpoint return conservatively.
  def bounds(series):
   a=F(series[dates[0]]);b=F(series[dates[-1]]);half=F(1,20000)
   return F(10000)*(b-half)/(a+half),F(10000)*(b+half)/(a-half)
  lo,hi=bounds(marks);lg,hg=bounds(glob);le,he=bounds(em);l90=F(9,10)*lg+F(1,10)*le;h90=F(9,10)*hg+F(1,10)*he
  def interval(a,b):return [q(D(a.numerator)/D(a.denominator)),q(D(b.numerator)/D(b.denominator))]
  result={'schema':'NAV240_ALL_COUNTRY','scope':plan['scope'],'planSha256':sha(PLAN.read_bytes()),'sourceNav82Sha256':prev.PLAN['sourceSha256'],'checks':checks,'sources':sources,'dates':dates,'initialEUR':10000,'start':dates[0],'end':dates[-1],'dataCountCalendarDays':len(marks),'commonDateCount':len(dates),'curves':res,'roundingDeltaVsGlobalEUR':interval(lo-hg,hi-lg),'roundingDeltaVsBlendEUR':interval(lo-h90,hi-l90),'CNMVreportH12026ReturnPct':q((marks['2026-06-30']/marks['2025-12-31']-1)*100),'KID20260101estimatedCostEURper10000':{'managementAdministration':43,'transactions':11,'total':54},'fundPolicyChanged2024':True,'motorRunAvailable':False,'productionAdmitted':False}
  pathlib.Path(out).write_text(json.dumps(result,ensure_ascii=False,sort_keys=True,indent=2)+'\n');print({k:{a:b for a,b in v.items() if a!='curveEUR'} for k,v in res.items()},'dates',len(dates),dates[0],dates[-1],'checks',checks)
if __name__=='__main__':main(*sys.argv[1:])
