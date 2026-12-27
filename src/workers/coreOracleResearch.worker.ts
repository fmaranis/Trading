import {runCoreOracleResearch,type OracleRequest} from '../investment/research/coreOracleResearch';
const scope=self as unknown as {onmessage:((event:MessageEvent)=>void)|null;postMessage:(value:unknown)=>void};
scope.onmessage=(event:MessageEvent)=>{
  try {
    const data=event.data as {dataset:unknown;request:OracleRequest};
    scope.postMessage({ok:true,result:runCoreOracleResearch(data.dataset,data.request)});
  } catch(error) {
    scope.postMessage({ok:false,error:error instanceof Error?error.message:'No se pudo calcular la investigación'});
  }
};
