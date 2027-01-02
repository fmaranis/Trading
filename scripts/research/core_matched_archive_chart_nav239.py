"""Generate mobile-ready historical charts from private NAV239 replay-bridge output."""
import sys,json,pathlib,datetime
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
from matplotlib.ticker import FuncFormatter,MaxNLocator
import numpy as np
p=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
d=json.loads(p.read_text());assert d['schema']=='NAV239_MATCHED_ARCHIVE' and d['productionAdmitted'] is False
colors=['#2563eb','#16816c','#d97706','#7c3aed']
bg='#f6f7fa';ink='#17263b'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':12,'axes.labelcolor':ink,'xtick.color':ink,'ytick.color':ink,'text.color':ink,'axes.edgecolor':'#ccd6e2','axes.facecolor':bg,'figure.facecolor':bg})
def es(x,n=2):return f'{x:,.{n}f}'.replace(',','X').replace('.',',').replace('X','.')
def title(f,a,b):
 f.text(.055,.966,'CUSTODIA  |  ESTUDIO HISTÓRICO',size=11,weight='bold',color=colors[0])
 f.text(.055,.925,a,size=20,weight='bold')
 f.text(.055,.874,b,size=11,linespacing=1.5)
def style(ax):
 ax.spines[['top','right','left']].set_visible(False);ax.grid(axis='y',alpha=.2);ax.set_axisbelow(True)
s=[('Motor Custodia',d['motor']),('Core Global',d['benchmark']),('Protección volatilidad',d['candidates']['volatility']['25']),('Protección regional',d['candidates']['breadth']['25'])]
dates=[datetime.date.fromisoformat(x) for x in d['dates']]
f,(ax,bx)=plt.subplots(2,1,figsize=(8,9.5),dpi=170,gridspec_kw={'height_ratios':[1.25,1]})
title(f,'Motor y estrategias, cara a cara','04/01/2021–30/12/2022 · 10.000 € iniciales\n512 fechas comunes · motor original, no nueva ejecución')
f.subplots_adjust(left=.24,right=.95,top=.755,bottom=.19,hspace=.62)
for (name,v),color in zip(s,colors):ax.plot(dates,v['curveEUR'],label=name,color=color,linewidth=1.7)
ax.xaxis.set_major_locator(mdates.MonthLocator(interval=4));ax.xaxis.set_major_formatter(mdates.DateFormatter('%m/%y'));ax.yaxis.set_major_formatter(FuncFormatter(lambda x,pos:es(x,0)+' €'));ax.yaxis.set_major_locator(MaxNLocator(5));style(ax)
f.legend(loc='upper left',bbox_to_anchor=(.05,.837),ncol=2,fontsize=9.6,frameon=False)
ax.set_title('Evolución diaria del capital',loc='left',size=13,weight='bold')
labs=['Motor Custodia','Core Global','Volatilidad','Regiones'];y=np.arange(4);bx.barh(y,[v['endEUR'] for _,v in s],color=colors,height=.58);bx.set_yticks(y,labels=labs,fontsize=10);bx.invert_yaxis();bx.set_xlim(0,15100);bx.xaxis.set_major_locator(MaxNLocator(4));bx.xaxis.set_major_formatter(FuncFormatter(lambda x,pos:es(x,0)+' €'));bx.set_title('Saldo final y peor caída',loc='left',size=13,weight='bold');bx.grid(axis='x',alpha=.2);bx.set_axisbelow(True);bx.spines[['top','right','left']].set_visible(False);bx.tick_params(axis='y',length=0)
for i,(n,v) in enumerate(s):
 bx.text(v['endEUR']+120,i,es(v['endEUR'],0)+' €\nCaída '+es(v['maxDrawdownPct'])+'%',va='center',size=9,weight='bold')
f.text(.055,.115,'La protección por volatilidad ganó +175 € al Global en este tramo.',size=11,weight='bold',color='#8c4c08')
f.text(.055,.048,'Reglas hipotéticas: retardo 3 fechas, 0,25% por tramo, efectivo según\nla cuenta de referencia archivada; sin impuestos. Motor neto registrado.\nNo prueba de superioridad futura: en ventanas largas las reglas pierden.',size=9.6,color='#536278',linespacing=1.5)
f.savefig(out/'Custodia_NAV239_motor_y_estudios.png');plt.close(f)
fund_names={'IE00B03HD191':'Global','IE0032126645':'EE. UU. 500','IE0007987708':'Europa','IE00B5456744':'Desarrollados ESG','IE0008248803':'Eurozona','IE0007286036':'Japón','IE00BKV0W243':'Emergentes ESG','IE0031786696':'Emergentes'}
rows=sorted(d['fixedFunds'].items(),key=lambda x:-x[1]['endEUR'])
f,ax=plt.subplots(figsize=(8,7.8),dpi=170)
title(f,'Qué core rindió más','Mismas 512 fechas · inversión inicial de 10.000 €\nMantener cada fondo, sin rotaciones ni impuestos')
f.subplots_adjust(left=.32,right=.93,top=.80,bottom=.19)
y=np.arange(len(rows));vals=[v['endEUR'] for k,v in rows];ax.barh(y,vals,color=['#16816c' if k=='IE00B03HD191' else '#2563eb' if k=='IE0032126645' else '#8090a6' for k,v in rows],height=.62)
ax.set_yticks(y,labels=[fund_names[k] for k,v in rows],fontsize=11);ax.invert_yaxis();ax.set_xlim(0,15200);ax.set_xticks([0,5000,10000,15000]);ax.xaxis.set_major_formatter(FuncFormatter(lambda x,pos:es(x,0)+' €'));ax.grid(axis='x',alpha=.2);ax.set_axisbelow(True);ax.spines[['top','right','left']].set_visible(False);ax.tick_params(axis='y',length=0)
for i,(k,v) in enumerate(rows):ax.text(v['endEUR']+150,i,es(v['endEUR'],0)+' €\nCaída '+es(v['maxDrawdownPct'])+'%',va='center',fontsize=10)
f.text(.055,.12,'EE. UU. 500 terminó +638 € sobre Global, pero cayó más.',weight='bold',size=12,color=colors[0])
f.text(.055,.06,'Resultado retrospectivo de este tramo, no criterio para seleccionar\nhoy un core. Fuente: NAV82, benchmark reconciliado con NAV139.',size=10,color='#536278',linespacing=1.5)
f.savefig(out/'Custodia_NAV239_ocho_indexados.png');plt.close(f)
