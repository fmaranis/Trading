import assert from 'node:assert/strict';
import { previewFundFiscalEvidence, type FundFiscalEvidenceInput } from '../src/investment/decision/fundFiscalEvidence';
import type { FundPosition } from '../src/investment/decision/fundPortfolio';
const today='2026-12-26';
const fund: FundPosition={id:'synthetic-1',isin:'IE00B03HD191',name:'Synthetic holding',category:'GLOBAL_EQUITY',
  investedEur:1500,acquisitionDate:'2026-12-01',units:15.375,currentValueEur:1500,transferable:true,broker:'MyInvestor',fiscalBasisReviewRequired:true};
const full: FundFiscalEvidenceInput={statementIsin:'IE00B03HD191',statementDate:'2026-12-24',statementBroker:'MyInvestor',
  confirmed:true,rows:'f1;2022-01-03;10,125;1000,123456\nf2;2023-02-01;5.250;550.000001'};
let checks=0;
function evaluate(patch:Partial<FundFiscalEvidenceInput>={},position:Partial<FundPosition>={},when=today){
  checks++;return previewFundFiscalEvidence({...fund,...position},{...full,...patch},when);
}
const before=JSON.stringify(fund);
const r=evaluate();
assert.equal(r.status,'MATCHED_NOT_VERIFIED');
if(r.status!=='MATCHED_NOT_VERIFIED')throw Error('missing match');
assert.equal(r.reportedFiscalCostEur,'1550,123457');
assert.equal(r.reportedUnits,'15,375');assert.equal(r.registeredUnits,'15,375');
assert.equal(r.earliestFiscalDate,'2022-01-03');assert.equal(r.latestFiscalDate,'2023-02-01');
assert.equal(r.lotCount,2);assert.equal(r.statementDate,'2026-12-24');assert.equal(JSON.stringify(fund),before);
assert(!('fiscalBasisReviewRequired' in r)&&!('order' in r));
assert.equal(evaluate({rows:'f2;2023-02-01;5,250;550,000001\nf1;2022-01-03;10,125;1000,123456'}).status,'MATCHED_NOT_VERIFIED');
assert.equal(evaluate({statementBroker:' myinvestor ',statementIsin:'ie00b03hd191'}).status,'MATCHED_NOT_VERIFIED');
for(const patch of [{confirmed:false},{statementIsin:''},{statementDate:''},{statementBroker:''},{rows:''}])assert.equal(evaluate(patch).status,'INCOMPLETE');
assert.equal(evaluate({statementIsin:'IE00B5456744'}).status,'INVALID');
assert.equal(evaluate({statementBroker:'Another broker'}).status,'INVALID');
assert.equal(evaluate({}, {broker:undefined}).status,'INVALID');
assert.equal(evaluate({}, {fiscalBasisReviewRequired:undefined}).status,'INVALID');
assert.equal(evaluate({}, {id:''}).status,'INVALID');
assert.equal(evaluate({}, {isin:'INVALID'}).status,'INCOMPLETE');
for(const date of ['2026-12-27','2026-02-30','2026-13-01','2026-2-3','0000-01-01'])assert.equal(evaluate({statementDate:date}).status,'INVALID');
assert.equal(evaluate({}, {}, '2026-02-30').status,'INVALID');
for(const line of ['f1;2022-02-30;10,125;1000','f1;2026-12-25;10,125;1000','f1;2022-01-03;0;1000',
  'f1;2022-01-03;-1;1000','f1;2022-01-03;NaN;1000','f1;2022-01-03;1e1;1000','f1;2022-01-03;10,125;0',
  'f1;2022-01-03;10,125;1.000,00','f1;2022-01-03;10,125;1,000.00','f1;2022-01-03;10,125;1e3',
  'f1;2022-01-03;10,125;1000;USD',';2022-01-03;10,125;1000','f1;2022-01-03;10,125500001;1000',
  'f1;2022-01-03;10,125;1000,0000001','f1;2022-01-03;10,125;1000\nF1;2022-02-01;5,250;500'])
  assert.equal(evaluate({rows:line}).status,'INVALID',line);
for(const units of [null,undefined,0,-1,Infinity,NaN,15.375000001])assert.equal(evaluate({}, {units}).status,'INCOMPLETE');
const missing=evaluate({rows:'f1;2022-01-03;10,125;1000'});
assert.equal(missing.status,'UNITS_MISMATCH');
assert.equal(missing.reportedUnits,'10,125');assert.equal(missing.registeredUnits,'15,375');
assert(!('reportedFiscalCostEur' in missing));
assert.equal(evaluate({rows:'f1;2022-01-03;15,37499999;1500'}).status,'UNITS_MISMATCH');
const sameDate=evaluate({rows:'f1;2022-01-03;5;100\nf2;2022-01-03;5;100'}, {units:10});
assert.equal(sameDate.status,'MATCHED_NOT_VERIFIED','Distinct real rows may have identical dates/costs');
assert.equal(evaluate({rows:'f1;2022-01-03;0,00000001;1'}, {units:.00000001}).status,'MATCHED_NOT_VERIFIED');
assert.equal(evaluate({rows:Array.from({length:201},(_,i)=>'f'+i+';2022-01-03;1;1').join('\n')}).status,'INVALID');
assert.equal(evaluate({rows:'x'.repeat(32001)}).status,'INVALID');
assert.equal(evaluate({rows:'a;2022-01-03;1000000000;1000000000\nb;2022-01-03;1;1'}).status,'INVALID');
assert.equal(evaluate({rows:'a;2022-01-03;1;1000000000\nb;2022-01-03;1;1'}).status,'INVALID');
assert.equal(evaluate({rows:'a;2024-02-29;15,375;1500'}).status,'MATCHED_NOT_VERIFIED');
console.log('PASS',checks,'fiscal evidence cases; exact decimal sums, statement/position identity and fail-closed mismatch; no state writes.');
