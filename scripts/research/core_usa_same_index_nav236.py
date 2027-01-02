"""Historical same-index comparison: exact official NAV labels, cutoff 2026-12-24."""
import csv, hashlib, io, json, re, sys, subprocess
from datetime import datetime
from fractions import Fraction as F
from decimal import Decimal as D
from pathlib import Path
import xml.etree.ElementTree as ET
p=Path(sys.argv[1] if len(sys.argv)>1 else '.')
pins={'s.pdf':'545067f058a0091e3c3eb4b9f09e2bee5b735053ee1ac47fe7e948eb28248245','d.pdf':'4811c0cd3696e9c54cd517243f9c8eef5a5bff3d1d1ed533b070c75fd69c298d','sk.pdf':'b95f72e6feba8eab83e7adcdc1a6be9df60e473717d250bded465860b94fd614','dk.pdf':'8b19215fe92944c7950592f8488fdf34f0fca09a71d1b4faae9890e09cb2aa31','vk.pdf':'15accb0f8751d6f334d3b5567b305a4d4a7cc9748c923c43dd743dc32097f7e8','s.xml':'0704455f8ddbbdc7aab3c2ab9bf8624d5c3f898489ee2ca3189e78912fa5c947','d.xml':'1686c913ef9da8f10ef38f16fca186be56b7b706b46d3277d16f6c8d8ce166ff','Custodia_8_indexados_NAV82_historico.json':'7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5'}
checks=0
def check(x):
 global checks
 assert x
 checks+=1
for f,h in pins.items():check(hashlib.sha256((p/f).read_bytes()).hexdigest()==h)
cut='2026-12-24';ns={'s':'urn:schemas-microsoft-com:office:spreadsheet'}
def series(f,isin):
 raw=(p/f).read_text()
 check(isin in raw)
 # Whole spreadsheet has an invalid XML token outside NAV worksheet. Extract exact
 # worksheet only: no repairs to numeric data, verify each row twice.
 a=raw.index('<ss:Worksheet ss:Name="Historical NAVs">')
 b=raw.index('</ss:Worksheet>',a)+len('</ss:Worksheet>')
 frag=raw[a:b]
 root=ET.fromstring('<root xmlns:ss="'+ns['s']+'">'+frag+'</root>')
 out={}
 for r in root.findall('.//s:Row',ns):
  v=[x.text for x in r.findall('.//s:Data',ns)]
  if len(v)!=2: continue
  day=datetime.strptime(v[0].replace('Sept','Sep'),'%d/%b/%Y').date().isoformat()
  if day>cut:continue
  check(day not in out and F(v[1])>0)
  out[day]=F(v[1])
 pattern=r'<ss:Data ss:Type="String">(\d\d/\w{3,4}/\d{4})</ss:Data>\s*</ss:Cell>\s*<ss:Cell>\s*<ss:Data ss:Type="String">([0-9.]+)</ss:Data>'
 independent={datetime.strptime(d.replace('Sept','Sep'),'%d/%b/%Y').date().isoformat():F(v) for d,v in re.findall(pattern,frag) if datetime.strptime(d.replace('Sept','Sep'),'%d/%b/%Y').date().isoformat()<=cut}
 check(out==independent);return out
s=series('s.xml','IE000N4ZYX28');d=series('d.xml','IE00BDZS0987')
pack=json.loads((p/'Custodia_8_indexados_NAV82_historico.json').read_text())
f=next(x for x in pack['files'] if x['name']=='IE0032126645.csv');check(hashlib.sha256(f['csv'].encode()).hexdigest()==f['sha256'])
v={r['date']:F(r['nav_eur']) for r in csv.DictReader(io.StringIO(f['csv'])) if r['date']<=cut}
def pdf(f):
 return subprocess.check_output(['pdftotext','-layout',str(p/f),'-'],text=True)
for f,isin,cost,tr in [('sk.pdf','IE000N4ZYX28','0.05%','0.43%'),('dk.pdf','IE00BDZS0987','0.08%','0.46%'),('vk.pdf','IE0032126645','0.10%','0.01%')]:
 t=pdf(f);check(isin in t and cost in t and tr in t)
for f,isin,ret in [('s.pdf','IE000N4ZYX28','14,93'),('d.pdf','IE00BDZS0987','14,84')]:
 t=pdf(f);check(isin in t and '30-Nov-2026' in t and 'S&P 500 Net TR Index (EUR)' in t and ret in t and '15,33' in t)
series_map={'S':s,'D':d,'Vanguard':v}
days=sorted(set(s)&set(d)&set(v));check(len(days)>250 and days[-1]<=cut)
def calc(x,h):
 a=[x[i] for i in days];r=a[-1]/a[0]-1;mx=a[0];dd=F(0)
 for y in a:mx=max(mx,y);dd=min(dd,y/mx-1)
 # independent exhaustive peak/trough
 check(dd==min(a[j]/a[i]-1 for j in range(len(a)) for i in range(j+1)))
 check(abs(D(r.numerator)/D(r.denominator)-(D(a[-1].numerator)/D(a[-1].denominator)/(D(a[0].numerator)/D(a[0].denominator))-1))<D('1e-25'))
 lo=(a[-1]-h)/(a[0]+h)-1;hi=(a[-1]+h)/(a[0]-h)-1
 check(lo<=r<=hi)
 return {'return':float(r),'drawdown':float(dd),'low':float(lo),'high':float(hi)}
m={k:calc(x,F(1,200) if k!='Vanguard' else F(1,20000)) for k,x in series_map.items()}
diff={k:{'pp':100*(m[k]['return']-m['Vanguard']['return']),'low_pp':100*(m[k]['low']-m['Vanguard']['high']),'high_pp':100*(m[k]['high']-m['Vanguard']['low'])} for k in ['S','D']}
costs={'S':{'management':5,'transactions':43,'total':48},'D':{'management':8,'transactions':46,'total':54},'Vanguard':{'management':10,'transactions':1,'total':11}}
for c in costs.values():check(c['management']+c['transactions']==c['total'])
print(json.dumps({'cutoff':cut,'common':len(days),'first':days[0],'last':days[-1],'metrics':m,'difference_vs_vanguard':diff,'annual_KID_estimated_EUR_per_10000':costs,'issuer_1y_2026_11_30_percent':{'S':14.93,'D':14.84,'index':15.33},'checks':checks,'input_sha256':pins,'status':'RESEARCH_ONLY_NO_ENGINE_NO_ORDERS'},indent=2))
