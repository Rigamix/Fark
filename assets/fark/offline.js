// Install only from the title. The artwork is stored on disk, not all decoded into RAM.
window.FarkOffline=(()=>{
  const supported=location.protocol!=='file:'&&'serviceWorker' in navigator&&window.isSecureContext;
  const standalone=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  let installed=false,busy=false,worker=null,label='',action=null,loaded=false;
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
  function ready(){set('Ready offline',check);}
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
  async function check(){
    if(busy)return;
    set('Checking for updates…');
    try{
      const r=await fetch('fark-pack.json',{cache:'no-store',signal:AbortSignal.timeout(6000)});
      if(!r.ok)throw Error('unavailable');
      const {id}=await r.json();
      message('status',p=>{
        if(p.id===id){set('Up to date');setTimeout(ready,1800);}
        else set('Download update',install);
      });
    }catch{ready();}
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
        busy=false;installed=true;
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
        installed=!!p.id;
        if(installed){ready();if(window.D3X?.ready)setTimeout(()=>D3X._warmTitle(),0);}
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
    if(!roomNext&&(!supported||(!standalone&&!navigator.serviceWorker.controller)))return;
    const paths=[];
    function add(dir,...names){for(const n of names)paths.push('Art/Assets/'+dir+'/optimized/'+n+'_opt.webp');}
    if(roomNext||name==='menu'||name==='shop'){
      if(name==='menu'&&!S?.pendingMatch)add('NewRun','bg','hand','shadow');
      const tier=TIERS[S?.run?.tier||0]||TIERS[0];
      const scene=_bossScene(tier,S?.run?.points||0);
      paths.push(scene.bg,scene.fg);
    }
    if(!roomNext&&(name==='gauntlet'||name==='menu')){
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
  return {paint,prepare,get local(){return installed;},get busy(){return busy;}};
})();
