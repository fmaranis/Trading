"""Issuer factsheets, exact 30-Nov-2026 comparison; no order or market collection."""
import hashlib,json,pathlib,re,subprocess,sys
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
DIR=pathlib.Path(sys.argv[1])
files={'blackrock-s-kid.pdf':'0f8dce26bf9da1feb4c841321a7313915c9f6390e57f76ab657dac42e3607d53','d-factsheet.pdf':'6ac5ec4e4185fdb74443b4801bcffe3e3bed1a1968ba2f7db5bd7dad5813034d','s-factsheet.pdf':'54bc52f8a91d476217df20b4fb69d16008b17f1e23eac3a92650e34317c253bd','vanguard-factsheet.pdf':'8f5f3f37f3eeeca09cd9a7926d929b6e4e7e8e942e62e2bb9fdfc1464d0d3dd8','vanguard-kid.pdf':'a707196cafebf3643277111557363ee34b7677333cfc8aa665ce7bd14b35e968'}
checks=0
def ck(x,label):
 global checks
 if not x:raise ValueError(label)
 checks+=1
docs={}
for name,sha in files.items():
 p=DIR/name;ck(hashlib.sha256(p.read_bytes()).hexdigest()==sha,name);docs[name]=subprocess.check_output(['pdftotext','-layout',str(p),'-'],text=True)
def br(name,isin):
 s=docs[name];ck('30-Nov-2026' in s and isin in s and 'MSCI World Index Net (EUR)' in s,'identity')
 lines=s.split('CUMULATIVE & ANNUALISED PERFORMANCE',1)[1]
 get=lambda label:[D(x.replace(',','.')) for x in re.findall(r'-?\d+,\d+',next(l for l in lines.splitlines() if l.strip().startswith(label)))]
 f,b=get('Share Class'),get('Benchmark');ck(len(f)>=5 and len(b)>=5,'fixed columns');return f[4],b[4]
s,sb=br('s-factsheet.pdf','IE000ZYRH0Q7');d,db=br('d-factsheet.pdf','IE00BD0NCM55')
v=docs['vanguard-factsheet.pdf'];ck('30 November 2026' in v and 'IE00B03HD191' in v and 'MSCI World Index' in v,'global identity')
lines=v.split('Annualised performance**',1)[1].split('**In this document',1)[0]
def values(label):return [D(x) for x in re.findall(r'(-?\d+\.\d+)%',next(l for l in lines.splitlines() if l.strip().startswith(label)))]
g,gb=values('Fund (Net of expenses)')[3],values('Benchmark')[3]
ck(sb==db==gb==D('15.52'),'identical one-year benchmark rounded')
sk=docs['blackrock-s-kid.pdf'];vk=docs['vanguard-kid.pdf']
for tx,isin,rate,txn in [(sk,'IE000ZYRH0Q7','0.06%','0.01%'),(vk,'IE00B03HD191','0.18%','0.01%')]:
 ck(isin in tx and rate in tx and txn in tx,'KID identity costs')
ck('15 April 2026' in sk and '29/09/2026' in vk,'document dates')
# All reported returns are rounded to 0.01 pp; conservative difference bounds.
rows=[]
for label,a,b in [('S-vs-Global',s,g),('S-vs-D',s,d),('D-vs-Global',d,g),('S-vs-index',s,sb),('Global-vs-index',g,gb)]:
 delta=a-b;lo=delta-D('.01');hi=delta+D('.01')
 ratio=(1+a/100)/(1+b/100)-1
 ck(abs(float(ratio)-float(F(str(a+100))/F(str(b+100))-1))<1e-14,'independent fraction')
 rows.append(dict(pair=label,returnA_pct=str(a),returnB_pct=str(b),difference_pp=str(delta),rounding_bounds_pp=[str(lo),str(hi)],terminal_difference_eur10k=str(delta*100),relative_wealth_pct=str(round(ratio*100,8))))
# Cost-only equal gross return thought experiment, no historic return adjustment.
cg=D('.0019');cs=D('.0007');adv=(1-cs)/(1-cg)
with localcontext() as ctx:
 ctx.prec=40
 oneoff=D('.0025')
 years=(1/(1-oneoff)).ln()/adv.ln()
 ck((1-oneoff)*adv**2<1 and (1-oneoff)*adv**3>1,'25bp break-even bracket')
 ck(abs(float(adv)-float(F(9993,9981)))<1e-14,'fraction fee factor')
 savings=(cg-cs)*10000
print(json.dumps(dict(scope='ISSUER_SAME_INDEX_COST_DIAGNOSTIC_NOT_SELECTION',date='2026-11-30',sources_sha256=files,rows=rows,annual_estimated_cost_pct={'S':'0.07','Global':'0.19'},annual_estimated_saving_eur10k=str(savings),hypothetical_oneoff_pct='0.25',cost_only_break_even_years=str(round(years,6)),checks=checks,broker_public_listed=True,personal_eligibility_verified=False,production_admitted=False),indent=2))
