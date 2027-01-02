import json,pathlib,matplotlib,sys
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
from datetime import date
import numpy as np
r=json.loads(pathlib.Path(sys.argv[1]).read_text());out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
plt.rcParams.update({'font.size':11,'axes.spines.top':False,'axes.spines.right':False,'axes.facecolor':'#f8fafd','figure.facecolor':'white','axes.titleweight':'bold'})
palette={'Global fixed':'#254cc6','Equal fixed':'#7795ab','Equal quarterly':'#009b87','Inverse volatility quarterly':'#d78322','Motor Custodia archivado':'#bf4057'}
labels={'Global fixed':'Global','Equal fixed':'8 a partes iguales, sin cambios','Equal quarterly':'8 a partes iguales, trimestral','Inverse volatility quarterly':'8 con peso inverso a la volatilidad','Motor Custodia archivado':'Nuestro motor (archivo)'}
fig,axs=plt.subplots(2,1,figsize=(10,9),layout='constrained');fig.suptitle('Custodia | Diversificar según el riesgo',fontsize=20,fontweight='bold')
for i,(a,s) in enumerate(zip(axs,[r['runs'][0],r['runs'][2]])):
 ds=[date.fromisoformat(x) for x in s['dates']]
 for k,v in s['curves'].items():
  name=labels[k];capital=f'{v[-1]:,.0f}'.replace(',','.');a.plot(ds,v,color=palette[k],ls='--' if k=='Equal fixed' else '-',lw=2.1,label=f'{name}: {capital} €')
 a.set_title(('8 fondos reales · 09/09/2020–24/12/2026' if i==0 else 'Ventana común con el motor real · 04/01/2021–30/12/2022'))
 a.legend(fontsize=9,loc='upper left');a.set_ylabel('Capital (€)');a.grid(alpha=.22);a.xaxis.set_major_locator(mdates.YearLocator() if i==0 else mdates.MonthLocator(interval=4));a.xaxis.set_major_formatter(mdates.DateFormatter('%Y' if i==0 else '%m/%Y'))
 if i==1:a.set_xlabel('Motor archivado, no reejecutado. Costes, fiscalidad y universo distintos.')
fig.savefig(out/'Custodia_NAV245_riesgo_y_motor.png',dpi=150);plt.close(fig)

s=r['runs'][0];diag=json.loads(pathlib.Path(sys.argv[3]).read_text())['20'];funds=list(diag['meanReturnOnGlobalDownPct']);down=np.array([diag['meanReturnOnGlobalDownPct'][k] for k in funds]);up=np.array([diag['meanReturnOnGlobalUpPct'][k] for k in funds]);order=np.argsort(down);funds=[funds[i] for i in order];down=down[order];up=up[order]
fig,(a,b)=plt.subplots(2,1,figsize=(10,9),gridspec_kw={'height_ratios':[1.25,1]},layout='constrained');fig.suptitle('Custodia | Qué amortigua y qué captura las subidas',fontsize=19,fontweight='bold')
y=np.arange(len(funds));a.barh(y,down,color='#c9576a',label='Global cae · 26 tramos');a.barh(y,up,color='#059b87',label='Global sube · 55 tramos')
for j,(lo,hi) in enumerate(zip(down,up)):
 a.text(lo-.12,j,f'{lo:+.2f}%'.replace('.',','),ha='right',va='center',fontsize=10);a.text(hi+.12,j,f'{hi:+.2f}%'.replace('.',','),va='center',fontsize=10)
a.set_yticks(y,funds,fontsize=10);a.axvline(0,color='#5a6270',lw=.8);a.set_xlim(min(down)-1.0,max(up)+1.2);a.set_xlabel('Retorno medio (%) en tramos de 20 sesiones sin solaparse');a.grid(axis='x',alpha=.2);a.legend(loc='upper center',bbox_to_anchor=(0.5,-0.17),ncol=2,fontsize=9);a.set_title('09/09/2020–24/12/2026 · 81 tramos no solapados, no señal anticipada')
keys=['shallow','moderate','deep'];names=['Caída observada < 5%','Caída observada 5–10%','Caída observada > 10%'];states=s['scenarios']['friction'];positions=np.arange(3)
for j,k in enumerate(['Equal fixed','Equal quarterly','Inverse volatility quarterly']):
 v=[states[k]['states'][i]['meanRelativeLogBp'] for i in keys]
 b.bar(positions+(j-1)*.23,v,width=.22,color=palette[k],label=labels[k])
 for i,x in enumerate(v):b.text(i+(j-1)*.23,x+(0.075 if x>=0 else -.1),f'{x:+.2f}',ha='center',va='bottom' if x>=0 else 'top',fontsize=9)
b.set_xticks(positions,[f'{n}\n({states["Equal fixed"]["states"][k]["n"]} días)' for n,k in zip(names,keys)],fontsize=10);b.axhline(0,color='#5a6270',lw=.8);b.set_ylabel('Diferencia media vs Global (pb/día)');b.set_ylim(-1.7,2.4);b.grid(axis='y',alpha=.2);b.legend(fontsize=9,loc='upper left');b.set_title('Estado conocido 3 sesiones antes · último máximo de 63 marcas')
fig.savefig(out/'Custodia_NAV245_caidas_y_subidas.png',dpi=150);plt.close(fig)
