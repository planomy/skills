// Offsite backup transport. Only verified local snapshots go into the private bucket.
// Encryption happens before upload; the key is never written to the backup or logged.
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto'
import {createReadStream,createWriteStream} from 'node:fs'
import {mkdtemp,writeFile,open,stat,rm,link} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname,basename} from 'node:path'
import {Readable,Writable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {createGzip,createGunzip} from 'node:zlib'
import {DatabaseSync} from 'node:sqlite'

const magic=Buffer.from('SCRIBBK1'),ivSize=12,tagSize=16,headerSize=magic.length+ivSize+tagSize
const dayMs=86400000, prefix='scribblab/v1/'
const keyPattern=/^scribblab\/v1\/(daily|weekly)\/\d{4}-\d{2}-\d{2}\.sqlite\.gz\.enc$/
const keyBuffer=hex=>{if(typeof hex!=='string'||!/^[a-fA-F0-9]{64}$/.test(hex))throw Error('BACKUP_ENCRYPTION_KEY must contain exactly 64 hexadecimal characters.');return Buffer.from(hex,'hex')}
const dayAt=ms=>new Date(ms+10*3600000).toISOString().slice(0,10)
const weekAt=ms=>dayAt(ms-new Date(ms+10*3600000).getUTCDay()*dayMs)
const objectKey=(kind,date)=>prefix+kind+'/'+date+'.sqlite.gz.enc'
const sink=()=>new Writable({write(_chunk,_encoding,done){done()}})

export async function sealSnapshot(source,target,hex){
 const key=keyBuffer(hex),iv=randomBytes(ivSize),aad=Buffer.concat([magic,iv]),cipher=createCipheriv('aes-256-gcm',key,iv)
 cipher.setAAD(aad)
 await writeFile(target,Buffer.concat([aad,Buffer.alloc(tagSize)]),{flag:'wx',mode:0o600})
 try{
  await pipeline(createReadStream(source),createGzip(),cipher,createWriteStream(target,{flags:'r+',start:headerSize}))
  const handle=await open(target,'r+')
  try{const written=await handle.write(cipher.getAuthTag(),0,tagSize,magic.length+ivSize);if(written.bytesWritten!==tagSize)throw Error('Incomplete authentication tag')}finally{await handle.close()}
 }catch(e){await rm(target,{force:true});throw e}
 const hash=createHash('sha256');for await(const chunk of createReadStream(target))hash.update(chunk)
 return {size:(await stat(target)).size,sha256:hash.digest('hex')}
}

// Read and authenticate a complete encrypted object, without retaining its decrypted bytes.
async function decodeStream(source,hex,dest=sink()){
 const key=keyBuffer(hex),iter=source[Symbol.asyncIterator](),hash=createHash('sha256')
 let header=Buffer.alloc(0),rest
 try{
  while(header.length<headerSize){
   const next=await iter.next()
   if(next.done)throw Error('Incomplete backup header')
   const chunk=Buffer.from(next.value);hash.update(chunk)
   const need=headerSize-header.length;header=Buffer.concat([header,chunk.subarray(0,need)]);rest=chunk.subarray(need)
  }
  if(!header.subarray(0,magic.length).equals(magic))throw Error('Unrecognised backup format')
  const aad=header.subarray(0,magic.length+ivSize)
  const decipher=createDecipheriv('aes-256-gcm',key,aad.subarray(magic.length))
  decipher.setAAD(aad);decipher.setAuthTag(header.subarray(magic.length+ivSize))
  async function* body(){if(rest.length)yield rest;for(;;){const next=await iter.next();if(next.done)break;const chunk=Buffer.from(next.value);hash.update(chunk);yield chunk}}
  await pipeline(Readable.from(body()),decipher,createGunzip(),dest)
  return hash.digest('hex')
 }finally{try{await iter.return?.()}finally{source.destroy?.();dest.destroy?.()}}
}

// Offline recovery only: restore to a new file, authenticate first, and integrity-check.
// No endpoint can restore over the live database.
export async function restoreSnapshot(source,target,hex){
 keyBuffer(hex)
 const work=await mkdtemp(join(dirname(target),'.scribblab-restore-'))
 const output=join(work,basename(target))
 try{
  await decodeStream(createReadStream(source),hex,createWriteStream(output,{flags:'wx',mode:0o600}))
  const db=new DatabaseSync(output,{readOnly:true})
  try{const r=db.prepare('PRAGMA integrity_check').all();if(r.length!==1||r[0].integrity_check!=='ok')throw Error('Recovered database integrity check failed')}finally{db.close()}
  await link(output,target) // fails if target already exists; never overwrite it
 }finally{await rm(work,{recursive:true,force:true})}
}

function readConfig(env){
 const names=['R2_ENDPOINT','R2_BUCKET','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','BACKUP_ENCRYPTION_KEY']
 if(!names.some(n=>env[n]))return null
 if(names.some(n=>!env[n]))throw Error('Offsite backup variables are incomplete.')
 const endpoint=new URL(env.R2_ENDPOINT)
 if(endpoint.protocol!=='https:'||!/^([a-f0-9]{32})\.r2\.cloudflarestorage\.com$/.test(endpoint.hostname)||endpoint.username||endpoint.password||endpoint.port||endpoint.pathname!=='/'||endpoint.search||endpoint.hash)throw Error('R2_ENDPOINT must be the Cloudflare R2 S3 HTTPS endpoint.')
 if(!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(env.R2_BUCKET))throw Error('R2_BUCKET is invalid.')
 keyBuffer(env.BACKUP_ENCRYPTION_KEY)
 return {endpoint:endpoint.origin,bucket:env.R2_BUCKET,id:env.R2_ACCESS_KEY_ID,secret:env.R2_SECRET_ACCESS_KEY,hex:env.BACKUP_ENCRYPTION_KEY}
}

// Lazily load SDK only when configured, so ordinary installations and local tests never contact R2.
async function createR2Storage(config){
 const {S3Client,ListObjectsV2Command,PutObjectCommand,GetObjectCommand,DeleteObjectCommand}=await import('@aws-sdk/client-s3')
 const client=new S3Client({region:'auto',endpoint:config.endpoint,forcePathStyle:true,credentials:{accessKeyId:config.id,secretAccessKey:config.secret},requestChecksumCalculation:'WHEN_REQUIRED',responseChecksumValidation:'WHEN_REQUIRED',maxAttempts:2})
 const send=(Command,params)=>client.send(new Command({Bucket:config.bucket,...params}),{abortSignal:AbortSignal.timeout(120000)})
 return {
  async list(){const keys=[];let token;do{const r=await send(ListObjectsV2Command,{Prefix:prefix,ContinuationToken:token});for(const x of r.Contents||[])if(typeof x.Key==='string')keys.push(x.Key);if(!r.IsTruncated)break;token=r.NextContinuationToken;if(!token)throw Error('Incomplete object listing')}while(token);return keys},
  async put(key,filename,info){await send(PutObjectCommand,{Key:key,Body:createReadStream(filename),ContentLength:info.size,ContentType:'application/octet-stream',Metadata:{sha256:info.sha256},StorageClass:'STANDARD'})},
  async get(key){const r=await send(GetObjectCommand,{Key:key});return {body:r.Body,sha256:r.Metadata?.sha256}},
  async remove(key){await send(DeleteObjectCommand,{Key:key})}
 }
}

export function createOffsiteBackupManager({env=process.env,clock=Date.now,storageFactory=createR2Storage}={}){
 let config=null,configError=null,storage=null,pending=null,lastDate=null,lastVerified=null,counts={daily:0,weekly:0},error=null
 try{config=readConfig(env)}catch(e){configError=e instanceof TypeError?'Invalid R2 endpoint.':e.message}
 function status(){return {configured:!!config,enabled:!!config||!!configError,busy:!!pending,lastVerified,counts:{...counts},error:configError||error}}
 async function ensureDaily(file){
  if(!config||!file)return false
  if(pending)return pending
  const now=clock(),date=dayAt(now)
  if(lastDate===date)return true
  // Never upload a stale snapshot under a fresh date.
  if(file.name!=='skills-'+date+'.sqlite'){error='Waiting for today’s verified local snapshot.';return false}
  pending=(async()=>{
   let stage='connecting to R2',work
   try{
    storage??=await storageFactory(config)
    stage='listing backups'
    const keys=new Set((await storage.list()).filter(x=>keyPattern.test(x)))
    const daily=objectKey('daily',date),weekly=objectKey('weekly',weekAt(now))
    let info,encrypted
    // Authenticate existing copies before creating anything with the configured key.
    for(const key of [daily,weekly].sort((a,b)=>Number(keys.has(b))-Number(keys.has(a)))){
     if(!keys.has(key)){
      stage='encrypting the snapshot'
      if(!info){work=await mkdtemp(join(tmpdir(),'scribblab-offsite-'));encrypted=join(work,'snapshot.enc');info=await sealSnapshot(file.path,encrypted,config.hex)}
      stage='uploading the encrypted snapshot'
      await storage.put(key,encrypted,info)
     }
     stage='authenticating the remote backup'
     const result=await storage.get(key)
     if(!result.body||!result.sha256||!/^[a-f0-9]{64}$/.test(result.sha256)){result.body?.destroy?.();throw Error('Missing backup checksum')}
     const digest=await decodeStream(result.body,config.hex)
     if(digest!==result.sha256||!keys.has(key)&&digest!==info.sha256)throw Error('Backup verification failed')
     keys.add(key)
    }
    // Rotate only our exact backup keys, and only after both current copies are verified.
    stage='rotating old verified backups'
    for(const [kind,retain] of [['daily',7],['weekly',4]]){
     const all=[...keys].filter(x=>x.startsWith(prefix+kind+'/')).sort().reverse()
     for(const old of all.slice(retain)){await storage.remove(old);keys.delete(old)}
     counts[kind]=[...keys].filter(x=>x.startsWith(prefix+kind+'/')).length
    }
    lastDate=date;lastVerified={date,at:clock()};error=null;return true
   }catch(e){
    // Provider error messages may contain sensitive request details. Expose only the failed stage.
    const code=Number(e?.$metadata?.httpStatusCode)
    error='Offsite backup failed while '+stage+(Number.isInteger(code)&&code>=400&&code<=599?' (HTTP '+code+')':'')+'. Will retry.'
    return false
   }finally{if(work)try{await rm(work,{recursive:true,force:true})}catch{}}
  })()
  try{return await pending}finally{pending=null}
 }
 return {ensureDaily,status}
}
