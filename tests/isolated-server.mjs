import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
export async function isolatedServer(label){
 const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));const port=listener.address().port;await new Promise(resolve=>listener.close(resolve))
 const dir=mkdtempSync(join(tmpdir(),'skills-'+label+'-')),dbPath=join(dir,'test.sqlite'),capture=join(dir,'mail.json'),mock=join(dir,'mail-mock.mjs'),origin='http://127.0.0.1:'+port
 writeFileSync(mock,"const native=globalThis.fetch;globalThis.fetch=async(url,opts)=>{if(String(url)==='https://api.resend.com/emails'){const {writeFileSync}=await import('node:fs');writeFileSync(process.env.TEST_CAPTURE,opts.body);return new Response(JSON.stringify({id:'mock-mail'}),{status:200,headers:{'Content-Type':'application/json'}})}return native(url,opts)}")
 let child
 async function start(){
  child=spawn(process.execPath,['--import',mock,'backend/server.mjs'],{env:{...process.env,APP_URL:origin,PORT:String(port),DB_PATH:dbPath,ADMIN_PASSWORD:'local-test-admin',JOIN_CODE:'local-test-join',MAIL_FROM:'test@example.invalid',RESEND_API_KEY:'local-test',TEST_CAPTURE:capture},stdio:['ignore','pipe','inherit']})
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server startup timed out')),20000);const done=()=>{clearTimeout(timer);resolve()};child.stdout.on('data',b=>{if(String(b).includes('Skills Lab ready'))done()});child.once('error',e=>{clearTimeout(timer);reject(e)});child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited: '+code))})})
 }
 async function stop(){if(!child||child.exitCode!==null||child.signalCode!==null)return;const done=new Promise(resolve=>child.once('exit',resolve));child.kill();await done}
 async function close(){await stop();rmSync(dir,{recursive:true,force:true})}
 async function post(path,body={},cookie='',originOverride=origin){
  const res=await fetch(origin+path,{method:'POST',headers:{...(cookie?{Cookie:cookie}:{}),Origin:originOverride,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)})
  const data=await res.json()
  return {status:res.status,data,cookie:res.headers.get('set-cookie')?.split(';')[0]||null}
 }
 const mail=()=>existsSync(capture)?JSON.parse(readFileSync(capture,'utf8')):null
 try{await start();return {dir,dbPath,origin,post,mail,start,stop,close}}catch(e){await close();throw e}
}
