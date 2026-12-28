#!/usr/bin/env python3
"""NAV83: pure ex-post research on exact common valuation labels; no orders or network.
Run: python core_oracle_eight_nav83.py <NAV82 common.csv> <result.json>.
Primary reverse suffix DP and independent forward prefix DP; rational path receipts.
"""
import argparse,csv,datetime as dt,hashlib,itertools,json,math,statistics
from fractions import Fraction
from decimal import Decimal,localcontext
from pathlib import Path
import numpy as np

CAPITAL=10000
BUDGET=20
GLOBAL='IE00B03HD191'
SOURCE_SHA='532d007969b81d0b125510444350b1d4816e7b7833c376a7b707738acf33c6ef'
HOLD=[5,10,20,40,60]
DELAY=[1,3,5,8]
COST_BPS=10
EPS=1e-11

def input_data(path):
    p=Path(path); assert hashlib.sha256(p.read_bytes()).hexdigest()==SOURCE_SHA, 'Expected unmodified NAV82 source'
    with p.open(newline='') as f: r=list(csv.DictReader(f)); ids=sorted(set(r[0])-{'date'})
    dates=[dt.date.fromisoformat(x['date']) for x in r]
    assert len(dates)==1689 and len(ids)==8 and GLOBAL in ids
    assert dates==sorted(set(dates)) and dates[0].isoformat()=='2020-06-09' and dates[-1].isoformat()=='2026-12-24'
    prices=[[Fraction(x[i]) for i in ids] for x in r]; assert min(min(row) for row in prices)>0
    return ids,dates,prices

def reverse_dp(p,h,d,bmax,c):
    """Best conditional log-return from entry (t,k), ≤b transfers. No exit at terminal."""
    N,M=p.shape[0]-1,p.shape[1]; base=p[N]-p; values=[base]; pointers=[]
    L=math.log1p(-c/10000)
    labels=np.arange(N+1); exits=np.arange(N-d)
    for _ in range(bmax):
        prev=values[-1]; layer=base.copy(); best_u=np.full((N+1,M),-1,dtype=np.int32); best_j=best_u.copy()
        for k in range(M):
            if not len(exits): continue
            q=prev[exits+d].copy();q[:,k]=-np.inf
            j=q.argmax(axis=1); score=p[exits,k]+L+q[np.arange(len(exits)),j]
            suffix=np.maximum.accumulate(score[::-1])[::-1]
            # earliest exit among exactly equal optimal candidates
            pos=np.minimum.accumulate(np.where(score==suffix,exits,N)[::-1])[::-1]
            elig=labels+h < len(exits); t=labels[elig]
            u=pos[t+h]; v=score[u]-p[t,k]; improved=v>base[t,k]+EPS
            t=t[improved];u=u[improved]
            layer[t,k]=score[u]-p[t,k];best_u[t,k]=u;best_j[t,k]=j[u]
        values.append(layer); pointers.append((best_u,best_j))
    out=[]
    for b in range(bmax+1):
        k=int(values[b][0].argmax());initial=k;t=0;events=[];remain=b
        while remain:
            u=int(pointers[remain-1][0][t,k]);j=int(pointers[remain-1][1][t,k]);
            if u<0:break
            events.append((u,u+d,j));t=u+d;k=j;remain-=1
        out.append((float(values[b][0,initial]),initial,events))
    return out

def forward_dp(p,h,d,bmax,c):
    """Independent DP by exact transfer count, maximizing entry wealth using prefix maxima."""
    N,M=p.shape[0]-1,p.shape[1]; charge=math.log1p(-c/10000)
    z=np.full_like(p,-np.inf);z[0,:]=0
    terminal=[]
    for b in range(bmax+1):
        terminal.append(float(np.max(z+p[N]-p)))
        pref=np.maximum.accumulate(z-p,axis=0)
        nxt=np.full_like(p,-np.inf)
        for u in range(h,N-d):
            enc=pref[u-h]+p[u]+charge
            # Independent explicit source exclusion, not backward recurrence.
            for k in range(M):nxt[u+d,k]=max(enc[j] for j in range(M) if j!=k)
        z=nxt
    return np.maximum.accumulate(terminal)

def exact_forward_central(prices,h,d,bmax,c):
    """Independent exact rational maximum for the prespecified central grid cell."""
    N=len(prices)-1; M=len(prices[0]);ch=Fraction(10000-c,10000)
    entry=[[None]*M for _ in range(N+1)];entry[0]=[Fraction(CAPITAL)]*M
    maxima=[]; prior=None
    for b in range(bmax+1):
        terminal=max((w*prices[N][k]/prices[t][k] for t,row in enumerate(entry) for k,w in enumerate(row) if w is not None),default=None)
        if terminal is not None:prior=terminal if prior is None else max(prior,terminal)
        maxima.append(prior)
        if b==bmax:break
        nxt=[[None]*M for _ in range(N+1)];prefix=[None]*M
        for u in range(h,N-d):
            t=u-h
            for k,w in enumerate(entry[t]):
                if w is not None:
                    f=w/prices[t][k];prefix[k]=f if prefix[k] is None else max(prefix[k],f)
            eligible=sorted(((f*prices[u][k]*ch,k) for k,f in enumerate(prefix) if f is not None),reverse=True)
            for k in range(M):
                if eligible:
                    if eligible[0][1]!=k:nxt[u+d][k]=eligible[0][0]
                    elif len(eligible)>1:nxt[u+d][k]=eligible[1][0]
        entry=nxt
    return maxima

def receipt(prices,dates,initial,events,h,d,c):
    N=len(prices)-1; wealth=Fraction(CAPITAL); peak=wealth; draw=Fraction(1);cash=0;cd=0;hold=[];days=[];fees=Fraction(0);t=0;k=initial;charge=Fraction(10000-c,10000)
    def track(v):
        nonlocal peak,draw
        peak=max(peak,v);draw=min(draw,v/peak)
    for u,e,j in [*events,(N,N,-1)]:
        assert 0<=t<=u<=e<=N
        if j>=0:assert u-t>=h and e-u==d and j!=k and e<N
        start=wealth;nav0=prices[t][k]
        for x in range(t+1,u+1):track(start*prices[x][k]/nav0)
        wealth=start*prices[u][k]/nav0
        if j>=0:
            hold.append(u-t);days.append((dates[u]-dates[t]).days);cash+=e-u;cd+=(dates[e]-dates[u]).days
            fee=wealth*(1-charge);fees+=fee;wealth*=charge;track(wealth);t=e;k=j
        else:final_hold=u-t;final_days=(dates[u]-dates[t]).days
    assert sum(hold)+final_hold+cash==N and cash==d*len(events)
    assert sum(days)+final_days+cd==(dates[-1]-dates[0]).days
    return wealth,draw,cash,cd,hold,days,fees,final_hold

def formatted(q,n=2):
    with localcontext() as ctx:
        ctx.prec=70
        return str((Decimal(q.numerator)/Decimal(q.denominator)).quantize(Decimal(1).scaleb(-n)))

def exhaustive(prices,h,d,b,c):
    N=len(prices)-1;M=len(prices[0]);ch=Fraction(10000-c,10000)
    def f(t,k,r):
        hold=prices[N][k]/prices[t][k]
        if r==0:return hold
        return max([hold]+[prices[u][k]/prices[t][k]*ch*f(u+d,j,r-1) for u in range(t+h,N-d) for j in range(M) if j!=k])
    return max(f(0,k,b)*CAPITAL for k in range(M))

def test_small():
    checks=0;dates=[dt.date(2020,1,1)+dt.timedelta(days=i) for i in range(7)]
    rng=np.random.default_rng(8320)
    for n in range(30):
        values=rng.integers(80,125,size=(7,3));
        if n==0:values[:]=100
        prices=[[Fraction(int(x)) for x in row] for row in values]; logs=np.log(values.astype(float))
        for h,d,c in itertools.product([1,2],[0,1,2],[0,10,100]):
            opts=reverse_dp(logs,h,d,3,c);fw=forward_dp(logs,h,d,3,c)
            for b,(v,i,e) in enumerate(opts):
                got=receipt(prices,dates,i,e,h,d,c)[0];ex=exhaustive(prices,h,d,b,c)
                assert got==ex,(n,h,d,b,c,got,ex)
                assert abs(v-fw[b])<EPS and abs(math.log(float(got/CAPITAL))-v)<EPS
                checks+=3
    return checks

def run(csvpath,output):
    ids,dates,prices=input_data(csvpath);N=len(dates)-1; p=np.log(np.asarray([[float(x) for x in row] for row in prices]));g=ids.index(GLOBAL)
    small=test_small();assert small==6480
    holds=[prices[-1][k]/prices[0][k]*CAPITAL for k in range(len(ids))];best=max(holds);globalhold=holds[g]
    ideal=Fraction(CAPITAL);freecash=Fraction(CAPITAL);wins=[0]*len(ids);ties=0;all_negative=0;changes=0;last=None;capital_cost=Fraction(CAPITAL);cost=Fraction(999,1000)
    for a,b in zip(prices,prices[1:]):
        ratios=[y/x for x,y in zip(a,b)];gain=max(ratios);j=ratios.index(gain)
        ties+=ratios.count(gain)>1;all_negative+=gain<1;wins[j]+=1;ideal*=gain;freecash*=max(gain,Fraction(1));capital_cost*=gain
        if last is not None and j!=last:changes+=1;capital_cost*=cost
        last=j
    table=[]; details=[];checks=0;central_exact=exact_forward_central(prices,20,3,BUDGET,COST_BPS);central_checks=0
    for h,d in itertools.product(HOLD,DELAY):
        path=reverse_dp(p,h,d,BUDGET,COST_BPS);fw=forward_dp(p,h,d,BUDGET,COST_BPS);rows=[];exact=[]
        for b,(v,i,e) in enumerate(path):
            val,dd,cash,cd,held,days,fees,final_h=receipt(prices,dates,i,e,h,d,COST_BPS)
            er=math.log(float(val/CAPITAL));assert abs(v-fw[b])<EPS and abs(er-v)<EPS
            assert val>=best and val<=freecash and len(e)<=b
            if exact:assert val>=exact[-1]
            exact.append(val);checks+=6
            if h==20 and d==3:assert val==central_exact[b];central_checks+=1
            rows.append({'budget':b,'changes':len(e),'final_eur':formatted(val),'dd_pct':formatted((dd-1)*100),'cash_intervals':cash,'cash_days':cd,'median_completed_hold_days':None if not days else statistics.median(days),'fees_eur':formatted(fees),'initial':ids[i],'events':[{'exit':dates[u].isoformat(),'entry':dates[t].isoformat(),'destination':ids[j]} for u,t,j in e]})
        # Terminal equivalent effort (not actual commission), preference fewer effective changes on ties.
        effort_choices={str(x):max(range(len(rows)),key=lambda b:(exact[b]-x*rows[b]['changes'],-rows[b]['changes'],-b)) for x in [0,50,100,250,500]}
        table.append({'hold':h,'delay':d,'cost_bps':COST_BPS,'maximum':{k:v for k,v in rows[-1].items() if k!='events'},'effort_choices':{key:{k:v for k,v in rows[b].items() if k!='events'} for key,b in effort_choices.items()}})
        details.append({'hold':h,'delay':d,'frontier':rows})
    result={'scope':'RETROSPECTIVE_ORACLE_NOT_OPERABLE','source_sha256':SOURCE_SHA,'dates':[dates[0].isoformat(),dates[-1].isoformat()],'common_intervals':N,'funds':ids,'capital_eur':CAPITAL,'cost_assumption_bps':COST_BPS,'availability':'UNVERIFIED','publication_time':'UNVERIFIED','tax':'NOT_MODELLED','cash_return':'ZERO','global_hold_eur':formatted(globalhold),'equal_hold_eur':formatted(sum(holds)/len(holds)),'holds_eur':dict(zip(ids,map(formatted,holds))),'best_hold':ids[holds.index(best)],'ideal_switch_every_interval_eur':formatted(ideal),'ideal_after_10bps_eur':formatted(capital_cost),'ideal_changes':changes,'free_cash_oracle_eur':formatted(freecash),'winner_counts':dict(zip(ids,wins)),'ties':ties,'all_negative':all_negative,'small_exhaustive_assertions':small,'full_grid_checks':checks,'central_exact_optima':central_checks,'table':table,'private_details':details}
    Path(output).write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
    print(json.dumps({k:v for k,v in result.items() if k not in ('table','private_details')},indent=2)); print('central',json.dumps([r for r in table if r['hold']==20 and r['delay']==3],indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('csv');a.add_argument('output');x=a.parse_args();run(x.csv,x.output)
