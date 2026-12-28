import pathlib,openpyxl,datetime as dt,hashlib,decimal,re,json,csv,zipfile,xml.etree.ElementTree as ET
D=decimal.Decimal;root=pathlib.Path(__file__).parent
info={'IE0032126645':('U.S. 500 Stock Index Fund EUR Acc',3121),'IE0007286036':('Japan Stock Index Fund EUR Acc',3133),'IE0007987708':('European Stock Index Fund EUR Acc',3121),'IE0031786696':('Emerging Markets Stock Index Fund EUR Acc',3133),'IE00BKV0W243':('ESG Emerging Markets All Cap Equity Index Fund EUR Acc',1689),'IE0008248803':('Eurozone Stock Index Fund EUR Acc',3121),'IE00B03HD191':('Global Stock Index Fund EUR Acc',3121),'IE00B5456744':('ESG Developed World All Cap Equity Index Fund EUR Acc',3133)}
months={'jan':1,'feb':2,'mär':3,'märz':3,'mar':3,'apr':4,'mai':5,'may':5,'juni':6,'jun':6,'juli':7,'jul':7,'aug':8,'sept':9,'sep':9,'okt':10,'oct':10,'nov':11,'dez':12,'dec':12}
def parse(s,p):
 m=re.fullmatch(r'(\d{1,2})\.?\s+([A-Za-zÄä]+)\.?\s+(\d{4})',s.strip());assert m,(s,p);date=dt.date(int(m[3]),months[m[2].lower()],int(m[1])).isoformat();v=p.replace('€','').replace('\xa0','').strip();v=v.replace('.','').replace(',','.') if ',' in v else v;assert re.fullmatch(r'\d+\.\d{4}',v);val=D(v);assert val>0;return date,str(val)
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
def xmlrows(p):
 with zipfile.ZipFile(p) as z:
  shared=[]
  if 'xl/sharedStrings.xml' in z.namelist():
   t=ET.fromstring(z.read('xl/sharedStrings.xml'));shared=[''.join(v.text or '' for v in x.findall('.//s:t',ns)) for x in t.findall('s:si',ns)]
  t=ET.fromstring(z.read('xl/worksheets/sheet1.xml'));out={}
  for r in t.findall('.//s:row',ns):
   n=int(r.attrib['r']);row={}
   for c in r.findall('s:c',ns):
    col=re.match('[A-Z]+',c.attrib['r'])[0];v=c.find('s:v',ns);typ=c.attrib.get('t');value=(shared[int(v.text)] if typ=='s' and v is not None else ''.join(x.text or '' for x in c.findall('.//s:t',ns)) if typ=='inlineStr' else v.text if v is not None else None);row[col]=value
   out[n]=row
  return out
series={};manifest=[];count=0
for p in sorted(root.glob('Vanguard-*.xlsx')):
 isin=p.stem.split('-')[-1];name,n=info[isin];w=openpyxl.load_workbook(p,read_only=True,data_only=True);s=w.active;rows=list(s.values);assert rows[3][0]=='Vanguard '+name and rows[8][1]=='NAV (EUR)' and len(rows)==n+9;raw=xmlrows(p);pairs=[]
 for i,(date,val,*rest) in enumerate(rows[9:],10):
  x=parse(date,val);y=parse(raw[i]['A'],raw[i]['B']);assert x==y;pairs.append(x);count+=1
 assert len(set(d for d,_ in pairs))==n and all(a[0]>b[0] for a,b in zip(pairs,pairs[1:]));assert pairs[0][0]=='2026-12-24';series[isin]=dict(pairs);manifest.append({'isin':isin,'name':name,'file':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'count':n,'first':pairs[-1][0],'last':pairs[0][0]})
assert set(series)==set(info); common=sorted(set.intersection(*(set(x) for x in series.values())));assert len(common)>1000
# Exact decimal source retained, no interpolation or extrapolation; no policy/action.
with (root/'core_nav82_common.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['date',*sorted(series)])
 for d in common:w.writerow([d,*[series[i][d] for i in sorted(series)]])
result={'scope':'DESCRIPTIVE_SOURCE_COVERAGE_ONLY','provider':'Vanguard retail fund directory','raw_source_rows':count,'classes':8,'common_dates':len(common),'common_intervals':len(common)-1,'common_start':common[0],'common_end':common[-1],'data_publication_time':'UNVERIFIED','broker_historical_eligibility':'UNVERIFIED','manifest':manifest,'common_csv_sha256':hashlib.sha256((root/'core_nav82_common.csv').read_bytes()).hexdigest()};print(json.dumps(result,indent=2));(root/'manifest.json').write_text(json.dumps(result,indent=2)+'\n')
