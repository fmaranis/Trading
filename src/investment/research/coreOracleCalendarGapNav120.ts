/** Descriptive diagnostic of a preselected shared-label route only.
 * No acquisition, alternate valuation, optimization or book changes.
 * A label in the declared input is NOT its publication/acceptance time. */
const dayMs=86400000;
const day=(d:string)=>Date.parse(d+'T00:00:00Z');
const iso=(t:number)=>new Date(t).toISOString().slice(0,10);
export type CalendarTransferGapNav120={
 sourceIsin:string;destinationIsin:string;exitLabel:string;minimumEntryDate:string;commonEntryLabel:string;
 destinationFirstLabel:string|null;commonCashDays:number;destinationLabelDays:number|null;extraCommonDays:number|null;
 status:'EARLIER_DESTINATION_LABEL'|'SAME_LABEL'|'DESTINATION_LABEL_NOT_VERIFIED';
};
export function calendarTransferGapNav120(
 sourceIsin:string,destinationIsin:string,exitLabel:string,commonEntryLabel:string,delayDays:number,destinationLabels:readonly string[],
):CalendarTransferGapNav120{
 const exit=day(exitLabel),common=day(commonEntryLabel),minimum=exit+delayDays*dayMs;
 if(!Number.isSafeInteger(delayDays)||delayDays<0||!Number.isFinite(exit)||!Number.isFinite(common)||common<minimum||
    iso(exit)!==exitLabel||iso(common)!==commonEntryLabel||sourceIsin===destinationIsin)throw Error('Fechas incompatibles en contraste de VL de destino');
 const minimumEntryDate=iso(minimum),commonCashDays=(common-exit)/dayMs;
 // Input admitted by the same strict CSV parser. If the destination label
 // at the actual shared entry is absent, do not infer a comparison.
 const base={sourceIsin,destinationIsin,exitLabel,minimumEntryDate,commonEntryLabel,commonCashDays};
 if(!destinationLabels.includes(commonEntryLabel))return {...base,destinationFirstLabel:null,destinationLabelDays:null,extraCommonDays:null,status:'DESTINATION_LABEL_NOT_VERIFIED'};
 const first=destinationLabels.filter(d=>d>=minimumEntryDate&&d<=commonEntryLabel).sort()[0];
 if(!first||!Number.isFinite(day(first))||iso(day(first))!==first)return {...base,destinationFirstLabel:null,destinationLabelDays:null,extraCommonDays:null,status:'DESTINATION_LABEL_NOT_VERIFIED'};
 const destinationLabelDays=(day(first)-exit)/dayMs,extraCommonDays=(common-day(first))/dayMs;
 return {...base,destinationFirstLabel:first,destinationLabelDays,extraCommonDays,status:extraCommonDays>0?'EARLIER_DESTINATION_LABEL':'SAME_LABEL'};
}
export function summarizeCalendarTransferGapsNav120(rows:readonly CalendarTransferGapNav120[]){
 const comparable=rows.filter(x=>x.extraCommonDays!==null);
 return {transfers:rows.length,earlier:rows.filter(x=>x.status==='EARLIER_DESTINATION_LABEL').length,
  unavailable:rows.length-comparable.length,commonCashDays:rows.reduce((s,x)=>s+x.commonCashDays,0),
  comparableCommonCashDays:comparable.reduce((s,x)=>s+x.commonCashDays,0),
  comparableDestinationLabelDays:comparable.reduce((s,x)=>s+x.destinationLabelDays!,0),
  extraCommonDays:comparable.reduce((s,x)=>s+x.extraCommonDays!,0)};
}
