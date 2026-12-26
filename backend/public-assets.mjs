// Only bundled, non-personal resources belong here. Never use this cache for
// authenticated HTML, student uploads, certificates, backups or API responses.
import {createHash} from 'node:crypto'
import {gzipSync,brotliCompressSync,constants} from 'node:zlib'
export function createPublicAssets(files){
 const entries=new Map(Object.entries(files).map(([path,{type,body}])=>{
  const bytes=Buffer.from(body),version=createHash('sha256').update(bytes).digest('hex').slice(0,12)
  return [path,{type,version,etag:'W/"'+version+'"',identity:bytes,
   gzip:gzipSync(bytes,{level:6}),
   br:brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:5}})}]
 }))
 function versionPage(page){
  return page.replace(/(\b(?:src|href)=")(\/?backend\/[^"?]+)"/g,(whole,start,path)=>{
   const entry=entries.get('/'+path.replace(/^\//,''))
   return entry?start+path+'?v='+entry.version+'"':whole
  })
 }
 function serve(req,res,path){
  const entry=entries.get(path)
  if(!entry||!['GET','HEAD'].includes(req.method))return false
  const versioned=new URL(req.url,'http://localhost').searchParams.get('v')===entry.version
  const headers={'Content-Type':entry.type+'; charset=utf-8','Cache-Control':versioned?'public, max-age=31536000, immutable':'public, max-age=0, must-revalidate','ETag':entry.etag,'Vary':'Accept-Encoding'}
  const validators=String(req.headers['if-none-match']||'').split(',').map(x=>x.trim().replace(/^W\//,''))
  if(validators.includes('*')||validators.includes(entry.etag.slice(2))){res.writeHead(304,headers);res.end();return true}
  const quality=new Map()
  for(const part of String(req.headers['accept-encoding']||'').split(',')){
   const [coding,...params]=part.trim().toLowerCase().split(';'),q=params.find(p=>p.trim().startsWith('q='))
   if(coding){const n=q?Number(q.trim().slice(2)):1;quality.set(coding,Number.isFinite(n)&&n>=0&&n<=1?n:0)}
  }
  const q=k=>quality.has(k)?quality.get(k):quality.get('*')||0
  const identity=quality.has('identity')?quality.get('identity'):quality.get('*')===0?0:1
  // Prefer the smaller compressed representation when quality values tie.
  const choices=[['br',q('br')],['gzip',q('gzip')],['identity',identity]].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]||entry[a[0]].length-entry[b[0]].length)
  if(!choices.length){res.writeHead(406,{'Cache-Control':'no-store','Vary':'Accept-Encoding'});res.end();return true}
  const coding=choices[0][0],bytes=entry[coding]
  if(coding!=='identity')headers['Content-Encoding']=coding
  headers['Content-Length']=bytes.length
  res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:bytes);return true
 }
 return {versionPage,serve}
}
