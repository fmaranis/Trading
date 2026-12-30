"""Read-only public release check. No login, alerts, portfolio or order API.
Run python scripts/check_custodia_deployment_nav114.py [expected-main-sha].
Optional --evidence-dir re-evaluates previously captured reports offline."""
import argparse, concurrent.futures, hashlib, json, re
from pathlib import Path
from urllib.parse import urljoin,urlsplit
from urllib.request import Request,urlopen
BASES={'public':'https://custodia-trading.ai.studio','run':'https://custodia-gestor-de-inversi-n-conservadora-paper-t-66544674511.us-west1.run.app'}
CORE_ORACLE_UI_MARKERS=['¿Qué ocurrió con el motor en la prueba anterior?','Cancelar lectura']
MARKERS=['ENGINE_BOOKED_CASH_V5','custodia-historical-audit-storage-v1','La prueba guardada cambió en otra pestaña','REPLAY_AUDIT_VALUATION_UNAVAILABLE','historicalReplayAudit.worker','CORE_ARCHITECTURE_V1']+CORE_ORACLE_UI_MARKERS
def request(url):
 try:
  with urlopen(Request(url,headers={'User-Agent':'Custodia-read-only-validation','Cache-Control':'no-cache'}),timeout=15) as r:
   b=r.read(8_000_001)
   if len(b)>8_000_000:raise ValueError('public asset too large')
   return {'http':r.status,'contentType':r.headers.get('Content-Type'),'url':r.geturl(),'cacheControl':r.headers.get('Cache-Control'),'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)},b
 except Exception as e:return {'error':str(e)},b''
def mark(s,b):s['markers']={k:k.encode() in b for k in MARKERS}
def check(base):
 out={}
 for name,path in [('health','/api/health'),('root','/'),('identity','/build-identity.json')]:
  s,b=request(base+path);out[name]=s
  if s.get('http')!=200:continue
  if name!='root':
   try:
    data=json.loads(b);s['fields']={x:data.get(x) for x in ['status','timestamp','buildCommitSha','buildProvenance','commitSha','provenance','builtAtUtc'] if x in data}
   except (ValueError,TypeError):s['notJson']=True
   continue
  assets=re.findall(r'<script[^>]+src=["\']([^"\']+)["\']',b.decode(errors='replace'));s['scripts']=assets
  for i,x in enumerate(assets):
   u=urljoin(base,x)
   if urlsplit(u).netloc!=urlsplit(base).netloc:continue
   a,script=request(u);out['asset'+str(i)]=a
   if a.get('http')!=200:continue
   mark(a,script)
   for w in set(re.findall(rb'[/a-zA-Z0-9._-]*historicalReplayAudit\.worker-[a-zA-Z0-9_-]+\.js',script)):
    wu=urljoin(base,w.decode())
    if urlsplit(wu).netloc!=urlsplit(base).netloc:continue
    ww,body=request(wu);out['worker']=ww
    if ww.get('http')==200:mark(ww,body)
 return out
def core_oracle_ui_status(report):
 assets=[v for k,v in report.items() if k.startswith('asset') and v.get('http')==200]
 if not assets:return 'PUBLIC_MAIN_UNAVAILABLE'
 found={m:any(a.get('markers',{}).get(m) is True for a in assets) for m in CORE_ORACLE_UI_MARKERS}
 if all(found.values()):return 'CORE_ORACLE_UI_MARKERS_PRESENT'
 if all(any(m in a.get('markers',{}) for a in assets) for m in CORE_ORACLE_UI_MARKERS):return 'CORE_ORACLE_UI_MARKERS_ABSENT_OR_PARTIAL'
 return 'CORE_ORACLE_UI_MARKERS_NOT_CHECKED'
def verdict(report,expected=None):
 health=report.get('health',{});worker=report.get('worker',{})
 if health.get('http')!=200 or health.get('fields',{}).get('status')!='ok' or worker.get('http')!=200:return 'UNAVAILABLE_OR_UNVERIFIED_WORKER'
 wm=worker.get('markers',{})
 if not wm.get('ENGINE_BOOKED_CASH_V5') or not wm.get('REPLAY_AUDIT_VALUATION_UNAVAILABLE'):return 'LATEST_WORKER_MARKERS_ABSENT'
 assets=[v for k,v in report.items() if k.startswith('asset') and v.get('http')==200]
 if not any(x.get('markers',{}).get('custodia-historical-audit-storage-v1') for x in assets):return 'LATEST_STORAGE_MARKER_NOT_OBSERVED'
 ui=core_oracle_ui_status(report)
 if ui!='CORE_ORACLE_UI_MARKERS_PRESENT':return ui
 sha=health.get('fields',{}).get('buildCommitSha');prov=health.get('fields',{}).get('buildProvenance')
 identity=report.get('identity',{}).get('fields',{})
 return 'EXACT_SHA_AND_MARKERS' if expected and sha==expected and identity.get('commitSha')==expected and prov in ['GITHUB_CI_SHA','CLEAN_GIT_HEAD'] else 'MARKERS_PRESENT_SHA_UNVERIFIED_OR_DIFFERENT'
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('expected',nargs='?');p.add_argument('--evidence-dir',type=Path);args=p.parse_args()
 if args.expected and not re.fullmatch('[a-f0-9]{40}',args.expected):p.error('expected 40-character commit sha')
 if args.evidence_dir:reports={k:json.loads((args.evidence_dir/(k+'.json')).read_text()) for k in BASES}
 else:
  with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:reports=dict(zip(BASES,ex.map(check,BASES.values())))
 result={k:{'verdict':verdict(v,args.expected),'coreOracleUiStatus':core_oracle_ui_status(v),'observations':v} for k,v in reports.items()}
 print(json.dumps(result,ensure_ascii=False,indent=2));raise SystemExit(0 if all(v['verdict']=='EXACT_SHA_AND_MARKERS' for v in result.values()) else 1)
