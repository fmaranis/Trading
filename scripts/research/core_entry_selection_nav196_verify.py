"""Independent exact rational check of each reported entry cohort and all aggregate paired statistics."""
import bisect, calendar, collections, datetime as dt, json, pathlib, sys
from fractions import Fraction as F
import core_monthly_relative_nav193 as prev
P=pathlib.Path(__file__).parent
plan=json.loads((P/'core_entry_selection_nav196_plan.json').read_text()); G=plan['benchmark'];E='IE00B5456744'
def add(s,m):
    d=dt.date.fromisoformat(s);mo=(d.month-1+m)%12+1;y=d.year+(d.month-1+m)//12
    return dt.date(y,mo,min(d.day,calendar.monthrange(y,mo)[1])).isoformat()
def dd(v):
    peak=v[0];res=F(0)
    for a in v:
        if a>peak:peak=a
        res=min(res,a/peak-1)
    return res*100
n=0
def eq(a,b):
    global n
    assert a==b,(a,b);n+=1
def near(a,b):
    global n
    assert abs(float(a)-float(b))<0.0000011,(a,b);n+=1
def median(v):
    a=sorted(v);return (a[(len(a)-1)//2]+a[len(a)//2])/2
def main(data_path,result_path):
    data=prev.load(data_path);r=json.loads(pathlib.Path(result_path).read_text());eq(r['sourceSha256'],plan['sourceSha256']);eq(r['planSha256'],prev.sha((P/'core_entry_selection_nav196_plan.json').read_bytes()))
    d8,_=prev.common(data,list(data))
    for c in r['cohorts']:
        keys=c['universe'];dates=sorted(set.intersection(*(set(data[k]) for k in keys))) if c['name']!='7_SAME_DATES' else d8;pr={k:[F(data[k][d]) for d in dates] for k in keys};idx={v:i for i,v in enumerate(dates)};eq(c['commonLabels'],len(dates))
        sigs=[i for i in range(255,len(dates)) if dates[i][:7]!=dates[i-1][:7]]
        chosen={}
        for i in sigs:
            o=i-3;a=o-252
            returns={k:100*(v[o]-v[a])/v[a] for k,v in pr.items()};risk={k:dd(v[a:o+1]) for k,v in pr.items()}
            for rule in plan['rules']:
                pool=keys if rule['universe']=='ALL' else [G,E];margin=F(rule['marginPP']);select=G
                for k in sorted(pool):
                    if k==G or returns[k]<=0:continue
                    if rule['kind']=='STRENGTH':
                        if returns[k]>returns[G]+margin and (select==G or returns[k]>returns[select]):select=k
                    elif returns[k]>=returns[G] and risk[k]>risk[G]+margin and (select==G or risk[k]>risk[select]):select=k
                chosen[(i,rule['name'])]=select
        by=collections.defaultdict(list); seen=set();cache={};vs={};nonoverlap={}
        for m in (12,24,36):
            valid=[i for i in sigs if i+8<len(dates) and add(dates[i+8],m)<=dates[-1]]
            vs[m]=valid;nexti=-1;non=set()
            for i in valid:
                if i>=nexti:non.add(i);nexti=bisect.bisect_left(dates,add(dates[i+8],m))
            nonoverlap[m]=non
        scs={s['name']:s for s in plan['scenarios']}
        for row in c['detail']:
            m=row['months'];sc=scs[row['scenario']];i=idx[row['signal']];j=i+sc['lagLabels'];k=bisect.bisect_left(dates,add(dates[j],m));sel=row['chosen'];rule=row['policy'];key=(m,sc['name'],rule,i);eq(key not in seen,True);seen.add(key)
            eq(i in vs[m],True);eq(sel,chosen[i,rule]);eq(row['entry'],dates[j]);eq(row['exit'],dates[k]);eq(row['nonoverlap'],i in nonoverlap[m]);eq(i-3<j,True)
            f=F(10000-sc['entryFeeBP'],10000)
            ret=f*pr[sel][k]/pr[sel][j];global_=f*pr[G][k]/pr[G][j];delta=100*(ret-global_)
            for t in (sel,G):
                if (t,j,k) not in cache:cache[t,j,k]=dd(pr[t][j:k+1])
            dd_delta=cache[sel,j,k]-cache[G,j,k];days=(dt.date.fromisoformat(dates[k])-dt.date.fromisoformat(dates[j])).days
            ann_delta=100*(float(ret)**(365.2425/days)-float(global_)**(365.2425/days))
            near(row['ret'],100*(ret-1));near(row['global'],100*(global_-1));near(row['delta'],delta);near(row['ddDelta'],dd_delta);near(row['annualDelta'],ann_delta)
            by[m,sc['name'],rule].append((delta,dd_delta,ann_delta,sel,row['nonoverlap'],ret,global_))
        for a in c['arms']:
            m=a['months'];sc=a['scenario'];pol=a['policy']
            if pol.startswith('FIXED_'):
                # Independently validate the prominent static USA 500 comparator and benchmark.
                sel=pol.removeprefix('FIXED_')
                if sel not in ('IE0032126645',G):continue
                scenario=scs[sc];rows=[]
                for i in vs[m]:
                    j=i+scenario['lagLabels'];k=bisect.bisect_left(dates,add(dates[j],m));f=F(10000-scenario['entryFeeBP'],10000)
                    ret=f*pr[sel][k]/pr[sel][j];global_=f*pr[G][k]/pr[G][j]
                    for t in (sel,G):
                        if (t,j,k) not in cache:cache[t,j,k]=dd(pr[t][j:k+1])
                    days=(dt.date.fromisoformat(dates[k])-dt.date.fromisoformat(dates[j])).days
                    rows.append((100*(ret-global_),cache[sel,j,k]-cache[G,j,k],100*(float(ret)**(365.2425/days)-float(global_)**(365.2425/days)),sel,i in nonoverlap[m],ret,global_))
            else:rows=by[m,sc,pol]
            eq(len(rows),len(vs[m]));eq(a['summary']['n'],len(rows))
            for sub,rs in [(a['summary'],rows),(a['nonoverlap'],[x for x in rows if x[4]])]:
                eq(sub['n'],len(rs));D=[x[0] for x in rs];R=[x[1] for x in rs];A=[x[2] for x in rs];eq(sub['selections'],dict(collections.Counter(x[3] for x in rs)));near(sub['winPct'],100*F(sum(x>0 for x in D),len(D)));near(sub['tiePct'],100*F(sum(x==0 for x in D),len(D)));near(sub['medianDeltaPP'],median(D));near(sub['worstDeltaPP'],min(D));near(sub['bestDeltaPP'],max(D));near(sub['medianDDDeltaPP'],median(R));near(sub['worstDDDeltaPP'],min(R));near(sub['meanAnnualDeltaPP'],sum(A)/len(A));near(sub['medianAnnualDeltaPP'],median(A));near(sub['avgReturnPct'],100*(sum(x[5] for x in rs)/len(rs)-1));near(sub['avgGlobalReturnPct'],100*(sum(x[6] for x in rs)/len(rs)-1))
        eq(len(seen),sum(len(v)*len(scs)*len(plan['rules']) for v in vs.values()))
    print(n,'independent exact rational/annualization controls PASS')
if __name__=='__main__':main(*sys.argv[1:])
