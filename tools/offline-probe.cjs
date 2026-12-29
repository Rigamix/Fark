// Test infrastructure only. A private browser profile and ephemeral loopback server.
// Never reads a personal browser profile or runs shoot.js's global cleanup sweeps.
const fs = require('fs'), path = require('path'), os = require('os');
const http = require('http'), {spawn} = require('child_process');
const root=process.cwd();let update='',fileRequests=0;
const budgetMs=180000;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fark-baseline-'));
const errors=[], consoleErrors=[], requests=[];
let browser, socket, send, server, timer;
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', {expression, awaitPromise:true, returnByValue:true, timeout:budgetMs-10000});
  if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function main() {
  server = http.createServer((req,res) => {
    let file;
    try { file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/Fark\//,'/')); }
    catch { res.writeHead(400); res.end(); return; }
    if(!file.startsWith(root+path.sep)) {res.writeHead(403);res.end();return;}
    if(req.method !== 'GET') {res.writeHead(405);res.end();return;}
    const rel=path.relative(root,file);
    if(update&&(rel==='fark-pack.json'||rel==='fark-version.json')){
      const pack=JSON.parse(fs.readFileSync(file));
      pack.id='0'.repeat(20);
      if(update==='bad'&&pack.items)pack.items[0][2]='0'.repeat(64);
      res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(pack));return;
    }
    if(update&&file.endsWith('.webp'))fileRequests++;

    if(!fs.existsSync(file)||!fs.statSync(file).isFile()){requests.push(req.url);res.writeHead(404);res.end();return;}
    const mime={'.html':'text/html','.js':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.flac':'audio/flac','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+'/Fark/fark_proto.html';
  const exe=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>fs.existsSync(p));
  if(!exe)throw new Error('No supported browser installed');
  browser=spawn(exe,['--headless=new','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--mute-audio','--disable-audio-output','--use-angle=d3d11','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--window-size=430,900','about:blank'],{windowsHide:true,stdio:'ignore'});
  browser.on('error',e=>errors.push(e.message));
  let port;
  for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];if(port)break;}catch{}await sleep(100);}
  if(!port)throw new Error('Private browser did not open its debug port');
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
  const pending=new Map();let id=0;
  send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));});
  socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'){
    const line=m.params.args.map(a=>a.value??a.description).join(' ');
    if(m.params.type==='error')consoleErrors.push(line);
    else if(line.startsWith('FARK_PROGRESS '))console.log(line);
  }});
  socket.addEventListener('close',()=>{for(const p of pending.values())p.reject(new Error('Browser connection closed'));pending.clear();});
  await send('Runtime.enable');await send('Page.enable');
  // Keep audio responses intact to test the cache, but never play one.
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+require('./mute-test-page.cjs').silence.toString()+')()'});
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await send('Network.enable');await send('ServiceWorker.enable');
  async function waitFor(expression,max=20000){
    let last;
    for(let i=0;i<max/200;i++){
      try{last=await evaluate(expression);if(last)return last;}catch{}
      await sleep(200);
    }
    throw Error('Timeout '+expression+' '+JSON.stringify(await evaluate('[document.title,document.getElementById("fkOffline")?.textContent,document.readyState]').catch(()=>[])));
  }
  await send("Page.addScriptToEvaluateOnNewDocument",{source:"Object.defineProperty(window.navigator,'standalone',{value:true});"});
  const nav=await send('Page.navigate',{url});if(nav.errorText)throw Error(nav.errorText+" "+url);
  await waitFor("window.FarkOffline?.busy||window.FarkOffline?.local");
  await evaluate('localStorage.farkTest="before";true');
  await waitFor("window.FarkOffline?.local&&document.querySelector('#fkOffline')?.textContent==='Ready offline'",120000);
  console.log('installed',await evaluate('caches.keys()'),requests.slice(-4),errors.slice(-1));
  if(process.env.FAIL_UPDATE){
    update='bad';
    // A saved game can still play after an interrupted update. Leave another
    // project and a similarly named non-game cache untouched in the same origin.
    const names=await evaluate("(async()=>{await caches.open('fark:/Other/:v1:game:00000000000000000000');await caches.open('fark:/Fark/:v1:game:notes');return caches.keys()})()");
    const game=names.find(v=>/^fark:\/Fark\/:v1:game:[a-f0-9]{20}$/.test(v));
    if(!game)throw Error('No Fark game cache');
    await evaluate('document.querySelector("#fkOffline").click();true');
    await waitFor('document.querySelector("#fkOffline")?.textContent==="Download update"');
    await evaluate('document.querySelector("#fkOffline").click();true');
    await waitFor('document.querySelector("#fkOffline")?.textContent==="Retry download"',60000);
    const untouched=await evaluate('(async()=>[await caches.keys(),await (await caches.open("fark:/Fark/:v1:game:00000000000000000000")).keys().then(keys=>keys.length)])()');
    if(untouched[1]!==0||!names.every(n=>untouched[0].includes(n)))throw Error('Broken pack displaced a working file');
    console.log('failed update kept playable copy');
    update='good';fileRequests=0;
    await evaluate('document.querySelector("#fkOffline").click();true');
    await waitFor('window.FarkOffline?.local&&document.querySelector("#fkOffline")?.textContent==="Ready offline"',120000);
    const keys=await evaluate('caches.keys()');
    if(keys.includes(game)||!keys.includes('fark:/Fark/:v1:game:00000000000000000000')||!names.every(n=>n===game||keys.includes(n)))throw Error('Unexpected caches '+keys);
    if(fileRequests)throw Error('Unchanged art downloaded again');
    console.log('retry reused all artwork and removed only the previous Fark copy');
  }
  await send('Page.navigate',{url:'about:blank'});await sleep(400);
  await send('ServiceWorker.stopAllWorkers');await send('Network.clearBrowserCache');
  server.closeAllConnections();server.close();server=null;
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Page.navigate',{url:url+'?reopen=1'});
  await waitFor("window.FarkOffline?.local&&typeof launchSeat==='function'&&document.readyState==='complete'");
  await sleep(800);
  // Exercise a clipped launch, then a resize to the full iPhone 13 surface.
  // CDP cannot emulate WebKit's compositor; only the actual device can verify paint.
  await send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34}});
  const fit=await evaluate('('+testDisplay.toString()+')()');
  console.log('title bounds',fit);
  if(!fit.ok)throw Error('Installed controls clipped');
  if(process.env.SHOT)fs.writeFileSync(process.env.SHOT,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const checks=await evaluate('('+offlineProbe.toString()+')()');
  console.log('checks',checks,'errors',errors.slice(-3),'console',consoleErrors.slice(-6),'missing',requests.slice(-4));
  if(!checks.ok||errors.length||consoleErrors.length||requests.length)process.exitCode=1;
}
function testDisplay(){
 return (async()=>{
  const frame=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  const root=document.documentElement;
  const bounds=()=>{
    const edge=sel=>Math.round(document.querySelector(sel).getBoundingClientRect().bottom);
    return [edge('#hsStage'),edge('#hsBase'),edge('#hsBook'),edge('#hsCog'),edge('#fkOffline')];
  };
  const vv=window.visualViewport;
  const clipped=innerHeight-47;
  Object.defineProperty(vv,'height',{value:clipped,configurable:true});
  vv.dispatchEvent(new Event('resize'));
  await frame();
  const short=bounds();
  delete vv.height;
  window.dispatchEvent(new Event('pageshow'));
  await frame();
  const full=bounds();
  const ok=root.classList.contains('fkSA')&&short[0]===innerHeight&&full[0]===innerHeight&&short[1]>=innerHeight&&full[1]>=innerHeight&&
    short.slice(2).every(v=>v<=clipped&&v>clipped-2)&&
    full.slice(2).every(v=>v===innerHeight-34)&&!window.scrollY;
  return {short,full,ok};
 })();
}
async function offlineProbe(){
  const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
  const q=sel=>document.querySelector(sel);
  const result={};
  try{
        result.online=navigator.onLine;
    const gl=document.createElement("canvas").getContext("webgl");
    result.renderer=gl?.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
    result.retained=localStorage.farkTest==='before';
    const audio=await fetch("assets/Audio/ambiance.mp3",{headers:{Range:'bytes=0-1'}});
    result.audio=[audio.status,(await audio.arrayBuffer()).byteLength];
    // The browser has no live audio context. Decode the actual cached reels
    // into memory only. OfflineAudioContext has no output device.
    if(window.AudioContext||window.webkitAudioContext)throw Error('Unsilenced test browser');
    const decoder=new OfflineAudioContext(1,1,48000);
    result.decoded={};
    for(const reel of ['soft-touch.flac?v=1','turns.flac?v=1','small-hours.flac?v=1','tavern-foley.mp3?v=4']){
      const response=await fetch('assets/Audio/'+reel);
      if(!response.ok)throw Error('Missing '+reel);
      const buffer=await decoder.decodeAudioData(await response.arrayBuffer());
      if(buffer.duration<1)throw Error('Truncated '+reel);
      result.decoded[reel]=Math.round(buffer.duration*1000);
    }
    const frames=[];
    let then=0,sampling=true;
    function track(t){if(then)frames.push(t-then);then=t;if(sampling)requestAnimationFrame(track);}
    const step=async name=>{
      const t=performance.now();
      showScreen(name);
      await new Promise(ok=>requestAnimationFrame(ok));
      while(q('#loadVeil')?.style.pointerEvents==='auto'&&performance.now()-t<1500)await sleep(8);
      result[name+'Ms']=(result[name+'Ms']||[]).concat(Math.round(performance.now()-t));
      await sleep(700);
      result[name+'Missing']=[...q('#screen-'+name).querySelectorAll('img')].filter(i=>i.getAttribute('src')&&(!i.complete||!i.naturalWidth)).map(i=>i.getAttribute('src')).slice(0,4);
    };
    if(typeof FarkOpening==='undefined')throw Error('Opening script missing');
    result.openingFiles=[];
    for(const path of ["assets/fark/opening.js","assets/fark/opening.css","assets/fark/inn/welcome.webp","assets/fark/inn/challenge.webp","assets/fark/inn/innkeeper.webp","assets/fark/tables/innkeeper.webp"]){
      const response=await fetch(path);
      if(!response.ok||!(await response.blob()).size)throw Error('Missing offline bar asset '+path);
      result.openingFiles.push(path);
    }
    await step('gauntlet');await step('shop');await step('gauntlet');await step('shop');await step('menu');
    requestAnimationFrame(track);
    const probe=await (async()=>{// Controlled dice fixtures; all rolls, selections and banks use the real DOM handlers.
// Match setup uses the existing launchSeat entry point, as the project's probes do.
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=25000){const end=Date.now()+ms;while(Date.now()<end){if(fn())return true;await sleep(100);}return false;}
const verdicts={}, witnesses={};
function check(name,value,detail){verdicts[name]=!!value;if(detail!==undefined)witnesses[name]=detail;if(!value)throw new Error(name+' failed: '+JSON.stringify(detail));}
function tap(el){if(!el)throw new Error('Missing tap target');const r=el.getBoundingClientRect();if(!r.width||!r.height)throw new Error('Invisible tap target');const opts={bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2};el.dispatchEvent(new PointerEvent('pointerdown',opts));el.dispatchEvent(new PointerEvent('pointerup',opts));el.dispatchEvent(new MouseEvent('click',opts));}
let speed;
try{
  check('boot',typeof launchSeat==='function'&&!!S);
  _getS();S.run.dice=['bone','bone','bone','bone','bone','bone'];S.run.cards=[];S.settings.fastRival=true;
  _ensureNight();const seat=S.run.night.roster.findIndex((r,i)=>i!==S.run.night.handicapSeat&&!S.run.night.seatsPlayed[i]);
  check('unsealedSeatExists',seat>=0);
  launchSeat(seat);
  check('matchLaunch',await until(()=>G&&G.phase==='idle'));
  await sleep(3000);
  for(const sel of ['#btnBank','#btnRoll']){
    const rect=document.querySelector(sel).getBoundingClientRect();
    check('on screen '+sel,rect.width>0&&rect.bottom<=innerHeight-34,rect.bottom);
  }
  G.pF=[];G.oF=[];G.oCards=[];G.pCards=[];G.target=99999;

  G._tell=G._sleeve=G._sealRule=G._handicap=null;G.rung._sawdust=false;G.matchOppDice=Array(6).fill('bone');
  G.oPts=G.pPts=0;
  async function resume(){
    const old=G;matchMenuHome();resumeMatch();resumeMatch();
    check('newGame',await until(()=>G&&G!==old));await sleep(430);
  }
  const q=s=>document.querySelector(s);
  const keep=async d=>{tap(d.el);await sleep(130);};
  const roll=async()=>{tap(q('#btnRoll'));check('choosing',await until(()=>G.phase==='choosing'&&_rowSettled('#playerDiceRow')),G.phase);};
  function force(vals){const orig=window._enchRollM;window._enchRollM=(m,e)=>vals.length?vals.shift():orig(m,e);}

const card=id=>({id,tier:1,charges:2,state:{}});
// Contacts belong to the displayed throw. No fixed rattle or fake delay.
const knocks=[],land=SFX.land;
SFX.land=(i,n,far,table,group,v,ordinal)=>{
  knocks.push({i,n,v,ordinal});
  land(i,n,far,table,group,v,ordinal);
};
G.pF=['slow_cook','pickpocket','falling_star'].map(card);G.oPts=2200;G.pF[0].state.acc=300;G.matchDice=['mabels_thimble','amber','aldrics_square','whispers_fang','finnicks_palm','corvus_ledger_d'];famRenderRow();force([2,2,6,1,5,5]);await roll();
SFX.land=land;
check('impacts',knocks.length>6&&knocks.every(k=>k.v>0&&k.n===6)&&knocks.some(k=>k.ordinal>1),knocks);
const poses=()=>G.pool.map(d=>{
  const p=D3X._dieOfChip(d.el)?.phys;
  return p&&[p.x,p.y,p.z,p.q.x,p.q.y,p.q.z,p.q.w];
});
check('decoded foley',Object.keys(result.decoded).length===4);
const rest=poses();check('settled',rest.length===6&&rest.every(Boolean),rest);
tap(q('#matchPause'));await sleep(530);
const menu=q('#matchMenuPanel'),close=menu.querySelector('.painted-sheet-close');
const bottom=close.getBoundingClientRect(),paper=menu.querySelector('.painted-sheet-bg').getBoundingClientRect();
check('tray',menu.querySelectorAll('#matchMenuDice canvas').length===6&&D3X.mount===q('#screen-match'));
check('clearance',bottom.width>=44&&bottom.bottom<=innerHeight-34&&
    menu.querySelector('.flee').getBoundingClientRect().bottom<paper.top+.89*paper.height,bottom.bottom);
const box=menu.querySelector('.mm-tray').getBoundingClientRect();
check('tray ratio',Math.abs(box.width/box.height-1188/271)<.02);
check('close seal',Math.abs((bottom.top+bottom.height/2-paper.top)/paper.height-.936)<.01);
tap(menu.querySelector('.flee'));await sleep(380);
check('confirm',q('#quit-ov.show #btnStay')&&q('#fleeCost').textContent.length>0);
tap(q('#btnStay'));await sleep(520);
check('resume',JSON.stringify(poses())===JSON.stringify(rest));
// Exercise the action dock without spending the card or changing the settled hand.
G._sealRule='last_call';G._tell=_tellById('last_call');G.oF=[card('retort')];famRenderRow();_initTellHUD();
const crest=q('#tellBadge'),hand=q('#famRowO').getBoundingClientRect(),table=q('#screen-match').getBoundingClientRect();
check('curse art',crest.querySelector('.curse-eye')&&!crest.querySelector('img'));
check('hand centre',Math.abs(hand.left+hand.right-table.left-table.right)<2&&hand.left>crest.getBoundingClientRect().right);
G._sealRule=G._tell=null;G.oF=[];_initTellHUD();famRenderRow();
const saved=G.pF[0];G.pF[0]=card('double_or_nothing');famRenderRow();
tap(q('#famRowP .fcv'));await sleep(270);
const action=q('.cft-play')?.getBoundingClientRect();
check('dock',action&&action.top>innerHeight*.68&&getComputedStyle(q('#btnRoll')).visibility==='hidden');
tap(q('.cft-back'));
check('cancel dock',!q('#cardActions')&&G.pF[0].charges===2&&JSON.stringify(poses())===JSON.stringify(rest));
G.pF[0]=saved;famRenderRow();
const picked=[],pickup=SFX.commitAt,finish=SFX.complete;
let rows=0;
SFX.commitAt=n=>{picked.push(n);pickup(n);};
SFX.complete=()=>{rows++;finish();};
for(const d of G.pool)await keep(d);
refreshSelUI();
check('score feedback',picked.at(-1)===6&&rows===1,[picked,rows]);
SFX.commitAt=pickup;SFX.complete=finish;
const total=_bankQuote().amount;handleBank();check('paid',total===G.pPts&&total>1000,[total,G.pPts]);
const pace=FarkMarks.pace(q('#pScore'),G.pPts);check('beat',!!pace);witnesses.pace=pace;
// The player banks 2,000 and takes 50 from the rival's 2,200 at tier I.
check('net',G.pPts===2050&&G.oPts===2150,[G.pPts,G.oPts]);
check('transfer',q('#statusBot').textContent==='You took 50 · Pickpocket',q('#statusBot').textContent);
check('single',G.pBankHistory.length===1);
check('clean',await until(()=>!q('#tableMarks')&&!q('.live-print'),8500));
check('correct',q('#pScore').textContent===G.pPts.toLocaleString(),[G.pPts,q('#pScore').textContent]);
  return {verdict:true,verdicts,witnesses};
}catch(e){return {verdicts,witnesses,verdict:false,error:e.stack,phase:G?.phase};}
finally{if(speed)clearInterval(speed);}

    })();
    sampling=false;
    frames.sort((a,b)=>a-b);
    result.median=frames[frames.length>>1];result.p95=frames[Math.floor(frames.length*.95)];
    result.probe=probe.verdict||probe.error; result.paid=probe.witnesses?.paid;
    result.webgl=!!D3X.ready;
    result.ok=!!(probe.verdict&&result.webgl&&result.retained&&!result.online&&result.audio.join()==='206,2'&&
      !Object.keys(result).some(k=>k.endsWith('Missing')&&result[k].length));
  }catch(e){result.error=e.stack;}
  return result;
}
async function cleanup(){
  clearTimeout(timer);
  if(send)try{await Promise.race([send('Browser.close'),sleep(2000)]);}catch{}
  if(socket)try{socket.close();}catch{}
  if(browser&&!browser.killed)browser.kill();
  if(server){server.closeAllConnections();server.close();}
  // Delete only the unique directory created by this run, inside the OS temp root.
  const resolved=path.resolve(profile), tmp=path.resolve(os.tmpdir())+path.sep;
  if(resolved.startsWith(tmp)&&path.basename(resolved).startsWith('fark-baseline-')){
    for(let i=0;i<15;i++){try{fs.rmSync(resolved,{recursive:true,force:true});break;}catch{await sleep(200);}}
  }
}
timer=setTimeout(()=>{console.error('FAIL: baseline exceeded '+budgetMs+'ms');process.exitCode=1;cleanup().then(()=>process.exit(1));},budgetMs);
main().catch(e=>{process.exitCode=1;console.error(e.stack,errors,consoleErrors,requests.slice(-5));}).finally(cleanup);
