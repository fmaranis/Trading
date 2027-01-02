"""Reproducible NAV241 charts; no music/image quotas, historical only."""
import argparse,datetime,json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
from matplotlib.ticker import FuncFormatter
NAMES={'global':'Core Global','blend90_10':'90/10 Global + emergentes','acwi_net_index':'MSCI ACWI Net (índice)','acwi_etf':'iShares ACWI (ETF)','myinvestor':'MyInvestor Mundo','motor_archive':'Motor Custodia (archivo)'}
COLORS={'global':'#325b9d','blend90_10':'#16796c','acwi_net_index':'#8c6200','acwi_etf':'#7b61a8','myinvestor':'#c37a21','motor_archive':'#c23840'}
TITLE={'extended':'¿Compensa incluir emergentes a largo plazo?','replay2021_22':'Motor Custodia frente al core y ACWI','myinvestor_policy':'Comparación desde el cambio de política','stress2020':'Desde junio de 2020'}
def fmt(v):return f'{v:,.0f}'.replace(',','.')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('result',type=Path);ap.add_argument('out',type=Path);a=ap.parse_args();a.out.mkdir(exist_ok=True,parents=True)
 r=json.loads(a.result.read_text());assert not r['motorRerun'] and not r['productionAdmitted']
 for w in r['windows']:
  if w['window']=='stress2020':continue
  key=w['window'];d=[datetime.date.fromisoformat(x) for x in w['dates']]
  fig,(ax,bx)=plt.subplots(2,1,figsize=(10,8.5),gridspec_kw={'height_ratios':[2.9,1.3]});fig.patch.set_facecolor('#f6f8fb')
  order=[k for k in NAMES if k in w['metrics']]
  for k in order:
   v=w['metrics'][k];ax.plot(d,v['curveEUR'],color=COLORS[k],lw=2.1 if k in ['global','motor_archive'] else 1.55,ls='--' if k=='acwi_net_index' else '-',label=f"{NAMES[k]} · {fmt(v['endEUR'])} €")
  ax.grid(alpha=.18);ax.axhline(10000,c='#9aa5b1',lw=.8,ls=':');ax.set_ylabel('Capital (€)');ax.yaxis.set_major_formatter(FuncFormatter(lambda x,pos:fmt(x)));fig.legend(loc='upper left',bbox_to_anchor=(.055,.90),frameon=False,fontsize=10,ncols=2,columnspacing=1.2)
  ax.xaxis.set_major_locator(mdates.AutoDateLocator(minticks=4,maxticks=7));ax.xaxis.set_major_formatter(mdates.ConciseDateFormatter(ax.xaxis.get_major_locator()))
  fig.suptitle(TITLE[key],fontsize=18,fontweight='bold',y=.975)
  fig.text(.06,.925,f"10.000 € iniciales · {w['commonDates']} fechas comunes · {d[0].strftime('%d/%m/%Y')}–{d[-1].strftime('%d/%m/%Y')}",fontsize=11,color='#334155')
  bars=bx.barh([NAMES[k] for k in order],[w['metrics'][k]['drawdownPct'] for k in order],color=[COLORS[k] for k in order],height=.48)
  bx.bar_label(bars,labels=[f"−{w['metrics'][k]['drawdownPct']:.2f}%" for k in order],padding=6,fontsize=11);bx.invert_yaxis();bx.set_xlim(0,max(w['metrics'][k]['drawdownPct'] for k in order)*1.25);bx.set_xlabel('Caída (%)');bx.set_title('Mayor caída desde máximos (menos es mejor)',loc='left',fontsize=12);bx.grid(axis='x',alpha=.18);bx.set_axisbelow(True)
  for axes in [ax,bx]:
   for spine in ['top','right']:axes.spines[spine].set_visible(False)
  note='Motor: replay archivado, no ejecutado de nuevo. Universo/fiscalidad distintos.' if key=='replay2021_22' else 'Motor Custodia: no ejecutado en este periodo.'
  fig.text(.055,.025,note+'\nACWI Net y ETF en EUR con tipos BCE de la misma fecha. Sin fiscalidad, órdenes ni recomendación.',fontsize=10,color='#475569')
  fig.tight_layout(rect=[.03,.075,.99,.80]);fig.savefig(a.out/('Custodia_NAV241_'+key+'.png'),dpi=150);plt.close(fig)
if __name__=='__main__':main()
