"""NAV244: actual 10 Vanguard EUR accumulating classes, seven annual observations only.
Source additions are rounded official fund total returns, not fictitious NAVs.
Run: python script NAV82.json small.txt pacific.txt result.json
"""
import sys,re,json,pathlib,hashlib,datetime as dt
from decimal import Decimal as D,localcontext
from fractions import Fraction as F
import numpy as np
from itertools import product
try:
    from core_monthly_relative_nav193 import load,GLOBAL,SHORT
except ImportError:
    sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'nav242/repo/Trading-main/scripts/research'))
    from core_monthly_relative_nav193 import load,GLOBAL,SHORT
NAMES={GLOBAL:'Global MSCI World','IE0032126645':'USA 500','IE0007987708':'Europa','IE0008248803':'Eurozona','IE0007286036':'Japón','IE0031786696':'Emergentes','IE00B5456744':'ESG desarrollado','IE00BKV0W243':'ESG emergentes','IE00B42W4L06':'Global Small Cap','IE0007201266':'Pacífico sin Japón'}
SMALL='IE00B42W4L06';PACIFIC='IE0007201266'; NEW=[SMALL,PACIFIC]
def sha(p):return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def get_returns(p,key):
    t=pathlib.Path(p).read_text()
    assert key in t and 'EUR Acc' in t and 'Factsheet | 30 November 2026' in t
    text=t.split('Rolling 12-month performance')[1].split('Key investment risks')[0]
    years=re.findall(r'30 Nov (20\d\d)',text.split('Fund (Net of expenses)')[0]);assert years==[str(y) for y in range(2017,2027)]
    vals=re.findall(r'(-?\d+\.\d+)%',text.split('Fund (Net of expenses)')[1].split('Benchmark')[0])
    assert len(vals)==10
    return {int(y):D(v)/100 for y,v in zip(years,vals)}
def portfolio(returns,fee=0,rebalance=False,cls=D):
    n=len(returns[0]); total=cls(10000); holdings=[total/n]*n;curve=[total];fees=cls(0);turnover=cls(0)
    for i,rs in enumerate(returns):
        assert len(rs)==n
        holdings=[v*(1+r) for v,r in zip(holdings,rs)];total=sum(holdings)
        if rebalance and i<len(returns)-1:
            # fixed-point exact to better than the cent. Fee on sale AND purchase actual notionals.
            net=total
            for _ in range(12):net=total-fee*sum(abs(net/n-h) for h in holdings)
            traded=sum(abs(net/n-h) for h in holdings);paid=fee*traded
            assert abs(net+paid-total)<cls('0.00000000001') if cls is D else abs(net+paid-total)<F(1,10**11)
            holdings=[net/n]*n;total=net;fees+=paid;turnover+=traded
        curve.append(total)
    return curve,fees,turnover
def independent_float(r,fee=0,reb=False):
    a=np.array(r,dtype=float);n=a.shape[1];values=np.ones(n)*10000/n;curve=[10000.0];fees=0
    for i,row in enumerate(a):
        values*=1+row;total=values.sum()
        if reb and i<len(a)-1:
            lo=0;hi=total
            for _ in range(52):
                m=(lo+hi)/2
                if m+fee*np.abs(m/n-values).sum()>total:hi=m
                else:lo=m
            net=(lo+hi)/2;fees+=total-net;values=np.ones(n)*net/n;total=net
        curve.append(total)
    return curve,fees
def metric(curve,fee=0,turn=0):
    peak=curve[0];dd=D(0)
    for v in curve:peak=max(peak,v);dd=min(dd,v/peak-1)
    return {'finalEUR':round(float(curve[-1]),2),'totalReturnPct':round(float(curve[-1]/curve[0]-1)*100,4),'annualMarkDrawdownPct':round(float(dd)*100,4),'extraFeesEUR':round(float(fee),2),'turnoverEUR':round(float(turn),2),'capitalAtAnnualMarksEUR':[round(float(x),6) for x in curve]}
def build(data,new,keys,first,last):
    dates=[]
    for y in range(first,last+1):
        possible=[max(d for d in data[k] if d.startswith(f'{y}-11')) for k in keys if k in data];assert len(set(possible))==1
        dates.append(possible[0])
    matrix=[]
    for i,y in enumerate(range(first+1,last+1)):
        matrix.append([new[k][y] if k in new else data[k][dates[i+1]]/data[k][dates[i]]-1 for k in keys])
    return dates,matrix
def run(data,new,keys,first,last):
    dates,matrix=build(data,new,keys,first,last); strategies={}; checks=0
    for k,j in zip(keys,range(len(keys))):
        c,*_=portfolio([[row[j]] for row in matrix]);strategies[NAMES[k]]=metric(c)
    for name,reb,fee in [('Equiponderada fija',False,D(0)),('Equiponderada anual sin coste',True,D(0)),('Equiponderada anual 25 pb/pata',True,D('.0025'))]:
        c,f,t=portfolio(matrix,fee,reb);c2,f2=independent_float(matrix,float(fee),reb)
        assert np.max(np.abs(np.array(c,dtype=float)-c2))<1e-8 and abs(float(f)-f2)<1e-8;checks+=len(c)+1
        strategies[name]=metric(c,f,t)
        # price precision sensitivity: every published added return rounded ±0.005 pp; exact endpoints for existing 8.
        if any(k in NEW for k in keys):
            lo=[[x-(D('.00005') if k in NEW else 0) for x,k in zip(row,keys)] for row in matrix]
            hi=[[x+(D('.00005') if k in NEW else 0) for x,k in zip(row,keys)] for row in matrix]
            low,high=portfolio(lo,fee,reb)[0][-1],portfolio(hi,fee,reb)[0][-1]
            assert low<=c[-1]<=high;checks+=2
            strategies[name]['roundedInputSensitivityEUR']=[round(float(low),2),round(float(high),2)]
    # rolling complete whole-year windows: adjacent starts, unavoidably overlapping for multi-year.
    windows={}
    for length in (1,3,5):
        cases=[]
        for i in range(len(matrix)-length+1):
            m=matrix[i:i+length]; individual={NAMES[k]:float(portfolio([[row[j]] for row in m])[0][-1]) for j,k in enumerate(keys)}
            fixed=portfolio(m)[0][-1];annual=portfolio(m,D('.0025'),True)[0][-1]
            assert abs(fixed-sum(D(str(v)) for v in individual.values())/len(keys))<D('.0000001');checks+=1
            cases.append({'start':dates[i],'end':dates[i+length],'globalEUR':round(individual[NAMES[GLOBAL]],2),'bestIndividual':max(individual,key=individual.get),'worstIndividual':min(individual,key=individual.get),'singleRangeEUR':[round(min(individual.values()),2),round(max(individual.values()),2)],'fixedEUR':round(float(fixed),2),'annualEUR':round(float(annual),2),'fixedRank':1+sum(v>float(fixed)+1e-8 for v in individual.values()),'annualRank':1+sum(v>float(annual)+1e-8 for v in individual.values())})
        windows[str(length)]={'cases':cases,'annualWinsVsGlobal':sum(r['annualEUR']>r['globalEUR'] for r in cases),'total':len(cases)}
    return {'start':dates[0],'end':dates[-1],'dates':dates,'funds':keys,'numberAnnualReturns':len(matrix),'strategies':strategies,'annualReturnPctByFund':{NAMES[k]:[round(float(row[j])*100,6) for row in matrix] for j,k in enumerate(keys)},'windows':windows,'checks':checks,'annualMarkDrawdownNotDaily':True}
def main(source,small,pacific,out):
    with localcontext() as ctx:
        ctx.prec=50
        data=load(source);new={SMALL:get_returns(small,SMALL),PACIFIC:get_returns(pacific,PACIFIC)}
        keys=list(NAMES); a=run(data,new,keys,2020,2026);b=run(data,new,[k for k in keys if k not in NEW],2020,2026);c=run(data,new,[k for k in keys if k!=SHORT],2016,2026);d=run(data,new,[k for k in keys if k not in NEW and k!=SHORT],2016,2026)
        res={'scope':'Historical annual observation only; no daily NAV for 2 additions, no motor re-execution, no fiscal/transfer test or live order. November annual rebalance after closing; hypothetical 25bp per traded leg. Eligibility additional classes unverified.','sourceSHA256':{k:sha(v) for k,v in [('NAV82',source),('smallTxt',small),('pacificTxt',pacific)]},'runs':{'ten':a,'eightSame':b,'nineLong':c,'sevenLong':d},'checks':sum(v['checks'] for v in (a,b,c,d))}
        pathlib.Path(out).write_text(json.dumps(res,indent=2,sort_keys=True,ensure_ascii=False)+'\n')
        for name,v in res['runs'].items():
            print(name,v['start'],v['end'],'checks',v['checks'])
            for k,m in v['strategies'].items():print(k,m['finalEUR'],m['annualMarkDrawdownPct'],m.get('roundedInputSensitivityEUR'),m['extraFeesEUR'])
            print([(k,w['annualWinsVsGlobal'],w['total']) for k,w in v['windows'].items()])
        print(res['checks'])
if __name__=='__main__':main(*sys.argv[1:])
