"""Offline release-marker controls; no HTTP, login, market or portfolio."""
import importlib.util,json,os,unittest
from pathlib import Path
src=Path(__file__).with_name('check_custodia_deployment_nav114.py')
spec=importlib.util.spec_from_file_location('release',src);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
sha='a'*40
def fixture():
 return {'health':{'http':200,'fields':{'status':'ok','buildCommitSha':sha,'buildProvenance':'GITHUB_CI_SHA'}},
  'identity':{'http':200,'fields':{'commitSha':sha}},'worker':{'http':200,'markers':{'ENGINE_BOOKED_CASH_V5':True,'REPLAY_AUDIT_VALUATION_UNAVAILABLE':True}},
  'asset0':{'http':200,'markers':{'custodia-historical-audit-storage-v1':True,**{x:True for x in m.CORE_ORACLE_UI_MARKERS}}}}
class Release(unittest.TestCase):
 def test_exact(self):self.assertEqual(m.verdict(fixture(),sha),'EXACT_SHA_AND_MARKERS')
 def test_old(self):
  r=fixture();r['worker']['markers']['ENGINE_BOOKED_CASH_V5']=False;self.assertEqual(m.verdict(r,sha),'LATEST_WORKER_MARKERS_ABSENT')
 def test_ui_missing(self):
  r=fixture();r['asset0']['markers'][m.CORE_ORACLE_UI_MARKERS[0]]=False;self.assertEqual(m.verdict(r,sha),'CORE_ORACLE_UI_MARKERS_ABSENT_OR_PARTIAL')
 def test_historical_capture(self):
  r=fixture();del r['asset0']['markers'][m.CORE_ORACLE_UI_MARKERS[0]];self.assertEqual(m.verdict(r,sha),'CORE_ORACLE_UI_MARKERS_NOT_CHECKED')
 def test_failed_assets(self):
  r=fixture();r['asset0']['http']=503;self.assertEqual(m.core_oracle_ui_status(r),'PUBLIC_MAIN_UNAVAILABLE')
 def test_worker_must_not_substitute(self):
  r=fixture();r['asset0']['markers'][m.CORE_ORACLE_UI_MARKERS[0]]=False;r['worker']['markers'][m.CORE_ORACLE_UI_MARKERS[0]]=True;self.assertEqual(m.core_oracle_ui_status(r),'CORE_ORACLE_UI_MARKERS_ABSENT_OR_PARTIAL')
 def test_unverified_sha(self):
  r=fixture();r['health']['fields']['buildCommitSha']=None;self.assertEqual(m.verdict(r,sha),'MARKERS_PRESENT_SHA_UNVERIFIED_OR_DIFFERENT')
 def test_match_markers(self):
  r={};m.mark(r,'¿Qué ocurrió con el motor en la prueba anterior?'.encode());self.assertTrue(r['markers'][m.CORE_ORACLE_UI_MARKERS[0]]);self.assertFalse(r['markers'][m.CORE_ORACLE_UI_MARKERS[1]])
 def test_live_capture_replayed(self):
  path=os.getenv('NAV183_CAPTURE')
  if not path:self.skipTest('no capture')
  for entry in json.loads(Path(path).read_text()).values():
   r=entry['observations'];self.assertEqual(m.core_oracle_ui_status(r),'CORE_ORACLE_UI_MARKERS_ABSENT_OR_PARTIAL');self.assertEqual(m.verdict(r,sha),'LATEST_WORKER_MARKERS_ABSENT')
if __name__=='__main__':unittest.main()
