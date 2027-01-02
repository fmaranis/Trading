"""Public documentary eligibility, never personal fiscal qualification or an order."""
import hashlib, json, re, subprocess, sys
from pathlib import Path
from datetime import date
ROOT=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
ISINS=['IE00B03HD191','IE0032126645','IE0007987708','IE0008248803','IE0007286036','IE0031786696','IE00B5456744','IE00BKV0W243']
NOW=date(2027,1,2)
checks=0
def check(x):
    global checks
    assert x
    checks+=1
def extract(p, flag):
    return subprocess.check_output(['pdftotext',flag,str(p),'-'],text=True)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def rows(pdf):
    txt=extract(pdf,'-layout')
    result=[]
    for page,block in enumerate(txt.split('\f'),1):
        for m in re.finditer(r'(?m)^([A-Z][A-Z0-9 .+\-]+?)\s{2,}(\d\d/\d\d/\d{4})\s+([\d.]+)\s+([\d.]+,\d\d)\s*\n((?:(?![A-Z].*\d\d/\d\d/\d{4})[A-Z][A-Z0-9 .+\-]*\n)*)',block):
            name=' '.join((m[1]+' '+m[5]).split())
            result.append((name,m[2],int(m[3].replace('.','')),m[4],page))
    return result
pdfs=[ROOT/'cnmv.pdf',ROOT/'cnmv2025.pdf']
r26,r25=map(rows,pdfs)
out=[]
for isin in ISINS:
    p=ROOT/(isin.lower()+'.pdf')
    txt=extract(p,'-layout')
    m=re.search(r'Product: (Vanguard .+?) \(the "Fund"\) - EUR Accumulation Shares\s*\n'+isin,txt)
    check(m is not None)
    label=m[1].upper()+' EUR ACC'
    matches=[[r for r in rr if r[0]==label] for rr in (r26,r25)]
    assert all(len(x)==1 for x in matches), (label,matches); check(True)
    a,b=matches[0][0],matches[1][0]
    check(a[1]=='31/05/2026' and b[1]=='30/04/2025')
    check(a[2]>500 and b[2]>500)
    # Independent raw extraction: exact name followed by date and number.
    for file,row in zip(pdfs,(a,b)):
        raw=' '.join(extract(file,'-raw').split())
        check((row[0]+' '+row[1]+' '+format(row[2],',').replace(',','.')+' '+row[3]) in raw)
    out.append(dict(isin=isin,class_label=label,kid_sha256=sha(p),current_reported_shareholders=a[2],current_reported_assets=a[3],current_page=a[4],prior_reported_shareholders=b[2],prior_reported_assets=b[3],prior_page=b[4],count_condition='REPORTED_ABOVE_500',personal_transfer='UNVERIFIED'))
bond=[r for r in r26 if r[0].startswith('VANGUARD EMERGING MARKETS BOND FUND')]
em=next(x for x in out if x['isin']=='IE0031786696')
check(len(bond)>0)
check(all(r[2:4]==(em['current_reported_shareholders'],em['current_reported_assets']) for r in bond))
em['count_condition']='REPORTED_ABOVE_500_DUPLICATE_OTHER_SUBFUND_REQUIRES_CONFIRMATION'
check(date(2026,7,1)<=NOW<date(2027,5,31))
check(date(2026,4,30)<date(2026,7,1))
check(len({x['isin'] for x in out})==8)
result={'scope':'PUBLIC_EVIDENCE_NOT_PERSONAL_TAX_ADVICE','as_of':str(NOW),'cnmv_registry':1331,'cnmv_report_registration':315869,'date_published':'2026-07-01','reference_date':'2026-05-31','maximum_validity_reference_anniversary':'2027-05-31','cnmv_2026_sha256':sha(pdfs[0]),'cnmv_2025_sha256':sha(pdfs[1]),'classes':out,'unverified':['personal tax residence and eligibility','exact distributor account and classes','ownership in prior 12 months and documentation','transfer continuity without proceeds made available','transaction receipt and costs','potential duplicate reported EM bond/stock counts and assets'],'checks':checks,'activation':False}
print(json.dumps(result,ensure_ascii=False,indent=2))
