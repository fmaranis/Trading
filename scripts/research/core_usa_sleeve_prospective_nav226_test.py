import copy,datetime as dt,json,unittest
from fractions import Fraction as F
from decimal import Decimal as D
from core_usa_sleeve_prospective_nav226 import evaluate,stats,PLAN
NOW=dt.datetime(2030,1,15,tzinfo=dt.timezone.utc)
def fixture(style):
 rows=[];calendar={};g=F(100);u=F(100)
 for year in range(2027,2030):
  d=dt.date(year,1,4 if year==2027 else 1);labels=[]
  while d.year==year:
   if d.weekday()<5:
    labels.append(str(d));i=len(rows)
    # deterministic, independent of any actual price data
    g+=F(-1 if i%7==0 else 1,10)
    u+=F((-1 if i%7==0 else (3 if style=='win' else 0)),10)
    marks={key:dict(isin=key,currency='EUR',status='FINAL',published_at=str(d)+'T20:00:00+00:00',source_sha256='a'*64,nav=str(D(v.numerator)/D(v.denominator))) for key,v in [(PLAN['benchmark'],g),(PLAN['sleeve'],u)]}
    rows.append(dict(date=str(d),marks=marks))
   d+=dt.timedelta(days=1)
  calendar[str(year)]=dict(labels=labels,frozen_at=f'{year-1}-12-01T00:00:00+00:00',source_sha256='b'*64,provenance='OFFICIAL_COMMON_CALENDAR')
 return dict(classification='SYNTHETIC_FIXTURE',calendar=calendar,rows=rows)
class Test(unittest.TestCase):
 def test_win_loss(self):
  win=evaluate(fixture('win'),NOW,True);loss=evaluate(fixture('loss'),NOW,True)
  self.assertTrue(win['passed']);self.assertFalse(loss['passed'])
  for x in (win,loss):self.assertFalse(x['motor_admitted']);self.assertFalse(x['trade_authorized'])
 def test_exact_terminal(self):
  for mode in ('win','loss'):
   x=fixture(mode)
   for bp in (0,25):
    for rows in [x['rows']]+[[r for r in x['rows'] if r['date'].startswith(str(y))] for y in range(2027,2030)]:
     a,b=[PLAN[k] for k in ('benchmark','sleeve')]
     v=lambda r,k:F(r['marks'][k]['nav'])
     g=10000*v(rows[-1],a)/v(rows[0],a)
     u=8000*v(rows[-1],a)/v(rows[0],a)+2000*(1-F(bp,10000))**2*v(rows[-1],b)/v(rows[0],b)
     s=stats(rows,bp);self.assertLess(abs(F(s['terminal_global'])-g),F(1,10**35));self.assertLess(abs(F(s['terminal_candidate'])-u),F(1,10**35))
 def test_data_gates(self):
  x=fixture('win')
  for name,change in [
   ('missing',lambda r:r['rows'].pop()),
   ('duplicate',lambda r:r['rows'].insert(1,r['rows'][0])),
   ('wrong_class',lambda r:r['rows'][0]['marks'][PLAN['sleeve']].update(isin='wrong')),
   ('stale',lambda r:r['rows'][1]['marks'][PLAN['sleeve']].update(published_at='2026-01-01T00:00:00+00:00')),
   ('future',lambda r:r['rows'][1]['marks'][PLAN['sleeve']].update(published_at='2031-01-01T00:00:00+00:00')),
   ('provisional',lambda r:r['rows'][1]['marks'][PLAN['sleeve']].update(status='PROVISIONAL')),
   ('late_calendar',lambda r:r['calendar']['2027'].update(frozen_at='2027-01-05T00:00:00+00:00')),
   ('zero_nav',lambda r:r['rows'][0]['marks'][PLAN['benchmark']].update(nav='0')),
   ('bad_provenance',lambda r:r['calendar']['2027'].update(source_sha256='unknown')),
   ('currency',lambda r:r['rows'][0]['marks'][PLAN['benchmark']].update(currency='USD'))]:
   with self.subTest(name=name):
    r=copy.deepcopy(x);change(r)
    with self.assertRaises(ValueError):evaluate(r,NOW,True)
  with self.assertRaises(ValueError):evaluate(x,dt.datetime(2027,1,2,tzinfo=dt.timezone.utc),True)
  with self.assertRaises(ValueError):evaluate(x,NOW,False)
if __name__=='__main__':unittest.main()
