"""Generate NAV242 cohort charts, historical not probabilistic."""
import argparse,json,datetime
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
import numpy as np
NAMES={'blend90_10':'90/10 Global + emergentes','acwi_net_index':'MSCI ACWI Net (índice)','acwi_etf':'iShares ACWI (ETF)'}
COLORS={'blend90_10':'#16796c','acwi_net_index':'#8c6200','acwi_etf':'#7b61a8'}
def main():
 a=argparse.ArgumentParser();a.add_argument('result',type=Path);a.add_argument('out',type=Path);a=a.parse_args();a.out.mkdir(parents=True,exist_ok=True)
 r=json.loads(a.result.read_text());assert not r['motorRunAvailable'];wins=r['windows'];keys=list(NAMES)
 fig,axes=plt.subplots(3,1,figsize=(10,10),gridspec_kw={'height_ratios':[1.45,1.35,1.15]});fig.patch.set_facecolor('#f6f8fb')
 labels=[f"{w['months']//12} año{'s' if w['months']>12 else ''}" for w in wins];y=np.arange(3)
 for n,k in enumerate(keys):
  yy=y+(n-1)*.23
  med=[w['summary']['rolling'][k]['medianDeltaEUR'] for w in wins]
  bars=axes[0].barh(yy,med,height=.20,color=COLORS[k],label=NAMES[k])
  axes[0].bar_label(bars,labels=[f'{v:.0f} €' for v in med],padding=4,fontsize=10)
  rates=[100*w['summary']['rolling'][k]['wins']/w['summary']['rolling'][k]['count'] for w in wins]
  bars=axes[1].barh(yy,rates,height=.20,color=COLORS[k]);axes[1].bar_label(bars,labels=[f"{w['summary']['rolling'][k]['wins']}/{w['summary']['rolling'][k]['count']}" for w in wins],padding=4,fontsize=10)
  dd=[w['summary']['rolling'][k]['medianDrawdownDeltaPP'] for w in wins]
  bars=axes[2].barh(yy,dd,height=.20,color=COLORS[k]);axes[2].bar_label(bars,labels=[f'{v:.2f} pp' for v in dd],padding=4,fontsize=10)
 for ax in axes:
  ax.set_yticks(y,labels);ax.invert_yaxis();ax.grid(axis='x',alpha=.18);ax.set_axisbelow(True);ax.axvline(0,color='#94a3b8',lw=.8)
  for s in ['top','right']:ax.spines[s].set_visible(False)
 axes[0].set_xlim(-690,40);axes[0].set_title('Rentabilidad: diferencia mediana frente al Global (más es mejor)',loc='left',fontsize=12)
 axes[1].set_xlim(0,100);axes[1].set_title('Ventanas en las que supera al Global (porcentaje y recuento)',loc='left',fontsize=12);axes[1].set_xlabel('% de ventanas históricas')
 axes[2].set_xlim(-.52,.04);axes[2].set_title('Caída máxima: diferencia mediana frente al Global (menos es mejor)',loc='left',fontsize=12)
 fig.suptitle('Custodia | ¿Cambia el resultado según cuándo entramos?',y=.98,fontsize=17,fontweight='bold')
 fig.legend(loc='upper left',bbox_to_anchor=(.05,.935),ncols=2,frameon=False,fontsize=11)
 fig.text(.055,.025,'10.000 € iniciales · ventanas móviles desde diciembre 2014 hasta diciembre 2026.\nLas ventanas se solapan: no son probabilidades. Motor Custodia no ejecutado en estos cohortes.',fontsize=10,color='#475569')
 fig.tight_layout(rect=[.03,.075,.99,.87]);fig.savefig(a.out/'Custodia_NAV242_resumen.png',dpi=150);plt.close(fig)
 fig,axes=plt.subplots(3,1,figsize=(10,10),sharex=True);fig.patch.set_facecolor('#f6f8fb')
 for ax,w in zip(axes,wins):
  dates=[datetime.date.fromisoformat(x['start']) for x in w['cohorts']]
  for k in keys:
   ax.plot(dates,[x['metrics'][k]['deltaVsGlobalEUR'] for x in w['cohorts']],c=COLORS[k],lw=1.6,label=NAMES[k]);non=[x for x in w['cohorts'] if x['nonoverlap']];ax.scatter([datetime.date.fromisoformat(x['start']) for x in non],[x['metrics'][k]['deltaVsGlobalEUR'] for x in non],color=COLORS[k],s=22,zorder=3)
  ax.axhline(0,color='#64748b',lw=1);ax.grid(alpha=.18);ax.set_ylabel('Diferencia (€)');ax.set_title(f"Plazo {w['months']//12} año(s) · {len(w['cohorts'])} inicios mensuales",loc='left',fontsize=12)
  for s in ['top','right']:ax.spines[s].set_visible(False)
 axes[-1].xaxis.set_major_locator(mdates.YearLocator(2));axes[-1].xaxis.set_major_formatter(mdates.DateFormatter('%Y'));axes[-1].set_xlabel('Fecha de entrada')
 fig.suptitle('¿Cuándo fue mejor incluir todo el mundo?',fontsize=18,fontweight='bold',y=.975);fig.legend(loc='upper left',bbox_to_anchor=(.05,.935),ncols=2,frameon=False,fontsize=11)
 fig.text(.055,.025,'Por encima de 0: supera al core Global. Puntos: bloques sin solapamiento.\nNo se ha simulado un motor nuevo; sin fiscalidad, ni órdenes ni selección a posteriori.',fontsize=10,color='#475569')
 fig.tight_layout(rect=[.03,.075,.99,.87]);fig.savefig(a.out/'Custodia_NAV242_fechas_entrada.png',dpi=150);plt.close(fig)
if __name__=='__main__':main()
