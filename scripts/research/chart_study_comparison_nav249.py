"""Plot already-verified aggregate only, with separated time windows."""
import sys,json,pathlib,matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.ticker import FuncFormatter
from matplotlib.patches import Patch
s=json.load(open(sys.argv[1]));out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
fmt=lambda v:f'{v:,.2f}'.replace(',','@').replace('.',',').replace('@','.')
plt.rcParams.update({'font.size':10,'axes.spines.top':False,'axes.spines.right':False,'axes.spines.left':False,'axes.facecolor':'#f6f8fb','figure.facecolor':'#fff','axes.titleweight':'bold','axes.labelcolor':'#24354b','xtick.color':'#364b64','ytick.color':'#172b42','axes.titlecolor':'#172b42'})
colors={'motor':'#d04461','benchmark':'#1f66a9','hypothesis':'#c48f2a'}
fig,axs=plt.subplots(4,1,figsize=(8,13.8),gridspec_kw={'height_ratios':[1.6,1.3,1,.22]},layout='constrained');fig.suptitle('Custodia | Qué sabemos del core',fontsize=20,fontweight='bold',color='#142c47')
r=s['rows'];a=axs[0];y=np.arange(len(r));a.barh(y,[q['gainEUR'] for q in r],color=[colors[q['kind']] for q in r],height=.62);a.set_yticks(y,[q['label'].replace('8 · inversa del riesgo trimestral','8 · reparto inverso al riesgo') for q in r]);a.invert_yaxis();a.set_xlim(0,2400);a.tick_params(axis='y',length=0);a.grid(axis='x',alpha=.15);a.set_axisbelow(True);a.set_title('2021–2022 · mismo calendario (512 fechas)',loc='left',fontsize=13);a.set_xlabel('Beneficio sobre 10.000 € iniciales · mayor es mejor')
for i,q in enumerate(r):a.text(q['gainEUR']+29,i,f"{fmt(q['finalEUR'])} €\nCaída −{fmt(q['drawdownPct'])}%",va='center',fontsize=9,color='#172b42')
a.legend(handles=[Patch(color=colors[k],label=l) for k,l in [('motor','Motor archivado'),('benchmark','Global fijo'),('hypothesis','Estudios hipotéticos')]],loc='upper right',fontsize=8,frameon=False)
a=axs[1];r=s['initialSignals'];y=np.arange(len(r));a.barh(y-.15,[x['timingScore'] for x in r],height=.28,color='#1f66a9',label='Timing score /100');a.barh(y+.15,[x['initialFundedEUR']/100 for x in r],height=.28,color='#d04461',label='% capital financiado');a.set_yticks(y,[x['label'] for x in r]);a.invert_yaxis();a.set_xlim(0,116);a.grid(axis='x',alpha=.15);a.set_axisbelow(True);a.set_title('Primera elección · 01/01/2021 (no es el ranking del selector)',loc='left',fontsize=12);a.set_xlabel('Puntuación de timing y porcentaje de capital · escalas distintas')
for i,x in enumerate(r):a.text(x['timingScore']+2,i-.15,str(x['timingScore']),va='center',fontsize=9);a.text(x['initialFundedEUR']/100+2,i+.15,fmt(x['initialFundedEUR'])+' €',va='center',fontsize=9)
a.legend(loc='lower right',fontsize=8,frameon=False);a.text(.01,-.21,'EUNL y VWCE tenían timing 90, ESG 80. Sólo ESG recibió capital.\nEl archivo no acredita la clasificación completa que motivó la elección.',transform=a.transAxes,fontsize=9,color='#93385a',va='top')
a=axs[2];r=s['annualRows'];y=np.arange(len(r));a.barh(y,[x['gainEUR'] for x in r],color=[colors[x['kind']] for x in r],height=.63);a.set_yticks(y,[x['label'] for x in r]);a.invert_yaxis();a.set_xlim(0,19000);a.grid(axis='x',alpha=.15);a.set_axisbelow(True);a.set_title('2020–2026 · 10 índices, sólo siete marcas anuales',loc='left',fontsize=13);a.set_xlabel('Beneficio sobre 10.000 € iniciales · sin motor comparable en esta ventana');
for i,x in enumerate(r):a.text(x['gainEUR']+180,i,fmt(x['finalEUR'])+' €',va='center',fontsize=10)
footer=axs[3];footer.axis('off');footer.text(0,0.65,'Simulaciones históricas, no recomendaciones. Rotación/rebalanceo: fricción hipotética de 25 pb/pata,\nno equivalencia fiscal ni ejecución del motor. No hay caída diaria disponible para los diez índices.\nFuente: NAV239, NAV243–246 y archivo exacto del motor. No se ha reejecutado.',fontsize=9,color='#4c617a',transform=footer.transAxes,va='center')
fig.savefig(out/'Custodia_NAV249_comparacion.png',dpi=150,bbox_inches='tight');plt.close(fig)
