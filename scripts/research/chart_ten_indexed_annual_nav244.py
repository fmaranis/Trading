import json,pathlib,matplotlib,sys
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from datetime import date
p=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else pathlib.Path(__file__).parent
p.mkdir(parents=True,exist_ok=True)
r=json.loads(pathlib.Path(sys.argv[1]).read_text());a=r['runs']['ten'];b=r['runs']['eightSame'];d=[date.fromisoformat(x) for x in a['dates']]
plt.rcParams.update({'font.size':11,'axes.spines.top':False,'axes.spines.right':False,'axes.facecolor':'#f8fafd','figure.facecolor':'white','axes.titleweight':'bold'})
palette={'Global MSCI World':'#234ec4','USA 500':'#8c57c7','10 fondos · 10% cada uno':'#008f83','8 fondos · 12,5% cada uno':'#db851e'}
fig,(ax,bx)=plt.subplots(2,1,figsize=(10,9.3),gridspec_kw={'height_ratios':[1.4,1]},layout='constrained')
fig.suptitle('Custodia | Diez indexados al 10 %',fontsize=20,fontweight='bold')
for k,v in a['strategies'].items():
    if k.startswith('Equiponderada'):continue
    col=palette.get(k,'#a8b4c6')
    ax.plot(d,v['capitalAtAnnualMarksEUR'],color=col,linewidth=2.7 if k in palette else .9,alpha=1 if k in palette else .75,marker='o' if k in palette else None,label=k if k in palette else None)
for k,v in [('10 fondos · 10% cada uno',a),('8 fondos · 12,5% cada uno',b)]:
    ax.plot(d,v['strategies']['Equiponderada anual 25 pb/pata']['capitalAtAnnualMarksEUR'],color=palette[k],marker='o',lw=2.8,label=k)
ax.set_title('Capital en cierres de noviembre · 10.000 € iniciales');ax.set_ylabel('Capital (€)');ax.grid(alpha=.22);ax.legend(loc='upper left',fontsize=10);ax.set_xticks(d,[x.strftime('%m/%Y') for x in d]);ax.set_xlabel('Puntos anuales reales; las líneas no representan valores diarios.')
rr={k:v['finalEUR'] for k,v in a['strategies'].items() if not k.startswith('Equiponderada')}
rr['10 fondos · 10% cada uno']=a['strategies']['Equiponderada anual 25 pb/pata']['finalEUR'];rr['8 fondos · 12,5% cada uno']=b['strategies']['Equiponderada anual 25 pb/pata']['finalEUR']
labels=sorted(rr,key=rr.get)
for i,k in enumerate(labels):
    bx.barh(i,rr[k],color=palette.get(k,'#bac6d6'));bx.text(rr[k]+180,i,f'{rr[k]:,.0f} €'.replace(',','.'),va='center',fontsize=10)
bx.set_yticks(range(len(labels)),labels,fontsize=10);bx.set_xlim(0,26400);bx.grid(axis='x',alpha=.2);bx.set_xlabel('Capital final al 30/11/2026 · rebalanceo anual con 0,25% por importe comprado/vendido')
fig.savefig(p/'Custodia_NAV244_diez_indexados.png',dpi=150)
plt.close(fig)

m=r['runs']['ten']['annualReturnPctByFund'];rs=np.array([v for v in m.values()]);fig,ax=plt.subplots(figsize=(10,5.6),layout='constrained')
fig.suptitle('Custodia | El ganador cambia cada año',fontsize=19,fontweight='bold')
im=ax.imshow(rs,aspect='auto',cmap='RdYlGn',vmin=-30,vmax=30)
ax.set_yticks(range(len(m)),list(m),fontsize=11);ax.set_xticks(range(6),range(2021,2027),fontsize=11)
for i in range(len(m)):
 for j in range(6):
  v=rs[i,j]; best=v==max(rs[:,j]);ax.text(j,i,f'{v:+.1f}%' + (' ★' if best else ''),ha='center',va='center',fontweight='bold' if best else 'normal',fontsize=10,color='#171e2e')
ax.set_xlabel('Rentabilidad de cada fondo durante los 12 meses hasta noviembre · ★ mejor del año')
fig.colorbar(im,ax=ax,label='Rentabilidad anual (%)',shrink=.8);fig.savefig(p/'Custodia_NAV244_ganadores_por_ano.png',dpi=150);plt.close(fig)
print('winner sequence',[(2021+i,list(m)[int(np.argmax(rs[:,i]))]) for i in range(6)])
