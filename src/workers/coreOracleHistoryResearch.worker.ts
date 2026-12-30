import {inspectFullCoreGlobalEpisodesNav130,inspectStaticCoreAllocationNav137,type OracleImportedDataset} from '../investment/research/coreOracleResearch';
export type CoreOracleHistoryKind='FULL_EPISODES'|'STATIC_ALLOCATION';
export type CoreOracleHistoryRequest={kind:CoreOracleHistoryKind;dataset:OracleImportedDataset;asOf:string};
export type CoreOracleHistoryResponse=
 |{ok:true;kind:'FULL_EPISODES';result:ReturnType<typeof inspectFullCoreGlobalEpisodesNav130>}
 |{ok:true;kind:'STATIC_ALLOCATION';result:ReturnType<typeof inspectStaticCoreAllocationNav137>}
 |{ok:false;kind:CoreOracleHistoryKind;error:string};
const scope=self as unknown as {onmessage:((event:MessageEvent<CoreOracleHistoryRequest>)=>void)|null;postMessage:(value:CoreOracleHistoryResponse)=>void};
scope.onmessage=(event)=>{
 const {kind,dataset,asOf}=event.data;
 // Same research functions, exact arithmetic and coverage. No fetch/persistence.
 if(kind!=='FULL_EPISODES'&&kind!=='STATIC_ALLOCATION')return;
 try {
  if(kind==='FULL_EPISODES')scope.postMessage({ok:true,kind,result:inspectFullCoreGlobalEpisodesNav130(dataset,asOf)});
  else scope.postMessage({ok:true,kind,result:inspectStaticCoreAllocationNav137(dataset,asOf)});
 }catch(error){scope.postMessage({ok:false,kind,error:error instanceof Error?error.message:'No se pudo analizar el histórico'});}
};
