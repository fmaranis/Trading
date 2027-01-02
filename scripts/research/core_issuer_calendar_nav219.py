"""Issuer calendar only, no broker/order or return data."""
from pathlib import Path
from datetime import date,datetime,timedelta,time,timezone
from zoneinfo import ZoneInfo
import xml.etree.ElementTree as ET
import hashlib,re,json,subprocess,sys,calendar
checks=0
def ck(b,m):
 global checks
 assert b,m;checks+=1
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
PDF_SHA='5668d956c85653744629f8cc510d9867dfa9d0d9422d49ecfc3156c3d27a87b8'
PRIORSHA='ac36b7f25548227fd42257105cbde7c091819358b6e8393350edf91e13fab007'
PROSHA='748f286dc97a774294fd23b0d14983270fdab36803e9cae3288960ff27d31145'
MONTH={m:i for i,m in enumerate(calendar.month_abbr) if m};ZONE=ZoneInfo('Europe/Madrid');IRE=ZoneInfo('Europe/Dublin')
BUS_CLOSED={date(2027,1,1),date(2027,3,26),date(2027,12,27)}
DATES=['2027-01-04','2027-01-08','2027-01-11','2027-02-05','2027-02-08','2027-03-25','2027-03-26','2027-03-29','2027-03-30','2027-05-03','2027-06-18','2027-07-02','2027-07-05','2027-08-27','2027-08-30','2027-10-29','2027-11-25','2027-12-23','2027-12-24','2027-12-27','2027-12-28','2027-12-31']
def source(pdf,prior):
 ck(sha(pdf)==PDF_SHA and sha(prior)==PRIORSHA,'exact input');p=json.loads(prior.read_bytes());txt=subprocess.check_output(['pdftotext','-f','3','-l','3','-layout',str(pdf),'-'],text=True);ck('17 December 2026' in txt and 'Global fund holiday calendars 2027' in txt,'edition');ls=txt.splitlines();m=next(x for x in ls if x.strip().startswith('Month '));d=next(x for x in ls if x.strip().startswith('Day '));ms=list(re.finditer(r'\b[A-Z][a-z]{2}\b',m));ds=list(re.finditer(r'\b\d{2}\b',d));ck(len(ms)==len(ds)==50,'headers');dates=[date(2028 if i==49 else 2027,MONTH[x.group()],int(y.group())) for i,(x,y) in enumerate(zip(ms,ds))];ck(dates==sorted(set(dates)),'unique dates');
 xdoc=ET.fromstring(subprocess.check_output(['pdftotext','-f','3','-l','3','-bbox-layout',str(pdf),'-']));ws=[(w.text,(float(w.attrib['xMin'])+float(w.attrib['xMax']))/2,float(w.attrib['yMin'])) for w in xdoc.iter() if w.tag.endswith('word')];days=sorted([(x,int(t)) for t,x,y in ws if abs(y-124.1)<.05 and t and re.fullmatch(r'\d{2}',t)],key=lambda z:z[0]);ck(len(days)==50 and [n for _,n in days]==[x.day for x in dates],'bbox headers');
 # PDF rows are fixed height; verify row heading using layout and bounding-box text tokens.
 result={}
 for r in p['classes']:
  name=r['fund'].removeprefix('Vanguard ');line=next(x for x in ls if 'Vanguard Investment Series PLC' in x and name in x);first=line.find(name);ck(first>=0,'exact named fund');marks=[x.start() for x in re.finditer(r'\bX\b',line)];a=[min(range(50),key=lambda i:abs(ds[i].start()-z)) for z in marks];ck(len(a)==len(set(a)) and max(abs(ds[i].start()-z) for i,z in zip(a,marks))<=2,'layout align');
  # select matching y line by words within left zone; account for ** footnote.
  yy=sorted({y for t,x,y in ws if 130<=x<235 and 133<=y<185});found=[]
  for y in yy:
   words=sorted([(x,t) for t,x,z in ws if abs(y-z)<.05 and 128<x<246 and t!='X']);s=' '.join(t for _,t in words); 
   if s.rstrip('*').strip()==name:found.append(y)
  ck(len(found)==1,('bbox row',name,found));marks2=sorted(x for t,x,y in ws if t=='X' and abs(y-found[0])<.8);b=[min(range(50),key=lambda i:abs(days[i][0]-z)) for z in marks2];ck(a==b,('independent bbox alignment',name,a,b));ck(len(a)==len(b),'mark count');result[r['isin']]={'name':name,'cutoffHourMadrid':r['issuerCETCutoffHour'],'lagBusinessDays':r['businessDaysBeforeDealing'],'closed':[dates[i].isoformat() for i in a if dates[i].year==2027],'markCountIncluding2028Jan1':len(a)}
 return result

def business(d):return d.weekday()<5 and d not in BUS_CLOSED

def previous(d):
 d-=timedelta(days=1)
 while not business(d):d-=timedelta(days=1)
 return d

def earliest(ts,r,strict=False):
 d=ts.date();closed=set(map(date.fromisoformat,r['closed']));t0=ts.astimezone(timezone.utc)
 while d.year==2027:
  if business(d) and d not in closed:
   cut=previous(d) if r['lagBusinessDays'] else d
   if cut.year!=2027:d+=timedelta(days=1);continue
   local=datetime.combine(cut,time(r['cutoffHourMadrid']),ZONE);irish=datetime.combine(cut,time(r['cutoffHourMadrid']-1),IRE);ck(local.astimezone(timezone.utc)==irish.astimezone(timezone.utc),'zone equivalence')
   # Strict model excludes candidate if preceding Business Day is itself fund holiday.
   if t0<local.astimezone(timezone.utc) and (not strict or cut not in closed):return {'dealing':d.isoformat(),'cutoffMadrid':local.isoformat(),'priorFundClosed':cut in closed}
  d+=timedelta(days=1)
 return None

def main(pdf,prior,pro):
 ck(sha(pro)==PROSHA,'prospectus exact');txt=subprocess.check_output(['pdftotext','-f','11','-l','12','-layout',str(pro),'-'],text=True);ck('London Stock Exchange is closed to observe the holidays of' in txt and "Christmas Day, New Year's Day or Good Friday" in txt,'defined business day');r=source(pdf,prior);samples=[];count=0
 for ds in DATES:
  for hr,minute in [(9,0),(11,59),(12,0),(14,59),(15,0),(16,59),(17,0),(20,0)]:
   ts=datetime.combine(date.fromisoformat(ds),time(hr,minute),ZONE);nom={};strict={}
   for isin,f in r.items():
    n=earliest(ts,f);s=earliest(ts,f,True);nom[isin]=n;strict[isin]=s;ck(n is not None or s is None,'strict cannot create label');ck(s is None or s['dealing']>=n['dealing'],'strict not optimistic');
    if n:ck(date.fromisoformat(n['dealing'])>=ts.date() and n['dealing'] not in f['closed'],'valid valuation');ck(datetime.fromisoformat(n['cutoffMadrid'])>ts,'strict before cutoff')
    count+=n!=s
   samples.append({'timestampMadrid':ts.isoformat(),'earliestIssuerOnly':nom,'excludeUncertainPriorFundHoliday':strict})
 print(json.dumps({'scope':'ISSUER_ONLY_CALENDAR_NOT_BROKER_OR_TRANSFER','sourceSHA256':PDF_SHA,'priorSHA256':PRIORSHA,'prospectusSHA256':PROSHA,'checks':checks,'businessClosed':sorted(map(str,BUS_CLOSED)),'classes':r,'samples':samples,'differentOrUnavailableConservativeLabels':count,'unknownAccountCutoff':True,'unknownCashAvailability':True,'unknownOrderAcceptance':True},indent=2,sort_keys=True))
if __name__=='__main__':main(*map(Path,sys.argv[1:]))
