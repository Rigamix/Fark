'use strict';
// Inspect the actual HUD ring in a match. The sheet uses the same CSS and
// artwork at native resolution, so it catches misplaced expressions too.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
   args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--disable-audio-output']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  await require('./mute-test-page.cjs')(p);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',x=>{if(x.status()>=400&&x.url().includes('fark/regulars/'))errors.push(x.url())});
  p.setDefaultTimeout(14000);
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof launchSeat==='function'&&!!S);
  await p.waitForTimeout(900);
  const i=await p.evaluate(()=>{
   _getS();S.run=_freshRun();S.run.starter='jade';S.settings.reducedMotion=false;
   _ensureNight();
   const n=S.run.night,i=n.handicapSeat===0?1:0;
   n.roster[i]._art='Twill';save();showScreen('gauntlet');return i;
  });
  await p.waitForTimeout(1050);
  await p.evaluate(i=>launchSeat(i),i);
  const selector='#tokOImg .patron-expression';
  await p.waitForFunction(sel=>G?.phase==='idle'&&document.querySelectorAll(sel).length===3,selector);
  await p.waitForTimeout(900);
  const read=()=>p.evaluate(()=>Array.from(document.querySelectorAll('#tokOImg .patron-face>*'),el=>Number(getComputedStyle(el).opacity)));
  const active=async n=>{await p.waitForTimeout(175);assert.deepEqual(await read(),[0,1,2,3].map(i=>+(i===n)))};
  await p.evaluate(()=>{FarkRegulars.pose('ownBank');FarkRegulars.pose('talk');FarkRegulars.hush()});
  await active(2);
  await p.evaluate(()=>FarkRegulars.pose('caught'));
  await active(3);
  await p.waitForTimeout(1550);
  await active(0);
  await p.evaluate(()=>FarkRegulars.pose('talk'));
  await active(1);
  await p.evaluate(()=>FarkRegulars.hush());await active(0);
  await p.evaluate(()=>{S.settings.reducedMotion=true;FarkRegulars.pose('ownBank')});await active(0);
  await p.evaluate(()=>{S.settings.reducedMotion=false;_patronCueClear()});
  assert.equal(await p.locator(selector).count(),0);
  // Exercise a mount that is superseded before the image finishes loading.
  const count=await p.evaluate(async()=>{
   const ring=document.querySelector('#tokOImg'),face=ring.firstElementChild;
   const art=face.firstElementChild;
   const drew=()=>new Promise(r=>requestAnimationFrame(r));
   const sheet=document.createElement('section');
   sheet.style.cssText='position:fixed;left:0;top:0;background:#211610;color:#f8ecd4;z-index:9999999;display:grid;grid-template-columns:repeat(3,330px);padding:10px';
   sheet.id='faces';
   document.body.append(sheet);
   FarkRegulars.mount('Tuck',face,art);
   for(const id of PT_ART_POOL){
    _patronFrameApply(ring,id);
    FarkRegulars.mount(id,face,art);
    const img=new Image();img.src=PT_CHAR+id+PT_CHAR_EXT;await img.decode();
    for(let i=0;i<80&&face.children.length!==4;i++)await drew();
    if(face.children.length!==4||!face.lastElementChild.style.backgroundImage.includes('/'+id+'.webp'))throw Error('Bad expression '+id);
    const line=document.createElement('div');line.style.cssText='display:flex;align-items:center;gap:5px;height:69px';
    const name=document.createElement('span');name.textContent=id;name.style.cssText='width:57px;font:13px sans-serif';
    line.append(name);
    for(let i=0;i<4;i++){
     const port=ring.cloneNode(false),w=ring.getBoundingClientRect().width;
     port.removeAttribute('id');port.style.cssText+=';position:relative;inset:auto;transform:none;width:'+w+'px;height:'+w+'px;flex-shrink:0;overflow:hidden;border-radius:50%;background-color:#614531';
     const orig=face.children[i],child=i?orig.cloneNode():img.cloneNode();
     const style=getComputedStyle(orig);
     // Keep the bottom edge under the trim, even during a small nod.
     if(i&&orig.getBoundingClientRect().bottom<face.getBoundingClientRect().bottom-face.offsetHeight*.03)throw Error(id+' pose '+i+' cut off');
     for(const key of ['position','width','height','objectPosition','objectFit','transform','transformOrigin','filter','scale','translate','left','top'])child.style[key]=style[key];
     child.style.opacity='1';child.style.transition='none';port.append(child);line.append(port);
    }
    sheet.append(line);
   }
   _patronCueClear();return PT_ART_POOL.length;
  });
  assert(count>=30);assert.equal(await p.locator(selector).count(),0);
  if(process.env.SCREEN_DIR){
   await p.setViewportSize({width:1020,height:760});await p.waitForTimeout(200);
   await p.locator('#faces').screenshot({path:path.join(process.env.SCREEN_DIR,'reactions.png')});
  }
  assert.deepEqual(errors,[]);
  console.log(count,'portrait strips verified, priority, return, reduced motion and cleanup passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
