import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';

const root = process.cwd();
const source = (relativePath: string) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const requireText = (text: string, fragment: string, error: string) => {
  if (!text.includes(fragment)) throw new Error(error);
};
const forbidText = (text: string, fragment: string, error: string) => {
  if (text.includes(fragment)) throw new Error(error);
};

const core = source('src/investment/decision/dynamicHistoricalReplayCore.ts');
const wrapper = source('src/investment/decision/dynamicHistoricalReplay.ts');
const worker = source('src/workers/historicalReplayAudit.worker.ts');
const panel = source('src/components/HistoricalReplayProgressivePanel.tsx');
const controls = source('src/components/ReplayInitialPortfolioControls.tsx');
const rotation = source('src/investment/decision/replayRotationPolicyExperiment.ts');

// Backwards compatibility: old replay remains the default path.
requireText(core, "const simulationMode = input.simulationMode ?? 'CUSTODIA_ENGINE'", 'DEFAULT_REPLAY_MUST_REMAIN_CUSTODIA_ENGINE');
requireText(core, "const initialPortfolioSource: DynamicReplayInitialPortfolioSource = input.initialPortfolio?.source ?? 'ZERO'", 'DEFAULT_REPLAY_MUST_START_FROM_ZERO');
requireText(core, "if (!input.initialPortfolio) return { holdings, cashEur: input.initialCapitalEur, signals: [] }", 'ZERO_MODE_MUST_PRESERVE_OLD_EMPTY_PORTFOLIO_START');

// Initial allocations are state, not a second strategy or fabricated recommendation.
requireText(core, 'seedInitialPortfolio', 'INITIAL_PORTFOLIO_MUST_BE_SEEDED_IN_CANONICAL_CORE');
requireText(core, 'isInitialAllocation: true', 'INITIAL_ALLOCATIONS_MUST_BE_MARKED_EXPLICITLY');
requireText(core, 'Posición de partida definida por el usuario. Es estado inicial del replay, no una compra decidida por Custodia.', 'INITIAL_STATE_SEMANTICS_MISSING');
// The research evaluator is an explicit, per-run override. Inspect real
// syntax rather than obsolete whitespace-sensitive text or comments.
function assertEvaluatorWiring(coreText:string,wrapperText:string,workerText:string,rotationText:string) {
  const parse=(name:string,text:string)=>ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const c=parse('core.ts',coreText),w=parse('wrapper.ts',wrapperText),a=parse('worker.ts',workerText),r=parse('rotation.ts',rotationText);
  const all=(root:ts.Node):ts.Node[]=>{const out:ts.Node[]=[];function visit(n:ts.Node){out.push(n);ts.forEachChild(n,visit)}visit(root);return out};
  const compact=(n:ts.Node|undefined)=>n?.getText().replace(/\s+/g,'')??'';
  const need=(ok:unknown,reason:string)=>assert.ok(ok,reason);
  const only=<T>(values:T[],reason:string):T=>{assert.equal(values.length,1,reason);return values[0]};
  function runBody(sf:ts.SourceFile,cls:string){
    const type=only(all(sf).filter(ts.isClassDeclaration).filter(x=>x.name?.text===cls),cls);
    const method=only(type.members.filter(ts.isMethodDeclaration).filter(x=>compact(x.name)==='run'),'CANONICAL_RUN');
    need(method.modifiers?.some(x=>x.kind===ts.SyntaxKind.StaticKeyword)&&method.body,'CANONICAL_STATIC_RUN');
    need(method.parameters.length===2&&compact(method.parameters[0].name)==='input'&&compact(method.parameters[1].name)==='researchEvaluate'&&method.parameters[1].questionToken&&!method.parameters[1].initializer,'EXPLICIT_OPTIONAL_RESEARCH_HOOK');
    return method.body!;
  }
  const main=runBody(c,'DynamicHistoricalReplayEngine');
  const wrapperBody=runBody(w,'DynamicHistoricalReplayEngine');
  const decl=(root:ts.Node,name:string)=>only(all(root).filter(ts.isVariableDeclaration).filter(x=>compact(x.name)===name),'UNIQUE_DECLARATION_'+name);
  const calls=(root:ts.Node,name:string)=>all(root).filter(ts.isCallExpression).filter(x=>compact(x.expression)===name);
  const resolver=decl(main,'evaluate');
  need(ts.isVariableDeclarationList(resolver.parent)&&(resolver.parent.flags&ts.NodeFlags.Const)!==0,'EVALUATOR_MUST_BE_CONST');
  need(compact(resolver.initializer)==='researchEvaluate??PortfolioDecisionEngine.evaluate.bind(PortfolioDecisionEngine)','CUSTODIA_MODE_MUST_KEEP_EXISTING_PORTFOLIO_DECISION_ENGINE');
  const evaluateCall=only(calls(main,'evaluate'),'EXACTLY_ONE_EVALUATOR_CALL_SITE');
  const pd=decl(main,'portfolioDecision');
  need(pd.initializer===evaluateCall&&evaluateCall.arguments.length===1&&ts.isObjectLiteralExpression(evaluateCall.arguments[0]),'PORTFOLIO_DECISION_MUST_USE_SELECTED_EVALUATOR');
  const args=evaluateCall.arguments[0] as ts.ObjectLiteralExpression;
  const scan=only(args.properties.filter(ts.isPropertyAssignment).filter(x=>compact(x.name)==='scan'),'GATED_SCAN_ARGUMENT');
  need(compact(scan.initializer)==='dateGate.scan','EVALUATOR_MUST_RECEIVE_CANDIDATE_GATE_SCAN');
  const gate=only(calls(main,'PortfolioCandidateGate.apply'),'EXACTLY_ONE_CANDIDATE_GATE_CALL_SITE');
  need(decl(main,'dateGate').initializer===gate&&gate.pos<evaluateCall.pos,'GATE_MUST_PRECEDE_EVALUATOR');
  need(calls(main,'PortfolioDecisionEngine.evaluate').length===0&&calls(main,'researchEvaluate').length===0,'NO_PARALLEL_OR_UNCONDITIONAL_RESEARCH_EVALUATOR');
  const hold=only(main.statements.filter(ts.isIfStatement).filter(x=>compact(x.expression)==="simulationMode==='HOLD_ONLY'"),'HOLD_ONLY_BRANCH');
  need(ts.isBlock(hold.thenStatement)&&ts.isReturnStatement(hold.thenStatement.statements.at(-1)!)&&hold.end<gate.pos&&hold.end<evaluateCall.pos,'HOLD_ONLY_MUST_RETURN_BEFORE_GATE_AND_EVALUATOR');
  need(calls(hold,'evaluate').length===0&&calls(hold,'researchEvaluate').length===0&&calls(hold,'PortfolioCandidateGate.apply').length===0,'HOLD_ONLY_MUST_NOT_EVALUATE');
  const forwarded=only(calls(wrapperBody,'DynamicHistoricalReplayCoreEngine.run'),'ONE_CORE_WRAPPER_CALL');
  need(forwarded.arguments.length===2&&compact(forwarded.arguments[1])==='researchEvaluate'&&ts.isObjectLiteralExpression(forwarded.arguments[0])&&forwarded.arguments[0].properties.some(x=>ts.isSpreadAssignment(x)&&compact(x.expression)==='input'),'WRAPPER_MUST_FORWARD_SAME_INPUT_AND_EXPLICIT_HOOK');
  need(compact(decl(a,'REPLAY_ROTATION_EXPERIMENT').initializer)==="'CORE_ARCHITECTURE_V1'asconst",'WORKER_MUST_KEEP_PRODUCTION_ARCHITECTURE');
  const workerCall=only(calls(a,'runDynamicReplayWithRotationExperiment'),'WORKER_CANONICAL_CALL');
  need(workerCall.arguments.length===2&&compact(workerCall.arguments[1])==='REPLAY_ROTATION_EXPERIMENT','WORKER_MUST_NOT_PASS_RESEARCH_OVERRIDE');
  const observed=workerCall.arguments[0];
  need(ts.isObjectLiteralExpression(observed)&&observed.properties.length===2,'WORKER_ONLY_CANONICAL_INPUT_AND_CAPTURE');
  if(!ts.isObjectLiteralExpression(observed))throw Error('WORKER_INPUT');
  const [spread,capture]=observed.properties;
  need(ts.isSpreadAssignment(spread)&&compact(spread.expression)==='input'&&ts.isPropertyAssignment(capture)&&compact(capture.name)==='researchCashBookCapture'&&compact(capture.initializer)==='valuationCapture','WORKER_ONLY_CANONICAL_INPUT_AND_CAPTURE');
  need(compact(decl(a,'valuationCapture').initializer)==='createReplayCashBookCapture()','WORKER_CAPTURE_MUST_BE_FRESH');
  need(decl(a,'baseline').initializer===workerCall,'WORKER_BASELINE_MUST_USE_CANONICAL_ADAPTER');
  const legacy=only(all(r).filter(ts.isIfStatement).filter(x=>compact(x.expression)==="experiment==='CORE_ARCHITECTURE_V1'&&reentryFundingPolicy==='LEGACY'&&winnerProtectionPolicy==='LEGACY'"),'LEGACY_ARCHITECTURE_ROUTE');
  const canonical=only(calls(legacy,'evaluatePortfolioDecision'),'LEGACY_MUST_USE_SHARED_LIVE_EVALUATOR');
  need(ts.isReturnStatement(canonical.parent)&&compact(canonical.arguments[0])==='evaluationInput','LEGACY_MUST_RETURN_SHARED_LIVE_EVALUATION');
  const scoped=calls(r,'DynamicHistoricalReplayEngine.run').filter(x=>x.arguments.length===2);
  need(only(scoped,'ONE_SCOPED_EVALUATOR_CALL').arguments.map(compact).join(',')==='input,researchEvaluate','ADAPTER_MUST_SCOPE_RESEARCH_HOOK_TO_REPLAY');
  need(compact(decl(r,'reentryFundingPolicy').initializer)==="options.reentryFundingPolicy??'LEGACY'"&&compact(decl(r,'winnerProtectionPolicy').initializer)==="options.winnerProtectionPolicy??'LEGACY'",'LEGACY_DEFAULTS_REQUIRED');
}
assertEvaluatorWiring(core,wrapper,worker,rotation);
// Each mutant must be rejected even if the displaced correct code is
// preserved as a comment. No production code is modified by this test.
const mutants:[string,string,string,string][]=[
 [core.replace('researchEvaluate ?? PortfolioDecisionEngine.evaluate.bind(PortfolioDecisionEngine)','researchEvaluate ?? (() => ({existingPositions:[],contributions:[]}))'),wrapper,worker,rotation],
 [core.replace('const portfolioDecision = evaluate({','const portfolioDecision = PortfolioDecisionEngine.evaluate({'),wrapper,worker,rotation],
 [core.replace('const portfolioDecision = evaluate({','const portfolioDecision = researchEvaluate!({'),wrapper,worker,rotation],
 [core.replace('scan: dateGate.scan,\n        decision: liveDecision','scan: dateScan,\n        decision: liveDecision'),wrapper,worker,rotation],
 [core.replace("if (simulationMode === 'HOLD_ONLY') {","if (simulationMode === 'HOLD_ONLY') { evaluate({} as any);"),wrapper,worker,rotation],
 [core,wrapper.replace('}, researchEvaluate);','});'),worker,rotation],
 [core,wrapper,worker.replace("const REPLAY_ROTATION_EXPERIMENT = 'CORE_ARCHITECTURE_V1'","const REPLAY_ROTATION_EXPERIMENT = 'BASELINE'"),rotation],
 [core,wrapper,worker.replace('researchCashBookCapture: valuationCapture','researchCashBookCapture: valuationCapture, researchDirectSelector: {}'),rotation],
 [core,wrapper,worker.replace('researchCashBookCapture: valuationCapture','researchCashBookCapture: undefined'),rotation],
 [core,wrapper,worker.replace('createReplayCashBookCapture();','previousCapture;'),rotation],
 [core,wrapper,worker,rotation.replace('return evaluatePortfolioDecision(evaluationInput, { gateCounters, architectureCounters, onCoreSelection: recordCoreSelection });','return PortfolioDecisionEngine.evaluate(evaluationInput);')],
 [core,wrapper,worker,rotation.replace("options.winnerProtectionPolicy ?? 'LEGACY'","options.winnerProtectionPolicy ?? 'PHASE5_WINNER_PROTECTION_V2'")],
];
for(const mutant of mutants){
  const originals=[core,wrapper,worker,rotation];
  assert.ok(mutant.some((v,i)=>v!==originals[i]),'MUTANT_MUST_CHANGE_CODE');
  assert.throws(()=>assertEvaluatorWiring(...mutant),'MUTANT_MUST_BE_REJECTED');
}
console.log('Canonical replay evaluator AST guard: '+mutants.length+' mutants rejected');
requireText(core, 'PortfolioCandidateGate.apply', 'CUSTODIA_MODE_MUST_KEEP_EXISTING_CANDIDATE_GATE');

// HOLD_ONLY is a mode of the same replay core: no decisions, same remunerated cash helpers.
requireText(core, "if (simulationMode === 'HOLD_ONLY')", 'HOLD_ONLY_BRANCH_MISSING');
requireText(core, 'const advanceCashTo = (targetDate: string) =>', 'SHARED_CAUSAL_CASH_ADVANCE_HELPER_MISSING');
requireText(core, 'const accrued = accrueRemuneratedCash(cashEur, cashBenchmarkAnnualPct, lastCashDate, targetDate)', 'SHARED_CASH_ADVANCE_MUST_USE_EXISTING_REMUNERATED_CASH');
requireText(core, 'advanceCashTo(endDate);', 'HOLD_ONLY_MUST_ADVANCE_REMUNERATED_CASH_CAUSALLY_TO_END');
requireText(core, "operationalParity: 'HOLD_ONLY_NO_DECISIONS'", 'HOLD_ONLY_MUST_DECLARE_NO_DECISIONS');
requireText(core, 'decisions: 0', 'HOLD_ONLY_MUST_NOT_RUN_DECISIONS');

// Public wrapper and worker must pass the new options into the SAME DynamicHistoricalReplayEngine.
requireText(wrapper, 'DynamicReplaySimulationMode', 'PUBLIC_REPLAY_MUST_EXPORT_SIMULATION_MODE');
requireText(wrapper, 'DynamicReplayInitialPortfolio', 'PUBLIC_REPLAY_MUST_EXPORT_INITIAL_PORTFOLIO');
requireText(worker, "simulationMode: configuration.simulationMode ?? 'CUSTODIA_ENGINE'", 'WORKER_MUST_FORWARD_SIMULATION_MODE');
requireText(worker, 'initialPortfolio: configuration.initialPortfolio', 'WORKER_MUST_FORWARD_INITIAL_PORTFOLIO');
requireText(worker, 'runDynamicReplayWithRotationExperiment({ ...input, researchCashBookCapture: valuationCapture }, REPLAY_ROTATION_EXPERIMENT)', 'WORKER_MUST_KEEP_EXISTING_CORE_GATE_REPLAY_PATH');
requireText(worker, 'effectiveSeededStartDate', 'SEEDED_REPLAY_MUST_ALIGN_TO_A_REAL_MARKET_SESSION');
requireText(worker, 'requiredIds.every(assetId => datesByAsset.get(assetId)?.has(date))', 'SEEDED_REPLAY_MUST_USE_A_COMMON_SESSION_FOR_ALL_INITIAL_ASSETS');
requireText(worker, "if (!portfolio?.allocations.length) return requestedStartDate", 'ZERO_REPLAY_START_DATE_MUST_NOT_BE_NORMALIZED');

// The feature must live in the existing replay UI, using the existing universe and private portfolio service.
requireText(panel, '<ReplayInitialPortfolioControls', 'INITIAL_PORTFOLIO_CONTROLS_MUST_BE_INSIDE_EXISTING_REPLAY_PANEL');
requireText(panel, "simulationMode: scenario.simulationMode", 'EXISTING_REPLAY_PANEL_MUST_SEND_SIMULATION_MODE');
requireText(panel, 'initialPortfolio: scenarioPortfolio', 'EXISTING_REPLAY_PANEL_MUST_SEND_INITIAL_PORTFOLIO');
requireText(controls, 'EUR_PORTFOLIO_DISCOVERY_UNIVERSE', 'MANUAL_PORTFOLIO_MUST_USE_EXISTING_ASSET_UNIVERSE');
requireText(controls, 'UserPortfolioService.load()', 'CURRENT_PORTFOLIO_MODE_MUST_USE_PRIVATE_CURRENT_PORTFOLIO');
requireText(controls, "<option value=\"ZERO\">", 'ZERO_SOURCE_UI_MISSING');
requireText(controls, "<option value=\"MANUAL\">", 'MANUAL_SOURCE_UI_MISSING');
requireText(controls, "<option value=\"CURRENT_PORTFOLIO\">", 'CURRENT_PORTFOLIO_SOURCE_UI_MISSING');
requireText(controls, "<option value=\"CUSTODIA_ENGINE\">", 'CUSTODIA_ENGINE_UI_MISSING');
requireText(controls, "<option value=\"HOLD_ONLY\">", 'HOLD_ONLY_UI_MISSING');

// Asset selection must keep the existing catalogue dropdown and also support catalogue/open-market lookup.
requireText(controls, '<select value={assetToAdd}', 'EXISTING_ASSET_DROPDOWN_MUST_REMAIN_AVAILABLE');
// The dropdown now deliberately excludes non-EUR instruments, as the
// existing scanner requires. Guard both its canonical source and filter.
function assertEurDropdown(text:string) {
  const sf=ts.createSourceFile('controls.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const elements:ts.JsxElement[]=[];
  function walk(n:ts.Node){if(ts.isJsxElement(n))elements.push(n);ts.forEachChild(n,walk)}
  walk(sf);
  const compact=(n:ts.Node|undefined)=>n?.getText().replace(/\s+/g,'')??'';
  const matches=elements.filter(x=>compact(x.openingElement.tagName)==='select'&&x.openingElement.attributes.properties.some(a=>ts.isJsxAttribute(a)&&compact(a.name)==='value'&&compact(a.initializer)==='{assetToAdd}'));
  assert.equal(matches.length,1,'EXISTING_ASSET_DROPDOWN_MUST_REMAIN_AVAILABLE');
  const expressions=matches[0].children.filter(ts.isJsxExpression).map(x=>x.expression).filter((x):x is ts.Expression=>!!x);
  assert.equal(expressions.length,1,'DROPDOWN_MUST_HAVE_ONE_CANONICAL_SOURCE');
  const map=expressions[0];assert.ok(ts.isCallExpression(map)&&ts.isPropertyAccessExpression(map.expression)&&map.expression.name.text==='map','EXISTING_ASSET_DROPDOWN_MUST_USE_CANONICAL_UNIVERSE');
  assert.equal(compact(map.expression.expression),"EUR_PORTFOLIO_DISCOVERY_UNIVERSE.filter(asset=>asset.currency==='EUR')",'DROPDOWN_MUST_FILTER_EUR_FROM_CANONICAL_UNIVERSE');
  assert.equal(map.arguments.length,1);
  const mapper=map.arguments[0];assert.ok(ts.isArrowFunction(mapper)&&ts.isJsxElement(mapper.body),'DROPDOWN_MUST_RENDER_OPTIONS');
  const option=mapper.body.openingElement;
  assert.equal(compact(option.tagName),'option');
  for(const name of ['key','value'])assert.ok(option.attributes.properties.some(a=>ts.isJsxAttribute(a)&&compact(a.name)===name&&compact(a.initializer)==='{asset.assetId}'),'DROPDOWN_MUST_USE_CANONICAL_ASSET_ID');
}
assertEurDropdown(controls);
for(const mutant of [
  controls.replace("EUR_PORTFOLIO_DISCOVERY_UNIVERSE.filter(asset => asset.currency === 'EUR').map","EUR_PORTFOLIO_DISCOVERY_UNIVERSE.map"),
  controls.replace("EUR_PORTFOLIO_DISCOVERY_UNIVERSE.filter(asset => asset.currency === 'EUR').map","[{assetId:'FAKE'}].map"),
  controls.replace('value={asset.assetId}>{asset.ticker}','value={asset.ticker}>{asset.ticker}')
]){assert.notEqual(mutant,controls);assert.throws(()=>assertEurDropdown(mutant))}
console.log('EUR dropdown AST guard: 3 mutants rejected');
requireText(controls, 'Buscar nombre, ticker o ISIN', 'FREE_ASSET_SEARCH_UI_MISSING');
requireText(controls, 'assetSearchText(asset).includes(query)', 'FREE_ASSET_SEARCH_MUST_FILTER_THE_CATALOGUE');
requireText(controls, 'asset.isin', 'FREE_ASSET_SEARCH_MUST_INCLUDE_ISIN');
requireText(controls, 'asset.name', 'FREE_ASSET_SEARCH_MUST_INCLUDE_NAME');
requireText(controls, 'asset.ticker', 'FREE_ASSET_SEARCH_MUST_INCLUDE_TICKER');
requireText(controls, '/api/alerts/asset-discovery/search', 'OPEN_MARKET_SEARCH_MUST_REMAIN_IN_EXISTING_CONTROLS');

// Prevent an obvious future architecture regression: no independent replay engine in the controls.
forbidText(controls, 'class Replay', 'CONTROLS_MUST_NOT_DEFINE_A_SECOND_REPLAY_ENGINE');
forbidText(controls, 'PortfolioDecisionEngine.evaluate', 'CONTROLS_MUST_NOT_IMPLEMENT_FINANCIAL_POLICY');

console.log('PASS replayInitialPortfolioModes.unit');
