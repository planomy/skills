import assert from 'node:assert/strict'
import http from 'node:http'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createPublicAssets} from '../backend/public-assets.mjs'
const body=readFileSync('backend/sets.js','utf8'),version=createHash('sha256').update(body).digest('hex').slice(0,12)
const assets=createPublicAssets({'/backend/sets.js':{type:'application/javascript',body}})
const path='/backend/sets.js?v='+version
assert.equal(assets.versionPage('<script src="backend/sets.js"></script><img src="/api/studio-cover/1.png">'),'<script src="backend/sets.js?v='+version+'"></script><img src="/api/studio-cover/1.png">')
const server=http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(!assets.serve(req,res,req.url.split('?')[0])){res.writeHead(403);res.end('private')}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const origin='http://127.0.0.1:'+server.address().port
try{
 const raw=await fetch(origin+path,{headers:{'Accept-Encoding':'identity'}})
 const rawBytes=Number(raw.headers.get('content-length'))
 assert.equal(await raw.text(),body)
 assert.equal(raw.headers.get('cache-control'),'public, max-age=31536000, immutable')
 const compressed=await fetch(origin+path,{headers:{'Accept-Encoding':'br, gzip'}})
 assert.equal(compressed.headers.get('content-encoding'),'br');assert.equal(compressed.headers.get('vary'),'Accept-Encoding')
 const compressedBytes=Number(compressed.headers.get('content-length'));assert(compressedBytes<rawBytes/3)
 assert.equal(await compressed.text(),body)
 const gzip=await fetch(origin+path,{headers:{'Accept-Encoding':'br;q=0, gzip'}})
 assert.equal(gzip.headers.get('content-encoding'),'gzip');assert.equal(await gzip.text(),body)
 const noEncoding=await fetch(origin+path,{headers:{'Accept-Encoding':'br;q=0,gzip;q=0,identity;q=0'}})
 assert.equal(noEncoding.status,406)
 const unchanged=await fetch(origin+path,{headers:{'If-None-Match':raw.headers.get('etag'),'Accept-Encoding':'gzip'}})
 assert.equal(unchanged.status,304);assert.equal(await unchanged.text(),'')
 const head=await fetch(origin+path,{method:'HEAD',headers:{'Accept-Encoding':'gzip'}})
 assert.equal(head.status,200);assert.equal(await head.text(),'')
 const stale=await fetch(origin+'/backend/sets.js?v=old')
 assert.match(stale.headers.get('cache-control'),/must-revalidate/);assert.equal(await stale.text(),body)
 const privateResponse=await fetch(origin+'/api/studio-cover/1.png')
 assert.equal(privateResponse.status,403);assert.equal(privateResponse.headers.get('cache-control'),'no-store')
 console.log('Public asset cache passed: Brotli '+rawBytes+' -> '+compressedBytes+' bytes ('+Math.round(100*(1-compressedBytes/rawBytes))+'% smaller), gzip fallback, version, ETag, HEAD, and private-resource exclusion.')
}finally{await new Promise(resolve=>server.close(resolve))}
