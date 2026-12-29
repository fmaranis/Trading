import {ORACLE_LIMITS,ORACLE_MAX_EFFORT_EUR} from './coreOracleResearch';

/** Exact envelope of the existing terminal-cent scores on integer €/change.
 * No new route search, no broker/fiscal inference, no recommendations. */
export type EffortBandPointNav123={budget:number;switches:number;finalEur:string;cashCalendarDays:number};
export type EffortBandNav123=EffortBandPointNav123 & {minEffortEur:number;maxEffortEur:number};

const floorDiv=(n:bigint,d:bigint)=>n>=0n?n/d:-((-n+d-1n)/d);
const ceilDiv=(n:bigint,d:bigint)=>-floorDiv(-n,d);
const amount=(x:string)=>BigInt(x.replace('.',''));

export function effortBandsNav123(points:readonly EffortBandPointNav123[]):EffortBandNav123[]{
 if(!Array.isArray(points)||!points.length||points.length>ORACLE_LIMITS.maxSwitches+1||
   points.some((p,i)=>!p||p.budget!==i||!Number.isSafeInteger(p.switches)||p.switches<0||p.switches>p.budget||
     !Number.isSafeInteger(p.cashCalendarDays)||p.cashCalendarDays<0||typeof p.finalEur!=='string'||!/^\d{1,1000}\.\d{2}$/.test(p.finalEur)))throw Error('Frontera de esfuerzo inválida');
 const cents=points.map(p=>amount(p.finalEur)),max=BigInt(ORACLE_MAX_EFFORT_EUR);
 const result:EffortBandNav123[]=[];
 for(const [i,p] of points.entries()){
  let lo=0n,hi=max;
  for(const [j,q] of points.entries()){
   if(i===j)continue;
   const difference=cents[i]-cents[j],slope=100n*BigInt(p.switches-q.switches);
   if(slope===0n){
    if(difference<0n||(difference===0n&&p.budget>q.budget)){hi=-1n;break;}
   }else if(slope>0n){
    // More changes loses equality, so subtract one exact cent.
    const bound=floorDiv(difference-1n,slope);if(bound<hi)hi=bound;
   }else{
    // Fewer changes wins equality.
    const bound=ceilDiv(-difference,-slope);if(bound>lo)lo=bound;
   }
   if(lo>hi)break;
  }
  if(lo<=hi&&hi>=0n&&lo<=max)result.push({budget:p.budget,switches:p.switches,finalEur:p.finalEur,cashCalendarDays:p.cashCalendarDays,minEffortEur:Number(lo),maxEffortEur:Number(hi)});
 }
 result.sort((a,b)=>a.minEffortEur-b.minEffortEur);
 let expected=0;
 for(const b of result){if(b.minEffortEur!==expected||b.maxEffortEur<b.minEffortEur||b.maxEffortEur>ORACLE_MAX_EFFORT_EUR)throw Error('Cobertura de esfuerzo incoherente');expected=b.maxEffortEur+1;}
 if(expected!==ORACLE_MAX_EFFORT_EUR+1)throw Error('Cobertura de esfuerzo incompleta');
 return result;
}
