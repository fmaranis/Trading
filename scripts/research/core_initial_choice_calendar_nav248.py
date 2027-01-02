"""Documentary 2027 calendar for NAV247; not actual trading, availability or PIT proof."""
from pathlib import Path
from datetime import date,timedelta
import calendar,hashlib,json,re,subprocess,sys
ROOT=Path(__file__).resolve().parents[2]
P=ROOT/'docs/CORE_INITIAL_CHOICE_PROSPECTIVE_NAV247_PLAN.json'
OLD=ROOT/'docs/CORE_ISSUER_CALENDAR_NAV219_RESULT.json'
PINS={'vanguard_calendar.pdf':'5668d956c85653744629f8cc510d9867dfa9d0d9422d49ecfc3156c3d27a87b8','xetra2026.pdf':'1edfc7b737ae1f5fe93179bfa9af59223b3c9d11cc8deddd127b386fb87e44b6','xetra2027.pdf':'8fbec47b36f4ae421ef37a417d73f08c3772e30b8d2e08a6382ade9f3604f851'}
FUNDS={'IE00B03HD191':'Global Stock Index Fund','IE00B5456744':'ESG Developed World All Cap Equity Index Fund'}
N=0
sha=lambda x:hashlib.sha256(x).hexdigest()
def check(x,msg):
 global N
 if not x:raise ValueError(msg)
 N+=1
def pdf_text(p,page=1):return subprocess.check_output(['pdftotext','-f',str(page),'-l',str(page),'-layout',str(p),'-'],text=True)
def fund_days(txt,year):
 lines=txt.splitlines();m=next(x for x in lines if x.strip().startswith('Month '));d=next(x for x in lines if x.strip().startswith('Day '));ms=list(re.finditer(r'\b[A-Z][a-z]{2}\b',m));ds=list(re.finditer(r'\b\d{2}\b',d));check(len(ms)==len(ds),'headers');months={v:k for k,v in enumerate(calendar.month_abbr) if v};dates=[date(year+int(i==len(ds)-1),months[x.group()],int(y.group())) for i,(x,y) in enumerate(zip(ms,ds))];check(dates==sorted(set(dates)),'date order');ret={}
 for isin,name in FUNDS.items():
  row=[x for x in lines if 'Vanguard Investment Series PLC' in x and name in x];check(len(row)==1,'unique fund '+isin);marks=[x.start() for x in re.finditer(r'\bX\b',row[0])];ids=[min(range(len(ds)),key=lambda i:abs(ds[i].start()-z)) for z in marks];check(len(ids)==len(set(ids)) and all(abs(ds[i].start()-z)<=2 for i,z in zip(ids,marks)),'mark alignment');ret[isin]=set(dates[i] for i in ids if dates[i].year==year)
 return ret
def xetra_days(txt,year):
 line=' '.join(txt.split());m=re.search(r'there will be trading Mondays to Fridays in '+str(year)+r', with the exception of (.*?)\. (?:24 December|December 24)',line);check(m is not None,'official Xetra statement');words=m.group(1).replace(' and ', ', ');mnames={x:i for i,x in enumerate(calendar.month_name) if x};result=[]
 for w in words.split(', '):
  a,b=w.strip().split();mo,day=(mnames[a],int(b)) if a in mnames else (mnames[b],int(a));result.append(date(year,mo,day))
 check(len(set(result))==len(result),'distinct exchange closures');return set(result)
def run(folder):
 check(sha(P.read_bytes())=='745091fe666b355f5e58614dcfbc956e0125121fabdf1e90331642b7d152934b','frozen plan');plan=json.loads(P.read_bytes());check(set(plan['eligibleIdentities'])=={'FUND_VANGUARD_GLOBAL','FUND_VANGUARD_ESG_DEVELOPED','VWCE','EUNL'},'scope');old=json.loads(OLD.read_bytes());check(old['sourceSHA256']==PINS['vanguard_calendar.pdf'],'prior independently extracted PDF');
 for n,h in PINS.items():check(sha((folder/n).read_bytes())==h,'source hash '+n)
 f={y:fund_days(pdf_text(folder/'vanguard_calendar.pdf',y-2024),y) for y in (2026,2027)};x={y:xetra_days(pdf_text(folder/f'xetra{y}.pdf'),y) for y in (2026,2027)}
 for isin in FUNDS:check(sorted(z.isoformat() for z in f[2027][isin])==old['classes'][isin]['closed'],'NAV219 bbox witness '+isin)
 check(x[2027]=={date(2027,1,1),date(2027,3,26),date(2027,3,29),date(2027,12,24),date(2027,12,31)},'official 2027 closures second reading');check(x[2026]=={date(2026,1,1),date(2026,4,3),date(2026,4,6),date(2026,5,1),date(2026,12,24),date(2026,12,25),date(2026,12,31)},'official 2026 closures second reading');
 # LSE business holidays defined in NAV219 are already included in the union for 2027.
 check(set(map(date.fromisoformat,old['businessClosed']))<=set.union(*f[2027].values()),'LSE closure coverage')
 labels=[];independent=[]
 for y in (2026,2027):
  closed=set.union(x[y],*f[y].values());start=date(y,12,1) if y==2026 else date(y,1,1);last=date(y,12,31)
  for i in range((last-start).days+1):
   z=start+timedelta(days=i);a=z.weekday()<5 and z not in closed;b=all([z.isoweekday()<=5,z not in x[y],*(z not in f[y][isin] for isin in FUNDS)]);check(a==b,'independent calendar intersection');
   if a:labels.append(z)
  for month in range(start.month,13):
   for week in calendar.Calendar().monthdatescalendar(y,month):
    independent.extend(z for z in week[:5] if z.month==month and z not in closed)
 check(labels==independent,'independent month/week enumeration')
 months=[]
 for month in range(1,13):
  d=next(z for z in labels if z.year==2027 and z.month==month);i=labels.index(d);prior=labels[i-1];start=labels[i+3];last60=labels[i+3+60] if i+3+60<len(labels) else None
  check(prior<d<start and all(z.month!=month or z.year!=2027 or z>=d for z in labels),'first monthly common date');months.append({'month':month,'firstPlannedCommonLabel':d.isoformat(),'priorPlannedCommonLabel':prior.isoformat(),'thirdFollowingPlannedLabel':start.isoformat(),'60FollowingPlannedLabelIfIn2027':str(last60) if last60 else None,'calendarArchivedBeforeMonthProven':False,'actualAdmission':False})
 check(months[0]['priorPlannedCommonLabel']=='2026-12-30','31 Dec settlement is not normal exchange session')
 return {'scope':'DOCUMENTARY_CALENDAR_ONLY','planSHA256':sha(P.read_bytes()),'sourceSHA256':PINS,'calendarSourceIdentities':{'IE00B03HD191':FUNDS['IE00B03HD191'],'IE00B5456744':FUNDS['IE00B5456744'],'IE00BK5BQT80':'VWCE/XETRA/EUR','IE00B4L5Y983':'EUNL/XETRA/EUR'},'closed2027':{**{k:sorted(str(z) for z in v) for k,v in f[2027].items()},'XETRA':sorted(str(z) for z in x[2027])},'monthlyPlanned':months,'plannedCommonLabels2027':sum(z.year==2027 for z in labels),'plannedLabels':list(map(str,labels)),'independentChecks':N,'januaryPreMonthArchiveFound':False,'rawLibraryArchiveStillNeedsServerReceipt':True,'realCohorts':0,'receiptOriginVerified':False,'brokerAvailabilityVerified':False,'productionAdmitted':False}
if __name__=='__main__':print(json.dumps(run(Path(sys.argv[1])),indent=2,sort_keys=True))
