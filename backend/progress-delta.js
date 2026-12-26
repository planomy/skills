// A versioned, revision-bound transport format. The full canonical state stays
// on the server; this only sends changes to it, not the student's entire log.
const progressDelta = (() => {
 const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v)
 const safe = k => typeof k === 'string' && !['__proto__','prototype','constructor'].includes(k)
 const validRoot = s => plain(s) && plain(s.levels) && Number.isInteger(s.practiceBand)
 const equal = (a,b) => a === b || JSON.stringify(a) === JSON.stringify(b)
 const MAX_OPS=10000
 function encode(base,next){
  if(!validRoot(base)||!validRoot(next))return null
  const ops=[]
  function walk(a,b,path){
   if(a===b)return
   if(Array.isArray(a)&&Array.isArray(b)&&b.length>=a.length){
    for(let i=0;i<a.length;i++)if(!equal(a[i],b[i]))walk(a[i],b[i],[...path,String(i)])
    for(let i=a.length;i<b.length;i++)ops.push([[...path,String(i)],b[i]])
   }else if(plain(a)&&plain(b)){
    for(const k of Object.keys(a))if(!Object.hasOwn(b,k))ops.push([[...path,k]])
    for(const k of Object.keys(b))if(!Object.hasOwn(a,k))ops.push([[...path,k],b[k]]);else walk(a[k],b[k],[...path,k])
   }else if(!equal(a,b))ops.push([path,b])
  }
  walk(base.practiceBand,next.practiceBand,['practiceBand'])
  walk(base.levels,next.levels,['levels'])
  if(ops.length>MAX_OPS||ops.some(([p])=>p.length>10||!p.every(safe)))return null
  return {v:1,ops}
 }
 function apply(base,delta){
  function required(ok){if(!ok)throw Object.assign(Error('Invalid progress changes. Reload scribblab.'),{status:400,code:'invalid_progress_delta'})}
  required(validRoot(base)&&plain(delta)&&delta.v===1&&Array.isArray(delta.ops)&&delta.ops.length<=MAX_OPS)
  const state=JSON.parse(JSON.stringify(base))
  for(const op of delta.ops){
   required(Array.isArray(op)&&(op.length===1||op.length===2))
   const [path,value]=op
   required(Array.isArray(path)&&path.length>=1&&path.length<=10&&path.every(safe)&&['levels','practiceBand'].includes(path[0]))
   let parent=state
   for(const key of path.slice(0,-1)){
    required((plain(parent)||Array.isArray(parent))&&Object.hasOwn(parent,key))
    parent=parent[key]
   }
   const last=path.at(-1)
   if(Array.isArray(parent)){
    required(op.length===2&&/^(0|[1-9]\d*)$/.test(last)&&Number(last)<=parent.length)
    parent[Number(last)]=value
   }else{
    required(plain(parent))
    if(op.length===1)delete parent[last]
    else parent[last]=value
   }
  }
  return state
 }
 return {encode,apply}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=progressDelta
