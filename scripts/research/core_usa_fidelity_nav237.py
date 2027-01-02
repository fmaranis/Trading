"""Issuer factsheet calendar/month-end labels, never infer missing Fidelity daily NAV."""
from fractions import Fraction as F
from decimal import Decimal as D
from datetime import datetime
import csv,io,re,hashlib,subprocess,json,sys,xml.etree.ElementTree as ET
from pathlib import Path
p=Path(sys.argv[1] if len(sys.argv)>1 else '.')
pins={'f.pdf':'48bea60c3b6d621b9e523166a280127aaae4f0c450a813786a2a6b824528ab29','kid.pdf':'b9ec3d374253d3100530881e2773362211f2e00a83a1bab2280cfbf6e251c841','prev/d.xml':'1686c913ef9da8f10ef38f16fca186be56b7b706b46d3277d16f6c8d8ce166ff','prev/d.pdf':'4811c0cd3696e9c54cd517243f9c8eef5a5bff3d1d1ed533b070c75fd69c298d','prev/s.pdf':'545067f058a0091e3c3eb4b9f09e2bee5b735053ee1ac47fe7e948eb28248245','prev/s.xml':'0704455f8ddbbdc7aab3c2ab9bf8624d5c3f898489ee2ca3189e78912fa5c947','prev/result.json':'404b1a1b23a628f757c7ede3d79a7a5471c6e318ca4aa13a8f38038a66ef0316','Custodia_8_indexados_NAV82_historico.json':'7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5'}
checks=0
def ck(x):
 global checks
 assert x
 checks+=1
for f,h in pins.items():ck(hashlib.sha256((p/f).read_bytes()).hexdigest()==h)
def pdf(f):return subprocess.check_output(['pdftotext','-layout',str(p/f),'-'],text=True)
txt=pdf('f.pdf'); kid=pdf('kid.pdf')
ck('IE00BYX5MX67' in txt and '30.11.2026 Monthly Factsheet' in txt and 'S&P 500 Index (Net)' in txt and '0.06%' in txt and '20.03.18' in txt)
ck('IE00BYX5MX67' in kid and '30-04-2026' in kid and re.search(r'otros costes administrativ os\s+6 EUR',kid) and re.search(r'Costes de operacio.n.*0 EUR',kid))
lines=txt.splitlines()
def rows(heading,n):
 i=next(i for i,s in enumerate(lines) if heading in s)
 f=next(s for s in lines[i+1:i+9] if re.search(r'\s{2,}Fund\s{2,}[-0-9]',s))
 b=next(s for s in lines[i+1:i+9] if re.search(r'\s{2,}Index\s{2,}[-0-9]',s))
 get=lambda x:[F(y) for y in re.findall(r'-?\d+\.\d+',x)][-n:]
 return get(f),get(b)
f,idx=rows('Performance for 12 month periods',8);fc,ic=rows('Performance for calendar years',7)
ck(f==list(map(F,['18.4','7.6','35.3','-1.2','6.9','37.7','4.2','15.3'])));ck(fc==list(map(F,['33.0','7.9','37.8','-13.1','21.4','32.8','3.5'])))
ck(idx==list(map(F,['18.5','7.7','35.4','-1.2','6.9','37.7','4.3','15.3'])))
pack=json.loads((p/'Custodia_8_indexados_NAV82_historico.json').read_text());v=next(x for x in pack['files'] if x['name']=='IE0032126645.csv');ck(hashlib.sha256(v['csv'].encode()).hexdigest()==v['sha256'])
cut='2026-11-30';v={r['date']:F(r['nav_eur']) for r in csv.DictReader(io.StringIO(v['csv'])) if r['date']<=cut}
def xml(f,isin):
 raw=(p/f).read_text();ck(isin in raw);a=raw.index('<ss:Worksheet ss:Name="Historical NAVs">');b=raw.index('</ss:Worksheet>',a)+len('</ss:Worksheet>')
 frag=raw[a:b];ns={'s':'urn:schemas-microsoft-com:office:spreadsheet'}
 root=ET.fromstring('<root xmlns:ss="'+ns['s']+'">'+frag+'</root>');out={}
 for r in root.findall('.//s:Row',ns):
  vals=[d.text for d in r.findall('.//s:Data',ns)]
  if len(vals)!=2:continue
  day=datetime.strptime(vals[0].replace('Sept','Sep'),'%d/%b/%Y').date().isoformat()
  if day>cut:continue
  ck(day not in out);out[day]=F(vals[1]);ck(out[day]>0)
 # independent extraction of only price rows as confirmation
 pat=r'<ss:Data ss:Type="String">(\d\d/\w{3,4}/\d{4})</ss:Data>\s*</ss:Cell>\s*<ss:Cell>\s*<ss:Data ss:Type="String">([0-9.]+)</ss:Data>'
 independent={day:F(value) for date,value in re.findall(pat,frag) if (day:=datetime.strptime(date.replace('Sept','Sep'),'%d/%b/%Y').date().isoformat())<=cut}
 ck(independent==out);return out
d=xml('prev/d.xml','IE00BDZS0987');s=xml('prev/s.xml','IE000N4ZYX28')
def bounds_pct(rs):
 a=[]
 for bump in [-F(1,20),F(0),F(1,20)]:
  z=F(10000)
  for x in rs:z*=1+(x+bump)/100
  # independently multiply Decimal quantities
  q=D(10000)
  for x in rs:q*=1+(D(x.numerator)/D(x.denominator)+D(bump.numerator)/D(bump.denominator))/100
  ck(abs(q-D(z.numerator)/D(z.denominator))<D('1e-20'));a.append(z)
 return a
def nav_bounds(a,b,h):return [10000*(b-h)/(a+h),10000*b/a,10000*(b+h)/(a-h)]
def period(ys,month,rs,bench):
 days=[max(k for k in v if k.startswith(f'{y:04}-{month:02}')) for y in ys]
 other_days=[max(k for k in d if k.startswith(day[:7])) for day in days]
 if month==11:ck(days==other_days)
 else:ck(len(days)==len(other_days))
 vals={'Fidelity':bounds_pct(rs),'index_rounded_Fidelity':bounds_pct(bench),'Vanguard':nav_bounds(v[days[0]],v[days[-1]],F(1,20000)),'BlackRock_D':nav_bounds(d[other_days[0]],d[other_days[-1]],F(1,200))}
 differences={}
 for k in (['Vanguard','BlackRock_D'] if days==other_days else ['Vanguard']):
  a,b=vals['Fidelity'],vals[k];differences[k]=[float(a[0]-b[2]),float(a[1]-b[1]),float(a[2]-b[0])]
 allrows=[]
 for i,(before,after) in enumerate(zip(days,days[1:])):
  x=F(10000)*(1+rs[i]/100);vret=100*(v[after]/v[before]-1);dret=100*(d[other_days[i+1]]/d[other_days[i]]-1)
  allrows.append({'from':before,'to':after,'fidelity_reported_pct':float(rs[i]),'index_reported_pct':float(bench[i]),'vanguard_pct':float(vret),'blackrock_d_pct':float(dret) if days==other_days else None})
 return {'dates':days,'blackrock_d_dates':other_days,'exact_daily_label_match':days==other_days,'wealth_bounds_eur':{k:list(map(float,x)) for k,x in vals.items() if k!='BlackRock_D' or days==other_days},'fidelity_minus_others_bounds_eur':differences,'rows':allrows}
nov=period(range(2018,2027),11,f,idx);cal=period(range(2018,2026),12,fc,ic)
# One-year all 4 actual month-end labels + rounded Fidelity issuer return.
a,b=nov['dates'][-2:];ck(a in s and b in s);year={'Fidelity':bounds_pct(f[-1:]),'Vanguard':nav_bounds(v[a],v[b],F(1,20000)),'BlackRock_D':nav_bounds(d[a],d[b],F(1,200)),'BlackRock_S':nav_bounds(s[a],s[b],F(1,200))}
one={k:[float(x/100-100) for x in w] for k,w in year.items()}
prior=json.loads((p/'prev/result.json').read_text());ck(prior['common']==330 and prior['status']=='RESEARCH_ONLY_NO_ENGINE_NO_ORDERS')
costs=prior['annual_KID_estimated_EUR_per_10000']|{'Fidelity':{'management':6,'transactions':0,'total':6}}
print(json.dumps({'scope':'SAME_INDEX_HISTORICAL_ONLY_NO_DAILY_FIDELITY_NO_ENGINE','cutoff':cut,'november_8_years':nov,'calendar_7_years':cal,'one_year_2026_11_30_pct_bounds':one,'kid_annual_estimates_per_10000_EUR':costs,'checks':checks,'input_sha256':pins},indent=2))
