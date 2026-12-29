/** A user-selected local file; no raw VL bundled, network or persistence.
 * The SHA checks content consistency, not authenticity of declared origin. */
export const CORE_LOCAL_PACKAGE_FORMAT_NAV129='CUSTODIA_CORE_NAV_PACKAGE_V1';
const MAX_BYTES=5_000_000;
const exact=(value:unknown,keys:string[])=>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join('|')!==[...keys].sort().join('|'))throw Error('Paquete VL: campos no reconocidos o ausentes');
 return value as Record<string,unknown>;
};
const hex=(x:ArrayBuffer)=>Array.from(new Uint8Array(x)).map(b=>b.toString(16).padStart(2,'0')).join('');
export async function readLocalCorePackageNav129(file:File,maxFunds:number){
 if(file.size>MAX_BYTES)throw Error('Paquete VL: máximo 5 MB');
 let value:unknown;try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))}catch{throw Error('Paquete VL: JSON UTF-8 no válido')}
 const root=exact(value,['format','files']);
 if(root.format!==CORE_LOCAL_PACKAGE_FORMAT_NAV129||!Array.isArray(root.files)||root.files.length<2||root.files.length>maxFunds)throw Error('Paquete VL: formato V1 y entre 2 y 8 CSV del catálogo');
 const files:File[]=[],labels=new Map<string,string>(),seen=new Set<string>();let total=0;
 for(const raw of root.files){
  const f=exact(raw,['name','sha256','csv','sourceLabel']);
  const isin=typeof f.name==='string'?f.name.match(/^([A-Z0-9]{12})\.csv$/)?.[1]:null;
  if(!isin||seen.has(isin)||typeof f.sha256!=='string'||!/^([a-f0-9]{64})$/.test(f.sha256)||typeof f.csv!=='string'||typeof f.sourceLabel!=='string'||!f.sourceLabel.trim()||f.sourceLabel.length>200)throw Error('Paquete VL: nombre, huella, fuente declarada o identidad duplicada inválidos');
  seen.add(isin);const bytes=new TextEncoder().encode(f.csv);total+=bytes.byteLength;
  if(total>MAX_BYTES)throw Error('Paquete VL: máximo 5 MB de CSV');
  if(hex(await crypto.subtle.digest('SHA-256',bytes))!==f.sha256)throw Error('Paquete VL: SHA-256 no coincide para '+isin);
  files.push(new File([bytes],String(f.name),{type:'text/csv'}));labels.set(isin,f.sourceLabel);
 }
 return {files,labels};
}
