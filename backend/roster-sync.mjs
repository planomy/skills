import {createHash} from 'node:crypto'
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
// The server's cached reporting arrays are read-only derived data. The weak
// cache follows their lifetime, not that of the roster snapshots.
export function createRosterSync({maxSnapshots=64,maxBytes=4*1024*1024}={}){
 const snapshots=new Map(),progressHashes=new WeakMap()
 let bytes=0
 function split(row){
  const {id,lastDay,rounds,paragraphs,...metadata}=row
  const memo=progressHashes.get(rounds)
  let progress=memo&&memo.paragraphs===paragraphs&&memo.lastDay===lastDay?memo.hash:null
  if(!progress){progress=hash([lastDay,rounds,paragraphs]);progressHashes.set(rounds,{paragraphs,lastDay,hash:progress})}
  // Refreshing the timestamp of an otherwise identical presence ping is not
  // a visible change. The timeout/offline transition still changes metadata.
  const {activity,...rest}=metadata
  const {at,...status}=activity||{}
  return {metadata,progress,meta:hash({...rest,activity:activity?status:null})}
 }
 function capture(roster,groups,scope){
  const entries=roster.map(row=>({row,...split(row)}))
  const version=hash([scope,groups,entries.map(e=>[e.row.uid,e.progress,e.meta])])
  // Retain only fingerprints and IDs, not profile details or progress data.
  // Bound memory even if multiple admins are continuously polling.
  const size=256+entries.length*320
  if(snapshots.has(version)){const prior=snapshots.get(version);snapshots.delete(version);snapshots.set(version,prior)}
  else if(size<=maxBytes&&maxSnapshots>0){
   while(snapshots.size&&(snapshots.size>=maxSnapshots||bytes+size>maxBytes)){
    const oldest=snapshots.keys().next().value;bytes-=snapshots.get(oldest).size;snapshots.delete(oldest)
   }
   snapshots.set(version,{scope,size,keys:new Map(entries.map(e=>[e.row.uid,{progress:e.progress,meta:e.meta}]))});bytes+=size
  }
  return {entries,version}
 }
 function version(roster,groups,scope){return capture(roster,groups,scope).version}
 function update(roster,groups,waiting,{known,delta,scope}){
  // Read the baseline before inserting the current version (which may evict
  // the baseline). Never serve records out of a historic snapshot.
  const prior=typeof known==='string'&&snapshots.get(known)
  const {entries,version}=capture(roster,groups,scope)
  const context={groups,waiting,rosterVersion:version}
  if(known===version)return {...context,unchanged:true}
  if(delta!==true||!prior||prior.scope!==scope)return {...context,roster}
  const rows=[],metadata=[]
  for(const e of entries){
   const old=prior.keys.get(e.row.uid)
   if(!old||old.progress!==e.progress)rows.push(e.row)
   else if(old.meta!==e.meta)metadata.push(e.metadata)
  }
  // The order is authoritative, so additions, removals and name changes
  // preserve the exact positional IDs used by the existing admin UI.
  return {...context,rosterDelta:{base:known,order:entries.map(e=>e.row.uid),rows,metadata}}
 }
 return {version,update}
}
