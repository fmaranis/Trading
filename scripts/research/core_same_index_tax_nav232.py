"""Reproducible public documentary screen; not authorization or tax determination."""
import pathlib,hashlib,subprocess,re,json,datetime as dt,sys,unicodedata
from decimal import Decimal as D
from html.parser import HTMLParser
base=pathlib.Path(sys.argv[1]); prior=pathlib.Path(sys.argv[2])
pins={'br-prospectus.pdf':'bfeeb34caa7b9606e60a88f4380e5901c77e1ef8efbb113bff8c4d56bbb6de65','br-registry.html':'e57fe352fcd3901c41e6501a9eb43261ca7bb839adcfb4102e1c4e2f640c7e85','fi-registry.html':'d9aa908f4831d0224342bf8f537e95ed11e9538a779e58b526f21343559db6f0','br-distributors.html':'2140c4edc2dd16825c9d8ed095e4d8ff66cf15f79f14f633ca62541a609f452e','fi-distributors.html':'856fabd2e356c40fe6baf238fd0089759506d231184d29ec847ce6674628ca34','fi-notices.html':'39693ac8958af22c02f2ce2c3e9bd6999fc02665944a91823352ccdf08ed6a00','fidelity-2026.pdf':'ddd948634248f4f68a0a6d992289b3020bf995b6209c97b9984a9eef34af60ae','fidelity-2025.pdf':'93ba69a3c4b0a73c8c054d8364f5d6ba9fbc6757a8664d6135668ebc0f2625b5','br-d-kid.pdf':'0a27bb239622698dca5eb46737b3e5abecafc0f53beb5454d5af864408364a5d','fi-kid-r4.pdf':'40f316255fcbd968d5a8e261aaa59ce7686982df8e835992e5dcd96d75385fe3','blackrock-s-kid.pdf':'0f8dce26bf9da1feb4c841321a7313915c9f6390e57f76ab657dac42e3607d53','vanguard-kid.pdf':'a707196cafebf3643277111557363ee34b7677333cfc8aa665ce7bd14b35e968'}
checks=0
def ck(v,m):
 global checks
 if not v:raise ValueError(m)
 checks+=1
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.data=[]
 def handle_data(self,d):self.data.append(d)
def norm(s):return ' '.join(unicodedata.normalize('NFKC',s).split())
docs={}
for name,sha in pins.items():
 p=(prior if name in ['blackrock-s-kid.pdf','vanguard-kid.pdf'] else base)/name
 ck(hashlib.sha256(p.read_bytes()).hexdigest()==sha,name)
 if name.endswith('.pdf'):docs[name]=subprocess.check_output(['pdftotext','-layout',str(p),'-'],text=True)
 else:h=Parser();h.feed(p.read_text());docs[name]=norm(' '.join(h.data))
ck('1504 09/09/2016 FONDO IRLANDA' in docs['br-registry.html'],'BR registry')
ck('1709 04/05/2018 SICAV IRLANDA' in docs['fi-registry.html'],'FI registry')
for x in ['br','fi']:
 d=docs[x+'-distributors.html'];ck('BANCO INVERSIS, S.A.' in d and 'MYINVESTOR BANCO, S.A.' in d,x+' distributors')
ck('structured as a unit trust' in norm(docs['br-prospectus.pdf']) and 'iShares Developed World Index Fund (IE)' in docs['br-prospectus.pdf'],'BR unit trust')
for file,isin in [('blackrock-s-kid.pdf','IE000ZYRH0Q7'),('br-d-kid.pdf','IE00BD0NCM55')]:
 d=norm(docs[file]);ck(isin in d and 'umbrella unit trust' in d and 'BlackRock Index Selection Fund' in d and '15 April 2026' in d,'unit class '+isin)
def count_row(file):
 d=docs[file];ck('BANCO INVERSIS, S.A.' in d and 'número 1709' in d,'designated distributor')
 rows=re.findall(r'FIDELITY UCITS II ICAV - FIDELITY MSCI\s+(\d\d/\d\d/\d{4})\s+([\d.]+)\s+([\d.,]+)\s+WORLD INDEX FUND (P EURO ACC|P EURO HEDGED ACC|P USD ACC)',d)
 ck(len(rows)==3 and len(set(tuple(x[:3]) for x in rows))==1,'one compartment repeated class rows')
 r=next(x for x in rows if x[3]=='P EURO ACC');return dict(reference=dt.datetime.strptime(r[0],'%d/%m/%Y').date(),count=int(r[1].replace('.','')),nav_eur=r[2])
a=count_row('fidelity-2026.pdf');b=count_row('fidelity-2025.pdf')
ck(a['count']==129362 and b['count']==9700,'counts')
ck('hasta 02/01/2027' in docs['fi-notices.html'] and re.search(r'26/03/2026.*?314887.*?29/01/2025.*?310754',docs['fi-notices.html']),'latest publication and prior')
def status(ref,pub,query,count):
 end=ref.replace(year=ref.year+1)
 return 'COUNT_DOCUMENT_CURRENT' if pub<=query<=end and count>500 else 'COUNT_DOCUMENT_NOT_CURRENT_OR_INSUFFICIENT'
today=dt.date(2027,1,2);pub=dt.date(2026,3,26);prevpub=dt.date(2025,1,29)
for record,publication in [(a,pub),(b,prevpub)]:
 ref=record['reference'];end=ref.replace(year=ref.year+1);record.update(published=publication.isoformat(),valid_until_max=end.isoformat(),reference=ref.isoformat(),status_today=status(ref,publication,today,record['count']))
 ck(status(ref,publication,end,record['count'])=='COUNT_DOCUMENT_CURRENT','expiry boundary')
 ck(status(ref,publication,end+dt.timedelta(days=1),record['count'])!='COUNT_DOCUMENT_CURRENT','expired boundary')
 ck(status(ref,publication,publication-dt.timedelta(days=1),record['count'])!='COUNT_DOCUMENT_CURRENT','no backfill')
 ck(status(ref,publication,end,500)!='COUNT_DOCUMENT_CURRENT','strict threshold')
# KID Fidelity rounding of percentages versus amounts on same €10k example.
f=norm(docs['fi-kid-r4.pdf']);ck('IE00BYX5NX33' in f and '30-04-2026' in f and 'Fidelity UCITS II ICAV' in f,'Fidelity KID')
ck(re.search(r'0\.1% del valor de su inversión al año.*?12 EUR',f) is not None and re.search(r'0\.0% del valor de su inversión al año.*?2 EUR',f) is not None and 'EUR 10 000' in f,'Fidelity rounded percentage and euro amounts')
for file,fees in [('blackrock-s-kid.pdf',('0.06%','0.01%')),('br-d-kid.pdf',('0.12%','0.01%')),('vanguard-kid.pdf',('0.18%','0.01%'))]:
 ck(all(x in docs[file] for x in fees),'KID cost')
costs={'S':D(7),'D':D(13),'Fidelity':D(14),'Global':D(19)}
print(json.dumps(dict(scope='PUBLIC_DOCUMENTARY_SCREEN_NOT_TRANSACTION_OR_TAX_ADVICE',as_of=today.isoformat(),sources_sha256=pins,BlackRock={'cnmv':1504,'legal_form':'FONDO_UNIT_TRUST','share_classes':['IE000ZYRH0Q7','IE00BD0NCM55'],'societary_500_count_condition':'NOT_APPLICABLE_TO_FUND_FORM_UNDER_ART94_1A_1','registered_distributors_public':['MYINVESTOR BANCO, S.A.','BANCO INVERSIS, S.A.'],'individual_execution_verified':False},Fidelity={'cnmv':1709,'legal_form':'SICAV','share_class':'IE00BYX5NX33','latest_count_notice_314887':a,'previous_310754':b,'individual_execution_verified':False,'count_document_current_today':False},illustrative_KID_eur_per_10000={k:str(v) for k,v in costs.items()},illustrative_KID_savings_vs_Global_eur={k:str(costs['Global']-v) for k,v in costs.items()},no_personal_ownership_proof=True,no_order=True,production_admitted=False,checks=checks),indent=2))
