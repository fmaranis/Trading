"""NAV196 entry choice; no rotations, no live market, no private account."""
import bisect, calendar, collections, datetime as dt, json, pathlib, sys
from decimal import Decimal as D, localcontext
import core_monthly_relative_nav193 as prev
ROOT=pathlib.Path(__file__).parent
PLAN=json.loads((ROOT/'core_entry_selection_nav196_plan.json').read_text())
G=PLAN['benchmark']; ESG='IE00B5456744'
def addmonths(s,m):
    x=dt.date.fromisoformat(s); y,mo=divmod(x.year*12+x.month-1+m,12)
    return dt.date(y,mo+1,min(x.day,calendar.monthrange(y,mo+1)[1])).isoformat()
def dd(v):
    hi=v[0];low=D(0)
    for x in v:
        hi=max(hi,x);low=min(low,x/hi-1)
    return low*100
def median(v):
    v=sorted(v);n=len(v);return v[n//2] if n%2 else (v[n//2-1]+v[n//2])/2
def q(v):return float(v.quantize(D('0.000001')))
def summary(rows):
    if not rows:return None
    d=[x['delta'] for x in rows];a=[x['annualDelta'] for x in rows];dd=[x['ddDelta'] for x in rows]
    return dict(n=len(rows),winPct=q(D(sum(x>0 for x in d))*100/len(d)),tiePct=q(D(sum(x==0 for x in d))*100/len(d)),medianDeltaPP=q(median(d)),worstDeltaPP=q(min(d)),bestDeltaPP=q(max(d)),meanAnnualDeltaPP=q(sum(a)/len(a)),medianAnnualDeltaPP=q(median(a)),medianDDDeltaPP=q(median(dd)),worstDDDeltaPP=q(min(dd)),avgReturnPct=q(sum(x['ret'] for x in rows)/len(rows)),avgGlobalReturnPct=q(sum(x['global'] for x in rows)/len(rows)),selections=dict(collections.Counter(x['chosen'] for x in rows)))
def choose(pr,i):
    end=i-3;start=end-252
    ret={k:(v[end]/v[start]-1)*100 for k,v in pr.items()};risk={k:dd(v[start:end+1]) for k,v in pr.items()}
    picks={}
    for rule in PLAN['rules']:
        keys=list(pr) if rule['universe']=='ALL' else [G,ESG];margin=D(rule['marginPP']);eligible=[k for k in keys if k!=G and ret[k]>0]
        if rule['kind']=='STRENGTH':
            e=[k for k in eligible if ret[k]-ret[G]>margin]
            picks[rule['name']]=min(e,key=lambda k:(-ret[k],k)) if e else G
        else:
            e=[k for k in eligible if ret[k]>=ret[G] and risk[k]-risk[G]>margin]
            picks[rule['name']]=min(e,key=lambda k:(-risk[k],k)) if e else G
    return picks
def build(dates,pr):
    signals=[i for i in range(255,len(dates)) if dates[i][:7]!=dates[i-1][:7]]
    picks={i:choose(pr,i) for i in signals}
    arms=[]; detail=[]
    for months in (12,24,36):
        valid=[i for i in signals if i+8<len(dates) and addmonths(dates[i+8],months)<=dates[-1]]
        non=[];end=-1
        for i in valid:
            if i>=end:
                non.append(i);end=bisect.bisect_left(dates,addmonths(dates[i+8],months))
        for sc in PLAN['scenarios']:
            fee=D(sc['entryFeeBP'])/10000;lag=sc['lagLabels'];by=collections.defaultdict(list)
            for i in valid:
                j=i+lag;k=bisect.bisect_left(dates,addmonths(dates[j],months));days=(dt.date.fromisoformat(dates[k])-dt.date.fromisoformat(dates[j])).days
                f={x:(1-fee)*v[k]/v[j] for x,v in pr.items()}
                ann={x:(v**(D('365.2425')/days)-1)*100 for x,v in f.items()}
                draw={x:dd(v[j:k+1]) for x,v in pr.items()}
                for policy,c in {**picks[i],**{'FIXED_'+x:x for x in pr}}.items():
                    r=dict(signal=dates[i],entry=dates[j],exit=dates[k],chosen=c,ret=(f[c]-1)*100,global_=(f[G]-1)*100,delta=(f[c]-f[G])*100,annualDelta=ann[c]-ann[G],ddDelta=draw[c]-draw[G],nonoverlap=i in non)
                    r['global']=r.pop('global_');by[policy].append(r)
                    if policy.startswith('ENTRY_'):detail.append(dict(months=months,scenario=sc['name'],policy=policy,**{x:q(v) if isinstance(v,D) else v for x,v in r.items()}))
            for policy,rs in by.items():
                arms.append(dict(months=months,scenario=sc['name'],policy=policy,summary=summary(rs),nonoverlap=summary([r for r in rs if r['nonoverlap']])))
    return dict(universe=sorted(pr),commonLabels=len(dates),start=dates[0],end=dates[-1],arms=arms,detail=detail)
def main(path,out):
    with localcontext() as ctx:
        ctx.prec=42;data=prev.load(path);d8,p8=prev.common(data,list(data));d7,p7=prev.common(data,[x for x in data if x!=prev.SHORT]);same={k:[data[k][d] for d in d8] for k in p7}
        result=dict(schema='NAV196_ENTRY_CHOICE_RESULT',scope=PLAN['scope'],planSha256=prev.sha((ROOT/'core_entry_selection_nav196_plan.json').read_bytes()),sourceSha256=PLAN['sourceSha256'],cohorts=[])
        for name,d,p in [('8_COMMON',d8,p8),('7_SAME_DATES',d8,same),('7_EXTENDED',d7,p7)]:result['cohorts'].append(dict(name=name,**build(d,p)))
        pathlib.Path(out).write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
if __name__=='__main__':main(*sys.argv[1:])
