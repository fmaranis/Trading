"""Generate NAV240 mobile-readable chart from exact research result, not a live motor."""
import argparse
import datetime
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.ticker as mt

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('result', type=Path)
    parser.add_argument('output', type=Path)
    args=parser.parse_args()
    r=json.loads(args.result.read_text())
    assert r['motorRunAvailable'] is False
    d=[datetime.date.fromisoformat(x) for x in r['dates']]
    assert len(d)==r['commonDateCount']
    fig,(a,b)=plt.subplots(2,1,figsize=(10,9),gridspec_kw={'height_ratios':[3,1.4]})
    fig.patch.set_facecolor('#f6f8fb')
    colors={'global':'#325b9d','myinvestor':'#c37a21','blend90_10':'#16796c'}
    names={'global':'Core Global actual','myinvestor':'MyInvestor Mundo','blend90_10':'90% Global + 10% Emergentes'}
    for k in colors:
        v=r['curves'][k]
        a.plot(d,v['curveEUR'],color=colors[k],lw=2,label=f"{names[k]} · +{v['returnPct']:.2f}%")
    a.axhline(r['initialEUR'],c='#9aa5b1',lw=.8,ls='--')
    a.set_ylabel('Capital (€)');a.legend(loc='upper left',frameon=False,fontsize=11);a.grid(alpha=.18)
    a.yaxis.set_major_formatter(mt.StrMethodFormatter('{x:,.0f}'))
    fig.suptitle('Custodia | ¿Un core mundial con emergentes?',fontsize=19,fontweight='bold',y=.975)
    a.set_title('10.000 € iniciales · 429 fechas comunes · 02/01/2025–31/08/2026',fontsize=12,loc='left',pad=10)
    ks=list(colors); bars=b.barh([names[k] for k in ks],[r['curves'][k]['drawdownPct'] for k in ks],color=[colors[k] for k in ks],height=.48)
    b.bar_label(bars,labels=[f"−{r['curves'][k]['drawdownPct']:.2f}%" for k in ks],padding=6,fontsize=11)
    b.set_xlim(0,25);b.invert_yaxis();b.set_title('Mayor caída desde máximos (menos es mejor)',loc='left',fontsize=12)
    b.set_xlabel('Caída (%)');b.grid(axis='x',alpha=.18);b.set_axisbelow(True)
    for ax in [a,b]:
        for s in ['top','right']:ax.spines[s].set_visible(False)
    fig.text(.1,.028,'Motor Custodia: no ejecutado en este periodo. Valores liquidativos CNMV + histórico NAV82.\nCarteras estáticas, sin traspasos ni fiscalidad; no equivale a una recomendación.',fontsize=10,color='#475569')
    fig.tight_layout(rect=[.04,.075,.99,.94]);fig.savefig(args.output,dpi=150)

if __name__=='__main__':main()
