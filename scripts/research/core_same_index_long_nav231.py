"""Same-index older funds; official annual statements and already downloaded D actual NAV."""
import pathlib,sys,hashlib,subprocess,re,json,datetime as dt,xml.etree.ElementTree as ET
from fractions import Fraction as F
from decimal import Decimal as D,localcontext
from math import prod
base=pathlib.Path(sys.argv[1]); old=pathlib.Path(sys.argv[2]); gpath=pathlib.Path(sys.argv[3])
pins={'fidelity':'7f71ab2b0ab30c821fdbf6ad1a63669c8826ee6b0901c3fde7e5038d652217d4','global':'8f5f3f37f3eeeca09cd9a7926d929b6e4e7e8e942e62e2bb9fdfc1464d0d3dd8','D':'cd1f4d6a0d91f8e23b69be91cc777435b81e9f070265bde8da22d5f87dd089e7','NAV82':'7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5'}
checks=0
def ck(q,m):
 global checks
 if not q:raise ValueError(m)
 checks+=1
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
files={'fidelity':base/'fidelity.pdf','global':old/'vanguard-factsheet.pdf','D':base/'d.download','NAV82':gpath}
for k,p in files.items():ck(sha(p)==pins[k],k)
f=subprocess.check_output(['pdftotext','-layout',str(files['fidelity']),'-'],text=True);g=subprocess.check_output(['pdftotext','-layout',str(files['global']),'-'],text=True)
ck(all(x in f for x in ['30.11.2026','IE00BYX5NX33','20.03.18','MSCI World Index (Net)','0.12%','Accumulating']),'Fidelity class')
ck(all(x in g for x in ['30 November 2026','IE00B03HD191','MSCI World Index']),'Global class')
def parse(s,head,tail,labels,pattern):
 block=s.split(head,1)[1].split(tail,1)[0]
 out=[]
 for label in labels:
  line=next(l.split(label,1)[1] for l in block.splitlines() if re.search(r'(?:^|\s{2,})'+re.escape(label)+r'\s{2,}',l))
  out.append([F(x) for x in re.findall(pattern,line)])
 return out
fr,fi=parse(f,'Performance for 12 month periods in EUR (%)','Performance for calendar years',['Fund','Index'],r'(-?\d+\.\d+)')
gr,gi=parse(g,'Rolling 12-month performance','**',['Fund (Net of expenses)','Benchmark'],r'(-?\d+\.\d+)%')
ck(fr==list(map(F,['17.5','5.5','29.3','-2.4','6.6','31.9','6.4','15.4'])) and len(gr)==10 and len(gi)==10 and len(fi)==8,'exact table dimensions')
gr=gr[-8:];gi=gi[-8:];ck(all(abs(a-b)<=F('.055') for a,b in zip(fi,gi)),'same benchmark at reported precision')
# D issuer XML NAV and monthly accumulation; no daily data for Fidelity.
n={'s':'urn:schemas-microsoft-com:office:spreadsheet'}
sheets={sh.attrib['{'+n['s']+'}Name']:[[d.text for d in row.findall('s:Cell/s:Data',n)] for row in sh.findall('s:Table/s:Row',n)] for sh in ET.parse(files['D']).getroot().findall('s:Worksheet',n)}
facts={r[0]:r[1] for r in sheets['Key Facts'] if len(r)>=2}
ck(facts['ISIN']=='IE00BD0NCM55' and facts['Share Class Currency']=='EUR' and facts['Share Class launch date']=='11/May/2017' and facts['Benchmark Index']=='MSCI World Index Net (EUR)','D identity')
months={}
for r in sheets['Growth of Hypothetical 10,000'][1:]:
 if len(r)!=3:continue
 t=dt.datetime.strptime(r[0].replace('Sept','Sep'),'%a, %d %b %Y').date().isoformat()
 if t<='2026-12-24':months[t]=[F(v.replace(',','')) for v in r[1:]]
years=list(range(2019,2027)); ds=[];di=[]
for y in years:
 a,b=months[f'{y-1}-11-30'],months[f'{y}-11-30'];ds.append(100*(b[0]/a[0]-1));di.append(100*(b[1]/a[1]-1))
ck(all(abs(a-b)<=F('.01') for a,b in zip(di,gi)),'D monthly benchmark vs Vanguard')
def val(x):return round(float(x),10)
def wealth(v):return prod(1+x/100 for x in v)
def bounds(v,e):return wealth([x-e for x in v]),wealth([x+e for x in v])
def term(r,e):
 x=wealth(r);lo,hi=bounds(r,e)
 with localcontext() as ctx:
  ctx.prec=45
  independent=prod(D(1)+D(z.numerator)/D(z.denominator)/100 for z in r);ck(abs(independent-D(x.numerator)/D(x.denominator))<D('1e-40'),'independent decimal')
 return x,lo,hi
ff,fl,fh=term(fr,F('.05'));gg,gl,gh=term(gr,F('.005'))
d0,d1=months['2018-11-30'][0],months['2026-11-30'][0];dd=d1/d0;dl=(d1-F('.005'))/(d0+F('.005'));dh=(d1+F('.005'))/(d0-F('.005'))
ck(wealth(ds)==dd,'D monthly telescoping')
annual=[]
for i,y in enumerate(years):
 a,b,c=fr[i],gr[i],ds[i];annual.append(dict(endNov=y,Fidelity_pct=val(a),Global_pct=val(b),D_pct=val(c),Fidelity_minus_Global_pp=val(a-b),Fidelity_difference_bounds_pp=[val(a-b-F('.055')),val(a-b+F('.055'))]))
terms={}
for k,(x,l,h) in {'Fidelity':(ff,fl,fh),'Global':(gg,gl,gh),'D':(dd,dl,dh)}.items():terms[k]={'terminal_eur10k':val(x*10000),'terminal_bounds_eur':[val(l*10000),val(h*10000)],'CAGR_pct':val((float(x)**(1/8)-1)*100)}
diff={}
for k,(x,l,h) in {'Fidelity':(ff,fl,fh),'D':(dd,dl,dh)}.items():diff[k]={'versus_Global_eur10k':val(10000*(x-gg)),'rounding_bounds_eur':[val(10000*(l-gh)),val(10000*(h-gl))]}
# Full D daily history compared to Global on exact common dates, independent running peak.
raw=json.loads(gpath.read_text()); gf=next(x for x in raw['files'] if x['name']=='IE00B03HD191.csv');ck(hashlib.sha256(gf['csv'].encode()).hexdigest()==gf['sha256'],'global csv')
gm={line.split(',')[0]:F(line.split(',')[1]) for line in gf['csv'].strip().splitlines()[1:]}
dm={dt.datetime.strptime(r[0].replace('Sept','Sep'),'%d/%b/%Y').date().isoformat():F(r[1]) for r in sheets['Historical NAVs'] if len(r)==2}
dates=sorted(t for t in set(dm)&set(gm) if '2017-05-11'<=t<='2026-12-24');ck(dates[0]=='2017-05-11' and dates[-1]=='2026-12-23','full overlap')
def daily(m,e):
 v=[m[t] for t in dates];first,last=v[0],v[-1];peak=v[0];draw=F(0);lo=F(0);hi=F(0)
 for a in v[1:]:
  draw=min(draw,a/peak-1);lo=min(lo,(a-e)/(peak+e)-1);hi=min(hi,(a+e)/(peak-e)-1);peak=max(peak,a)
 # independent exhaustive direct true displayed values check (numeric only; exact peak sweep primary)
 independent=min(min(float(x)/float(y)-1 for y in v[:i+1]) for i,x in enumerate(v));ck(abs(independent-float(draw))<1e-12,'independent drawdown')
 return dict(return_pct=val(100*(last/first-1)),return_bounds_pct=[val(100*((last-e)/(first+e)-1)),val(100*((last+e)/(first-e)-1))],drawdown_pct=val(100*draw),drawdown_bounds_pct=[val(100*lo),val(100*hi)])
dailyD=daily(dm,F('.005'));dailyG=daily(gm,F('.00005'))
print(json.dumps(dict(scope='OLDER_SAME_INDEX_VEHICLES_RETROSPECTIVE_NOT_SELECTION',sources_sha256=pins,annual=annual,Nov2018_Nov2026=terms,terminal_advantage=diff,full_daily_D_Global={'start':dates[0],'end':dates[-1],'common_count':len(dates),'D':dailyD,'Global':dailyG},Fidelity_daily_verified=False,Fidelity_current_KID_verified=False,ongoing_cost_pct_issuer={'Fidelity':'0.12','Global':'0.18','D':'0.12'},broker_public_ter_pct_Fidelity='0.1',no_real_orders=True,production_admitted=False,checks=checks),indent=2))
