// Only Fark owns these caches. Never touch another game or a player's saves.
const base=self.registration.scope;
const prefix='fark:'+new URL(base).pathname+':v1:';
const meta=prefix+'state', pointer=base+'__installed__';
const url=f=>new URL(f.split('/').map(encodeURIComponent).join('/'),base).href;
const gamePrefix=prefix+'game:';
const packName=id=>gamePrefix+id;
const isPack=name=>name.startsWith(gamePrefix)&&/^[a-f0-9]{20}$/.test(name.slice(gamePrefix.length));
// Only remove Fark packs in this scope. A failed cleanup cannot turn a
// successful install into a failure. Retry on the next confirmed install.
async function prune(keep){
  try{
    for(const key of await caches.keys())if(isPack(key)&&!keep.includes(key))await caches.delete(key);
  }catch{}
}
let state,job;
async function getPack(){
  if(!state)state=(async()=>{
    const r=await (await caches.open(meta)).match(pointer);
    if(!r)return null;
    const p=await r.json();
    return {...p,cache:await caches.open(packName(p.id))};
  })().catch(error=>{state=null;throw error;});
  return state;
}
// A previous worker can finish a download before handing this scope over.
// Cache names are returned in creation order. Preserve anything created
// after the installed copy (a newer download could still be resumable).
async function activate(){
  try{
    const names=(await caches.keys()).filter(isPack);
    if(names.length>1){
      const p=await getPack(),current=p?names.indexOf(packName(p.id)):-1;
      if(current>0&&(await p.cache.keys()).length===p.count&&await p.cache.match(url('fark_proto.html'))){
        for(const name of names.slice(0,current))await caches.delete(name);
      }
    }
  }catch{}
  await self.clients.claim();
}
self.addEventListener('activate',e=>e.waitUntil(activate()));
async function rangeResponse(response,range){
  // WebKit requests the first two audio bytes before it begins playback.
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!m || (!m[1]&&!m[2]))return response;
  const b=await response.blob(),n=b.size;
  const start=m[1]?Number(m[1]):Math.max(0,n-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(n-1,Number(m[2])):n-1;
  if(start>end||start>=n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(b.slice(start,end+1,b.type),{status:206,headers:{
    'Content-Type':b.type,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+n}});
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(base))return;
  const u=new URL(req.url);
  let path;
  try{path=decodeURIComponent(u.pathname.slice(new URL(base).pathname.length));}catch{return;}
  if(!path||path==='index.html')path='fark_proto.html';
  if(!/^(?:assets\/|Art\/|fark_proto\.html$|Fark_Intro\.html$|manifest\.json$|favicon\.png$)/.test(path))return;
  event.respondWith((async()=>{
    let cached;
    try{
      const p=await getPack();
      if(p)cached=await p.cache.match(url(p.aliases[path]||path));
    }catch{return fetch(req);}
    if(!cached)return fetch(req);
    return req.headers.has('range')?rangeResponse(cached,req.headers.get('range')):cached;
  })());
});
const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
  x=>x.toString(16).padStart(2,'0')).join('');
async function storePack(port){
  const response=await fetch(base+'fark-pack.json',{cache:'no-store'});
  if(!response.ok)throw Error('manifest');
  const {id,items,bytes,aliases}=await response.json();
  if(!/^[a-f0-9]{20}$/.test(id)||!items.length||!items.some(x=>x[0]==='fark_proto.html'))throw Error('version');
  const old=await getPack(), dest=await caches.open(packName(id));
  await prune([packName(id),old&&packName(old.id)]);
  let done=0,last=-1;
  const reuse=[],existing=new Set((await dest.keys()).map(req=>req.url));
  async function copy([file,len,hash]){
    const key=url(file);
    if(!key.startsWith(base))throw Error('path');
    const have=existing.has(key)&&await dest.match(key);
    if(have&&have.headers.get('x-fark-hash')===hash)return;
    // Finish all new downloads before duplicating the installed art. An
    // interrupted download then only costs space for the files that changed.
    if(old&&old.id!==id){
      const matches=old.hashes?old.hashes[file]===hash:
        (await old.cache.match(key))?.headers.get('x-fark-hash')===hash;
      if(matches){reuse.push([key,len,hash,file]);return false;}
    }
    await download(key,len,hash,file);
  }
  async function download(key,len,hash,file){
    for(let attempt=0;attempt<3;attempt++){
      try{
        const res=await fetch(key,{cache:'no-store',signal:AbortSignal.timeout(30000)});
        if(res.status!==200)throw Error(file);
        const data=await res.arrayBuffer();
        if(data.byteLength!==len||await digest(data)!==hash)throw Error('different build: '+file);
        await dest.put(key,new Response(data,{headers:{
          'Content-Type':res.headers.get('Content-Type')||'application/octet-stream',
          'Content-Length':String(len),'X-Fark-Hash':hash}}));
        return;
      }catch(e){
        if(attempt===2||e.name==='QuotaExceededError')throw e;
        await new Promise(ok=>setTimeout(ok,400*(attempt+1)));
      }
    }
  }
  async function transfer(queue,write){
    let i=0,failed;
    async function lane(){
      while(!failed&&i<queue.length){
        const item=queue[i++];
        try{if(await write(item)===false)continue;}catch(e){failed=e;return;}
        done+=item[1];
        const pct=Math.min(99,Math.floor(100*done/bytes));
        if(pct!==last){last=pct;port.postMessage({pct});}
      }
    }
    await Promise.all(Array.from({length:Math.min(5,queue.length)},lane));
    if(failed)throw failed;
  }
  await transfer(items,copy);
  await transfer(reuse,async ([key,len,hash,file])=>{
    const prior=await old.cache.match(key);
    if(prior?.headers.get('x-fark-hash')===hash)await dest.put(key,prior);
    else await download(key,len,hash,file);
  });
  if(done!==bytes||(await dest.keys()).length!==items.length)throw Error('incomplete');
  // A single response is the commit point. A partial install is resumable.
  const hashes=Object.fromEntries(items.map(([file,,hash])=>[file,hash]));
  await (await caches.open(meta)).put(pointer,Response.json({id,aliases,count:items.length,hashes}));
  state=null;
  // No reads are redirected and no active file is retired until the
  // complete new pack and its single commit record have been written.
  await prune([packName(id)]);
  port.postMessage({id,changed:!old||old.id!==id});
}
self.addEventListener('message',event=>{
  const port=event.ports[0];
  if(!port||!event.source?.url.startsWith(base))return;
  if(event.data==='status')event.waitUntil((async()=>{
    const p=await getPack();
    const ready=p&&(await p.cache.keys()).length===p.count;
    port.postMessage({id:ready?p.id:null});
  })().catch(()=>port.postMessage({error:true})));
  if(event.data==='install'){
    if(job){port.postMessage({error:true});return;}
    job=storePack(port).catch(e=>port.postMessage({error:true,reason:e.name==='QuotaExceededError'?'space':'retry',detail:e.message})).finally(()=>{job=null;});
    event.waitUntil(job);
  }
});
