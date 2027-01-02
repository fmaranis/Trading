import json,pathlib,matplotlib,sys
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.ticker import FuncFormatter
D=(pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path.cwd())/'docs'
O=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else pathlib.Path('custodia-charts')
O.mkdir(parents=True,exist_ok=True)
bg='#f6f7fa'; ink='#17263b'; blue='#2563eb'; green='#16816c'; orange='#d97706'; grey='#73849a'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':13,'axes.labelcolor':ink,'xtick.color':ink,'ytick.color':ink,'text.color':ink,'axes.edgecolor':'#d5dce5','axes.facecolor':bg,'figure.facecolor':bg})
def es(x,dec=2): return f'{x:,.{dec}f}'.replace(',','X').replace('.',',').replace('X','.')
def fig(title,subtitle,foot,axes=2):
 f,axs=plt.subplots(axes,1,figsize=(8,9.0 if axes==2 else 6.8),dpi=170)
 f.subplots_adjust(left=.30,right=.90,top=.81,bottom=.21,hspace=.62)
 f.text(.055,.965,'CUSTODIA  |  INVESTIGACIÓN',color=blue,weight='bold',size=12)
 f.text(.055,.925,title,weight='bold',size=20)
 f.text(.055,.875,subtitle,size=11,linespacing=1.5)
 f.text(.055,.045,foot,size=10,linespacing=1.42,color='#536278')
 return f,np.atleast_1d(axs)
def bars(ax,labels,vals,colors,title,unit='€',lim=None,fmt=None):
 y=np.arange(len(labels))
 ax.barh(y,vals,color=colors,height=.58)
 ax.set_yticks(y,labels);ax.invert_yaxis();ax.set_title(title,loc='left',size=14,weight='bold',pad=10)
 ax.grid(axis='x',alpha=.18);ax.set_axisbelow(True)
 ax.spines[['top','right','left']].set_visible(False)
 ax.tick_params(axis='y',length=0)
 ax.set_xlim(*(lim or (0,max(vals)*1.25)))
 ax.xaxis.set_major_locator(plt.MaxNLocator(4));ax.tick_params(axis='x',labelsize=10);ax.xaxis.set_major_formatter(FuncFormatter(lambda x,p:es(x,0)+(' €' if unit=='€' else '%')))
 for i,v in enumerate(vals):
  ax.text(v+(ax.get_xlim()[1]-ax.get_xlim()[0])*.015,i,fmt(v) if fmt else es(v,2)+' '+unit,va='center',weight='bold',size=11)
# archived actual motor, don't imply strategy replay
f,a=fig('1 · Cómo rindió nuestro motor','01/2021–12/2022 · 10.000 € iniciales · misma prueba archivada','Fuente: NAV139, exportación auditada del 24/12/2026.\nESG: valor hipotético de las marcas archivadas; no un NAV independiente.\nMantener cartera: caída máxima no disponible.')
bars(a[0],['Core Global','Core ESG','Mantener cartera','Motor Custodia'],[11534.51,10765.30,10554.17,10509.33],[green,grey,grey,blue],'Capital final · más alto es mejor',lim=(0,14000))
bars(a[1],['Core Global','Core ESG','Motor Custodia'],[16.90,20.38,18.89],[green,grey,blue],'Peor caída · menos es mejor','%',(0,27))
f.text(.055,.12,'Motor frente a Global: −1.025,18 €  |  −10,25 puntos',weight='bold',color='#b45309',size=12)
f.savefig(O/'Custodia_01_motor.png');plt.close(f)
r=json.loads((D/'CORE_EQUAL_DRAWDOWN_NAV228_RESULT.json').read_text())['rows']
for cohort,name,dates in [('NAV82_EXTENDED','02','18/11/2014–24/12/2026'),('NAV82_COMMON','03','09/06/2020–24/12/2026')]:
 rows=[x for x in r if x['cohort']==cohort and x['cashAPR']==0]
 if not rows: print('available',[(x['cohort'],x['cashAPR']) for x in r]);continue
 v,b=sorted(rows,key=lambda x:x['study'])
 # amplitude matched reserve 0, same global
 globalend=b['matchedStaticEndEUR'] 
 assert b['minimumInitialCashPct']<.0001
 f,a=fig(name+' · ¿Compensa proteger el core?',dates+' · 10.000 € iniciales\nESTUDIOS experimentales: no son el motor Custodia.','Fuentes: NAV203, NAV204 y NAV228. Retardo 3 fechas, 0,25%\npor tramo, efectivo 0%, sin impuestos. Reserva igualada de forma\nretrospectiva; no recomendación de inversión.')
 labs=['Core Global\nmantenido','Regla de\nvolatilidad','Regla de\namplitud']
 vals=[globalend,v['dynamicEndEUR'],b['dynamicEndEUR']]
 dd=[abs(b['dynamicDDPct']),abs(v['dynamicDDPct']),abs(b['dynamicDDPct'])]
 assert abs(globalend-vals[2]-b['staticAdvantageEUR'])<.01
 colors=[green,orange,'#7883a2']
 bars(a[0],labs,vals,colors,'Capital final · más alto es mejor',lim=(0,max(vals)*1.3))
 bars(a[1],labs,dd,colors,'Peor caída · menos es mejor','%',(0,max(dd)*1.35))
 f.text(.055,.12,'Volatilidad: −'+es(globalend-vals[1])+' €  |  Amplitud: −'+es(globalend-vals[2])+' €',color='#b45309',weight='bold',size=11)
 f.savefig(O/f'Custodia_{name}_defensa.png');plt.close(f)
d=json.loads((D/'CORE_SAME_INDEX_DAILY_NAV230_RESULT.json').read_text())
f,a=fig('4 · ¿Qué clase de Global elegir?','21/08/2025–23/12/2026 · 330 fechas comunes\nMismo índice desarrollado; 10.000 € iniciales.','Fuente: NAV230; VL oficiales de iShares y Global archivado.\nLas diferencias S–D no son concluyentes por redondeo.\nVentaja histórica pequeña, no demuestra superioridad futura.')
labs=['Global actual','iShares D','iShares S']
vals=[10000*(1+d['daily_metrics'][k]['common_return_pct']/100) for k in ['Global','D','S']]
bars(a[0],labs,vals,[green,grey,blue],'Capital final · misma inversión',lim=(0,16000))
bars(a[1],labs,[abs(d['daily_metrics'][k]['common_drawdown_pct']) for k in ['Global','D','S']],[green,grey,blue],'Peor caída · menos es mejor','%',(0,12))
f.text(.055,.12,'S frente a Global: +'+es(vals[2]-vals[0])+' € en todo el periodo',weight='bold',size=12,color=blue)
f.savefig(O/'Custodia_04_clases_global.png');plt.close(f)
