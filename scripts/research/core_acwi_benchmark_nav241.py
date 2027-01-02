"""NAV241 descriptive all-country benchmark; no decisions or trades."""
import pathlib,json,hashlib,html,re,datetime,csv,xml.etree.ElementTree as ET,sys
from fractions import Fraction as F
from decimal import Decimal as D,localcontext
import core_monthly_relative_nav193 as prev
ROOT=pathlib.Path(__file__).resolve().parents[2]
PLAN=ROOT/'docs/CORE_ACWI_BENCHMARK_NAV241_PLAN.json'
def sha(b):return hashlib.sha256(b).hexdigest()
checks=0
def check(x,msg):
 global checks
 if not x:raise AssertionError(msg)
 checks+=1
def parse_json(s):return json.loads(s,parse_float=D)
def day(n):return datetime.datetime.strptime(str(n),'%Y%m%d').date().isoformat()
def load_obj(text,key):
 matches=list(re.finditer(r'"'+key+r'":\{',text));check(len(matches)==1,key+' unique object')
 m=matches[0];o,end=json.JSONDecoder(parse_float=D).raw_decode(text[m.end()-1:]);raw=text[m.end()-1:m.end()-1+end]
 check(o['fullName']=='performance.'+key,key+' identity')
 dates=o['asOfDate'];values=o['value'];check(len(dates)==len(values) and dates==sorted(set(dates)),key+' dates')
 # Independent extract of literal numeric arrays, not JSON object path.
 rd=re.search(r'"asOfDate":\[([^\]]+)\]',raw);rv=re.search(r'"value":\[([^\]]+)\]',raw)
 independent_dates=[int(x) for x in rd[1].split(',')]
 independent_values=[F(x.strip('"')) for x in rv[1].split(',')]
 check(dates==independent_dates and list(map(F,values))==independent_values,key+' array parity')
 out={day(d):F(v) for d,v in zip(dates,values)}
 check(all(v>0 for v in out.values()),key+' positive')
 return out
def main(base,out):
 p=pathlib.Path(base);plan=json.loads(PLAN.read_bytes());src=p/'sources'
 files={'nav82':p/'Custodia_8_indexados_NAV82_historico.json','nav240_result':p/'prev/result.json','nav239_result':p/'prev239/result-private.json','ishares_html':src/'ishares.html','ecb_xml':src/'ecb_hist.xml','ecb_csv':src/'ecb_usdeur.csv','cnmv_index':src/'cnmv2026.html'}
 for k,f in files.items():check(sha(f.read_bytes())==plan['inputs'][k],k+' hash')
 text=html.unescape(files['ishares_html'].read_text())
 check('IE00B6R52259' in text and 'MSCI All Country World Index (Net)' in text and 'NDUEACWF' in text and 'Total Return (%) USD' in text,'issuer identity benchmark USD')
 nav=load_obj(text,'navData');index=load_obj(text,'benchmarkData');perf=load_obj(text,'performanceData')
 # Issuer's 2025 calendar values from its official factsheet, cross-check
 # exact NAV performance (accumulating, no distributions) and benchmark.
 ret_nav=nav['2025-12-31']/nav['2024-12-31']-1;ret_idx=index['2025-12-31']/index['2024-12-31']-1
 check(abs(ret_nav-F('0.2241'))<F('0.00005'),'2025 NAV published')
 check(abs(ret_idx-F('0.2234'))<F('0.00005'),'2025 benchmark published')
 check(abs(ret_nav-(perf['2025-12-31']/perf['2024-12-31']-1))<F('0.00000001'),'issuer performance parity')
 # Independently supplied daily ECB CSV and public XML reference exchange rates.
 csv_rows=list(csv.DictReader(files['ecb_csv'].open()))
 check(all(x['KEY']=='EXR.D.USD.EUR.SP00.A' and x['CURRENCY']=='USD' and x['CURRENCY_DENOM']=='EUR' and x['OBS_STATUS']=='A' for x in csv_rows),'ECB series')
 fx={x['TIME_PERIOD']:F(x['OBS_VALUE']) for x in csv_rows}
 check(len(fx)==len(csv_rows),'ECB unique')
 ns='{http://www.ecb.int/vocabulary/2002-08-01/eurofxref}'
 root=ET.parse(files['ecb_xml']).getroot()
 fx2={}
 for x in root.iter(ns+'Cube'):
  d=x.get('time')
  if d and '2014-01-01'<=d<=plan['cutoff']:
   v=[F(y.attrib['rate']) for y in x if y.get('currency')=='USD'];check(len(v)==1 and d not in fx2,'FX XML day');fx2[d]=v[0]
 check(fx==fx2,'ECB exact CSV/XML parity')
 data=prev.load(files['nav82']);g={d:F(v) for d,v in data['IE00B03HD191'].items()};em={d:F(v) for d,v in data['IE0031786696'].items()}
 old=parse_json(files['nav240_result'].read_text());m=dict(zip(old['dates'],map(F,old['curves']['myinvestor']['curveEUR'])))
 motor_archive=parse_json(files['nav239_result'].read_text());motor=dict(zip(motor_archive['dates'],map(F,motor_archive['motor']['curveEUR'])))
 check(old['commonDateCount']==len(m)==429 and motor_archive['schema']=='NAV239_MATCHED_ARCHIVE' and len(motor)==512 and motor_archive['initialEUR']==10000,'archives')
 def q(x):return float((D(x.numerator)/D(x.denominator)).quantize(D('0.000001')))
 results=[]
 with localcontext() as c:
  c.prec=50
  for w in plan['windows']:
   names=['global','blend90_10','acwi_net_index','acwi_etf']
   sets=[set(g),set(em),set(nav),set(index),set(fx)]
   if w['name']=='myinvestor_policy':sets.append(set(m));names.append('myinvestor')
   if w['name']=='replay2021_22':sets.append(set(motor));names.append('motor_archive')
   ds=sorted(d for d in set.intersection(*sets) if w['start']<=d<=w['end'])
   check(len(ds)>100,w['name']+' count')
   a=ds[0];b=ds[-1]
   curves={'global':[10000*g[d]/g[a] for d in ds],
       'blend90_10':[9000*g[d]/g[a]+1000*em[d]/em[a] for d in ds],
       'acwi_net_index':[10000*index[d]*fx[a]/(index[a]*fx[d]) for d in ds],
       'acwi_etf':[10000*nav[d]*fx[a]/(nav[a]*fx[d]) for d in ds]}
   if 'myinvestor' in names:curves['myinvestor']=[10000*m[d]/m[a] for d in ds]
   if 'motor_archive' in names:
    check(a==motor_archive['start'] and b==motor_archive['end'],'motor exact original endpoints')
    curves['motor_archive']=[motor[d] for d in ds]
   metrics={}
   for k,x in curves.items():
    peak=x[0];dd=F(0);peak_day=trough_day=ds[0];pday=ds[0]
    for d,v in zip(ds,x):
     if v>peak:peak=v;pday=d
     if v/peak-1<dd:dd=v/peak-1;peak_day=pday;trough_day=d
    # Independent decimal running max and independent drawdown via suffix minima.
    dx=[D(v.numerator)/D(v.denominator) for v in x];dp=dx[0];dd2=D(0)
    for v in dx:dp=max(dp,v);dd2=min(dd2,v/dp-1)
    trough=x[-1];dd3=F(0)
    for v in reversed(x):trough=min(trough,v);dd3=min(dd3,trough/v-1)
    check(abs(dd2-D(dd.numerator)/D(dd.denominator))<D('1e-45') and dd3==dd,k+' DD parity')
    # independently verify currency conversion identity on every mark.
    if k.startswith('acwi'):
     raw=nav if k=='acwi_etf' else index
     for d,v in zip(ds,x):
      independent= D(10000)*(D(raw[d].numerator)/D(raw[d].denominator)/(D(fx[d].numerator)/D(fx[d].denominator)))/(D(raw[a].numerator)/D(raw[a].denominator)/(D(fx[a].numerator)/D(fx[a].denominator)))
      check(abs(independent-D(v.numerator)/D(v.denominator))<D('1e-42'),k+' FX parity')
    metrics[k]={'endEUR':q(x[-1]),'returnPct':q((x[-1]/10000-1)*100),'drawdownPct':q(-dd*100),'peakDate':peak_day,'troughDate':trough_day,'deltaVsGlobalEUR':q(x[-1]-curves['global'][-1]),'curveEUR':[q(v) for v in x]}
   results.append({'window':w['name'],'start':a,'end':b,'commonDates':len(ds),'dates':ds,'metrics':metrics})
   print(w['name'],a,b,len(ds),{k:(v['endEUR'],v['drawdownPct']) for k,v in metrics.items()})
 result={'schema':'NAV241_ACWI_BENCHMARK','planSha256':sha(PLAN.read_bytes()),'inputs':plan['inputs'],'windows':results,'checks':checks,'ecbDualDates':len(fx),'issuer2025ReturnUSD':{'etf':q(ret_nav*100),'index':q(ret_idx*100)},'issuerNavCount':len(nav),'issuerIndexCount':len(index),'motorRerun':False,'productionAdmitted':False}
 pathlib.Path(out).write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
if __name__=='__main__':main(*sys.argv[1:])
