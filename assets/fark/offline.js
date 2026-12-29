// Install only from the title. The artwork is stored on disk, not all decoded into RAM.
window.FarkOffline=(()=>{
  const supported=location.protocol!=='file:'&&'serviceWorker' in navigator&&window.isSecureContext;
  const standalone=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  let installed=false,busy=false,worker=null,label='',action=null,loaded=false;
  let version=null,checking=false,lastProbe=0;
  const button=()=>document.getElementById('fkOffline');
  function paint(){
    const el=button();
    if(!el)return;
    el.hidden=!label;
    el.textContent=label;
    el.disabled=!action;
    el.onclick=action;
    const stage=el.parentElement;
    for(const child of stage.children)if(child!==el&&child.inert!==busy)child.inert=busy;
  }
  function set(text,fn){label=text;action=fn;paint();}
  function ready(){set('Ready offline',()=>check(false));}
  function retry(e){
    busy=false;
    set(e?.reason==='space'?'Storage full · retry':'Retry download',install);
    if(e?.detail)console.warn('Offline download:',e.detail);
  }
  function message(type,handler){
    const channel=new MessageChannel();
    let timer;
    const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>{channel.port1.close();retry();},type==='status'?8000:125000);};
    channel.port1.onmessage=e=>{
      clearTimeout(timer);
      if(e.data.pct==null)channel.port1.close();else arm();
      handler(e.data);
    };
    arm();
    worker.postMessage(type,[channel.port2]);
  }
  async function connect(){
    if(navigator.serviceWorker.controller?.scriptURL===new URL('./sw.js',location.href).href){worker=navigator.serviceWorker.controller;return;}
    const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
    worker=reg.active||(await navigator.serviceWorker.ready).active;
  }
  // Installed copies can lag behind the site. Keep playing immediately,
  // only offer a new build on the title, and never install it on resume.
  async function check(quiet){
    if(busy||!installed||!version||!document.querySelector('#screen-menu.active #fkOffline'))return;
    if(checking){if(!quiet)set('Checking for updates…');return;}
    if(quiet&&(!navigator.onLine||lastProbe&&Date.now()-lastProbe<90000))return;
    checking=true;lastProbe=Date.now();
    if(!quiet)set('Checking for updates…');
    try{
      const r=await fetch('fark-version.json',{cache:'no-store',signal:AbortSignal.timeout(6000)});
      if(!r.ok)throw Error('unavailable');
      const {id}=await r.json();
      if(!/^[a-f0-9]{20}$/.test(id))throw Error('version');
      if(id!==version)set('Download update',install);
      else if(!quiet||label==='Checking for updates…'){
        set('Up to date');
        setTimeout(()=>{if(label==='Up to date')ready();},1800);
      }else ready();
    }catch{if(!quiet||label==='Checking for updates…')ready();}
    finally{checking=false;}
  }
  function checkOnReturn(){
    if(!document.hidden&&label==='Ready offline')check(true);
  }
  async function install(){
    if(busy||!document.querySelector('#screen-menu.active #fkOffline'))return;
    busy=true;set('Saving offline…');
    try{
      navigator.storage?.persist?.().catch(()=>{});
      await connect();
      message('install',p=>{
        if(p.error)return retry(p);
        if(p.pct!=null)return set('Saving offline · '+p.pct+'%');
        busy=false;installed=true;version=p.id;
        if(p.changed&&document.querySelector('#screen-menu.active #fkOffline')){
          set('Opening game…');
          // Only an explicitly requested install can reload, never a game in progress.
          location.reload();
        }else ready();
      });
    }catch(e){retry(e);}
  }
  async function init(){
    if(!supported||loaded)return;
    loaded=true;
    if(!standalone&&!navigator.serviceWorker.controller){if(!/iP(hone|ad|od)/.test(navigator.userAgent))set('Save offline',install);return;}
    try{
      await connect();
      message('status',p=>{
        version=p.id;installed=!!version;
        if(installed){
          ready();if(window.D3X?.ready)setTimeout(()=>D3X._warmTitle(),0);
          setTimeout(checkOnReturn,1000);
        }
        else if(standalone&&!p.error&&document.querySelector('#screen-menu.active #fkOffline'))install();
        else set('Save offline',install);
      });
    }catch{set('Save offline',install);}
  }
  // Keep only a small set of upcoming paintings decoded. Never queue a decode during a roll.
  const pool=new Map();
  let pixels=0,sequence=0;
  function prepare(name){
    const token=++sequence;
    if(name==='match'){pool.clear();pixels=0;return;}
    // While the outcome or first deal is on screen, only warm the two
    // paintings the player will actually return to, including in a web tab.
    const roomNext=name==='result'||(name==='gauntlet'&&S?.run?._famFirstDraft);
    const bar=S?.run?.bar;
    const opening=(name==='menu'&&!S?.pendingMatch&&(bar||!_hasLiveRun()))||(name==='gauntlet'&&bar);
    if(!opening&&!roomNext&&(!supported||(!standalone&&!navigator.serviceWorker.controller)))return;
    const paths=[];
    function add(dir,...names){for(const n of names)paths.push('Art/Assets/'+dir+'/optimized/'+n+'_opt.webp');}
    if(opening){
      // Do not decode the shop or Grog while the new player is at the counter.
      const wins=bar?.won.length||0;
      if(name==='menu')paths.push('assets/fark/inn/'+(wins>=2?'challenge':'welcome')+'.webp');
      paths.push('assets/fark/tables/innkeeper.webp');
      if(wins===1)paths.push('assets/fark/inn/challenge.webp');
      if(wins>=2){paths.push('assets/fark/inn/innkeeper.webp');add('NewRun','bg','hand','shadow');}
    }else if(roomNext||name==='menu'||name==='shop'){
      if(name==='menu'&&S?.run?._famFirstDraft)add('NewRun','bg','hand','shadow');
      const tier=TIERS[S?.run?.tier||0]||TIERS[0];
      const scene=_bossScene(tier,S?.run?.points||0);
      paths.push(scene.bg,scene.fg);
    }
    if(!opening&&!roomNext&&(name==='gauntlet'||name==='menu')){
      paths.push('Art/Assets/Match/Commoner/optimized/Table_new_opt.webp?v=1');
      add('Panels','SitDown_panel_bg');
      if(name==='gauntlet')add('Store','Store_back','Store_char','Store_mid','Store_front','Store_tab_left','Store_tab_right');
    }
    async function next(){
      while(paths.length&&token===sequence&&!busy&&!document.hidden){
        const path=paths.shift();
        if(pool.has(path)){const im=pool.get(path);pool.delete(path);pool.set(path,im);continue;}
        const im=new Image();im.decoding='async';im.fetchPriority='low';im.src=path;
        try{await im.decode();}catch{continue;}
        if(token!==sequence)return;
        const size=im.naturalWidth*im.naturalHeight;
        if(size>5300000)continue;
        while(pool.size&&pixels+size>5300000){
          const oldest=pool.keys().next().value,prev=pool.get(oldest);
          pixels-=prev.naturalWidth*prev.naturalHeight;pool.delete(oldest);
        }
        pixels+=size;pool.set(path,im);
      }
    }
    if(window.requestIdleCallback)requestIdleCallback(next,{timeout:450});else setTimeout(next,100);
  }
  window.addEventListener('load',init,{once:true});
  window.addEventListener('online',()=>{lastProbe=0;checkOnReturn();});
  document.addEventListener('visibilitychange',checkOnReturn);
  return {paint,prepare,checkOnReturn,get local(){return installed;},get busy(){return busy;}};
})();
