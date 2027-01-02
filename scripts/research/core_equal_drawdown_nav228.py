"""NAV228: retrospective fixed initial cash, exact pair inequalities vs dynamic DD."""
import datetime as dt, hashlib, json, pathlib, sys
import numpy as np
from decimal import Decimal as D, localcontext
ROOT=pathlib.Path(__file__).resolve().parents[2]
def verify(p,sha):
    b=p.read_bytes()
    if hashlib.sha256(b).hexdigest()!=sha: raise ValueError(f'wrong input {p.name}')
    return json.loads(b)
def draw(v):
    return float(np.min(v/np.maximum.accumulate(v)-1))
def min_weight(g,c,q):
    # For every t>s, (1-w)*g[t]+w*c[t] >= q*((1-w)*g[s]+w*c[s]).
    # q<=1 and cash monotonically nondecreasing; C>=0; each failed equity pair sets a lower bound.
    w=0.; witness=None; count=0
    for t in range(1,len(g)):
        A=g[t]-q*g[:t]; B=c[t]-q*c[:t]
        if np.min(B)<-1e-9: raise ValueError('cash nonmonotone')
        bad=A<0; count+=t
        if bad.any():
            r=np.zeros(t);r[bad]=-A[bad]/(B[bad]-A[bad]);s=int(np.argmax(r))
            if r[s]>w:w=float(r[s]);witness=(s,t)
    return w,witness,count
def run(source):
    raw=verify(source,'7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5')
    plan=verify(ROOT/'docs/CORE_STATIC_CASH_FRONTIER_NAV211_PLAN.json','df0c124162ea35575b7ae3ab80255c165731ab55a0169a6f201d03921bc8e502')
    archived=verify(ROOT/'docs/CORE_STATIC_CASH_FRONTIER_NAV211_RESULT.json','d7496d6806ee7179ac2a349612eaad2e4ad2763879d1b6401f48d022369fa74c')
    prior={203:verify(ROOT/'docs/CORE_VOLATILITY_TARGET_NAV203_RESULT.json','d7a82a07c573f5e4433ce265f521363185e3c51c68dc8fff08da69d1a399bc9c'),204:verify(ROOT/'docs/CORE_REGIONAL_BREADTH_NAV204_RESULT.json','9e378c8d8d557d25a5777f8270250fb7a86250119462ca03a237b06d43a705eb')}
    maps={}
    assert raw['format']=='CUSTODIA_CORE_NAV_PACKAGE_V1'
    for f in raw['files']:
        assert hashlib.sha256(f['csv'].encode()).hexdigest()==f['sha256']
        key=f['name'].removesuffix('.csv')
        assert key not in maps
        lines=f['csv'].strip().splitlines(); assert lines[0]=='date,nav_eur'
        rows=[l.split(',') for l in lines[1:]]
        assert all(D(x[1])>0 for x in rows) and all(a[0]<b[0] for a,b in zip(rows,rows[1:]))
        maps[key]=dict(rows)
    assert len(maps)==8
    results=[]; checks=0; pairChecks=0
    for co in plan['cohorts']:
        d=sorted(set.intersection(*(set(v) for k,v in maps.items() if k!=co['exclude'])))
        d=[x for x in d if co['start']<=x<=plan['end']]
        assert len(d)==co['count'] and d[0]==co['start'] and d[-1]==plan['end']
        g=np.array([float(maps[plan['benchmark']][x]) for x in d]);g=10000*g/g[0]
        days=np.array([(dt.date.fromisoformat(x)-dt.date.fromisoformat(d[0])).days for x in d])
        for apr in plan['cashAPR']:
            c=10000*(1+apr/100)**(days/365)
            for x in [r for r in archived['rows'] if r['cohort']==co['name'] and r['cashAPR']==apr]:
                w=x['cashInitialPct']/100; v=(1-w)*g+w*c
                assert abs(v[-1]-x['endEUR'])<2e-6 and abs(100*draw(v)-x['drawdownPct'])<2e-6;checks+=2
            for study,p in prior.items():
                cohort=next(x for x in p['cohorts'] if x['start']==d[0])
                assert cohort['marksCount']==len(d) and abs(cohort['benchmark']['endEUR']-g[-1])<2e-6
                row=next(x for x in cohort['rows'] if x['method']=='dynamic' and x['executionLagLabels']==3 and x['feeBpPerLeg']==25 and x['cashYieldPct']==apr)
                # Reported DD rounded to 6 decimals: show both bounds, not false exactness.
                target=row['markDrawdownPct']; w,witness,n=min_weight(g,c,1+target/100)
                pairChecks+=n
                lo,hi=0.,1.
                for _ in range(60):
                    mid=(lo+hi)/2
                    if 100*draw((1-mid)*g+mid*c)>=target:hi=mid
                    else:lo=mid
                assert abs(w-hi)<1e-10;checks+=1
                wlo,_,_=min_weight(g,c,1+(target-0.0000005)/100)
                whi,_,_=min_weight(g,c,1+(target+0.0000005)/100)
                assert wlo<=w<=whi;checks+=1
                v=(1-w)*g+w*c
                assert abs(100*draw(v)-target)<1e-6 or (w==0 and 100*draw(v)>=target);checks+=1
                if witness:
                    s,t=witness
                    with localcontext() as ctx:
                        ctx.prec=45
                        gd=[D(maps[plan['benchmark']][d[j]])/D(maps[plan['benchmark']][d[0]])*10000 for j in (s,t)]
                        cd=[D(10000)*(1+D(str(apr))/100)**(D(int(days[j]))/365) for j in (s,t)]
                        q=1+D(str(target))/100; A=gd[1]-q*gd[0];B=cd[1]-q*cd[0]
                        assert abs(float(-A/(B-A))-w)<1e-10;checks+=1
                maxw=(g[-1]-row['endEUR'])/(g[-1]-c[-1])
                assert g[-1]>c[-1] and 0<=maxw<=1;checks+=1
                dominates=w<=maxw and v[-1]>=row['endEUR']-1e-5
                assert dominates==(v[-1]>=row['endEUR']-1e-5);checks+=1
                results.append(dict(cohort=co['name'],study=study,cashAPR=apr,dynamicEndEUR=row['endEUR'],dynamicDDPct=target,minimumInitialCashPct=round(w*100,8),roundingRangePct=[round(wlo*100,8),round(whi*100,8)],maximumCashForEqualTerminalPct=round(maxw*100,8),matchedStaticEndEUR=round(float(v[-1]),6),staticAdvantageEUR=round(float(v[-1]-row['endEUR']),6),boundDates=[d[i] for i in witness] if witness else None,dominates=bool(dominates)))
    return {'scope':'retrospective NAV82 consumed, diagnostic exact cash/DD frontier, not selection or independent data','rows':results,'controls':checks,'pairInequalities':pairChecks,'productionAdmitted':False}
if __name__=='__main__':
    print(json.dumps(run(pathlib.Path(sys.argv[1])),indent=2,sort_keys=True))
