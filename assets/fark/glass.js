// Use the original painting as the pane map. A narrow strip of dark lead
// overlaps the edge of each coloured piece. The opaque lead masks all light behind it.
const FarkGlass=(()=>{
  const cache=new Map();
  // Uneven hand-rolled glass. Make the height field and its slopes once.
  // The broad ripples stay fixed to the painting as the window passes over it.
  let relief;
  function ripple(){
    if(relief)return relief;
    const tile=document.createElement('canvas'),w=tile.width=180,h=tile.height=257;
    const ctx=tile.getContext('2d'),mask=ctx.createImageData(w,h);
    const height=new Float32Array(w*h),slope=new Float32Array(w*h);
    let seed=0x73746169;
    const smooth=t=>t*t*(3-2*t);
    for(const [size,amp] of [[33,1],[15,.51],[7,.24],[3,.066]]){
      const stride=Math.ceil((w+h*.25)/size)+2;
      const grid=new Float32Array(stride*(Math.ceil(h/size)+2));
      for(let i=0;i<grid.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        grid[i]=seed/2147483648-1;
      }
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const u=(x+y*.25)/size,v=y/size;
        const j=Math.floor(u)+stride*Math.floor(v),fx=smooth(u%1),fy=smooth(v%1);
        const a=grid[j]*(1-fx)+grid[j+1]*fx,b=grid[j+stride]*(1-fx)+grid[j+stride+1]*fx;
        height[x+y*w]+=amp*(a+(b-a)*fy);
      }
    }
    for(let i=w+1;i<height.length-w-1;i++){
      const dx=height[i+1]-height[i-1],dy=height[i+w]-height[i-w];
      const tilt=slope[i]=Math.tanh(5*dx+2.5*dy);
      // Narrow facets see the brightest part of the window.
      const catchLight=Math.max(0,1-Math.abs(tilt-.4)*4);
      mask.data[i*4+3]=255*(.22+.22*(1+tilt)+.56*catchLight*catchLight);
    }
    ctx.putImageData(mask,0,0);
    return relief={height,slope,w,mask:'url("'+tile.toDataURL()+'")'};
  }
  function panes(img){
    const key=img.currentSrc||img.src;
    if(cache.has(key))return cache.get(key);
    const c=document.createElement('canvas'),w=c.width=360,h=c.height=513;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0,w,h);
    const bump=ripple();
    const pixels=ctx.getImageData(0,0,w,h),v=pixels.data;
    const ink=new Float32Array(w*h),clamp=x=>Math.min(1,Math.max(0,x));
    for(let i=0;i<ink.length;i++){
      const j=i*4;
      // The source WebPs encode solid ink as 252–255. Preserve only
      // intentional antialiasing at the silhouette.
      ink[i]=clamp((83-Math.max(v[j],v[j+1],v[j+2]))/30)*clamp(v[j+3]/250);
    }
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      const i=x+w*y,j=i*4;
      if(!v[j+3])continue;
      const north=ink[i-w],west=ink[i-1],south=ink[i+w],east=ink[i+1];
      const lead=Math.max(ink[i],north,west,south,east,.56*ink[i+w+1],.56*ink[i-w-1],.56*ink[i+w-1],.56*ink[i-w+1]);
      const r=v[j],g=v[j+1],b=v[j+2],y0=(r+g*2+b)/4;
      const p=(x>>1)+(y>>1)*bump.w,tilt=bump.slope[p],depth=bump.height[p];
      const colour=1-lead;
      // More of the wood shows through thin areas. Solid lead gets neither
      // the surface shading nor the light moving behind the panes.
      const shade=1.26+.085*tilt-.068*depth;
      const shine=Math.max(0,tilt-.53)*55;
      v[j]=colour*(r*shade-y0*.12+shine)+lead*39;
      v[j+1]=colour*(g*shade-y0*.12+shine)+lead*26;
      v[j+2]=colour*(b*shade-y0*.12+shine)+lead*32;
      const opacity=.43+.13*(1-y0/255)+depth*.084+.036*tilt;
      v[j+3]=lead*Math.min(255,v[j+3]*255/250)+colour*v[j+3]*opacity;
    }
    ctx.putImageData(pixels,0,0);
    cache.set(key,c);
    return c;
  }
  function mount(img){
    if(!img.naturalWidth||!img.closest('.fcvIn'))return;
    try{
      const source=panes(img),layer=source.cloneNode(false);
      layer.className='glass-pane';
      layer.setAttribute('aria-hidden','true');
      layer.getContext('2d').drawImage(source,0,0);
      img.parentNode.querySelector('.glass-pane')?.remove();
      // Keep the ripple on the fixed mask. Inheriting a large data URI
      // through the moving glint forced a style rebuild on every tick.
      const light=img.parentNode.querySelector('.glass-light');
      light.style.webkitMaskImage=light.style.maskImage=relief.mask;
      img.after(layer);
    }catch{} // The painted image stays visible if canvas reads are unavailable.
  }
  // Adjacent facets share vertices. Their pivot is the emblem, so even a
  // moving card breaks from its own face without a rectangular flash.
  const rim=[[0,0],[39,0],[100,0],[100,34],[100,100],[68,100],[27,100],[0,77],[0,31]];
  const centers={royal_heist:[48,43],second_sunrise:[48,54],royal_ransom:[52,60],divine_grace:[49,48],last_laugh:[50,53]};
  function release(card,id,quiet){
    const face=card?.querySelector('.fcvIn'),img=face?.querySelector('img');
    if(!img)return;
    const box=face.getBoundingClientRect();
    if(!box.width)return;
    const host=document.createElement('div'),angle=getComputedStyle(card).rotate;
    const rad=(parseFloat(angle)||0)*Math.PI/180;
    const w=box.width/(Math.abs(Math.cos(rad))+1.425*Math.abs(Math.sin(rad)));
    host.className='glass-release';
    host.style.cssText='position:fixed;z-index:99960;pointer-events:none;aspect-ratio:911/1298;width:'+w+'px;left:'+(box.left+box.width/2)+'px;top:'+(box.top+box.height/2)+'px;translate:-50% -50%;rotate:'+angle;
    host.setAttribute('aria-hidden','true');
    document.body.appendChild(host);
    const life=quiet?165:970;
    setTimeout(()=>host.remove(),life+40);
    if(quiet){
      const copy=img.cloneNode(false);
      copy.removeAttribute('onload');
      host.appendChild(copy);
      copy.animate([{opacity:1},{opacity:0}],{duration:life,fill:'both'});
      return;
    }
    const [cx,cy]=centers[id];
    const snap={royal_heist:-9,second_sunrise:0,royal_ransom:5,divine_grace:0,last_laugh:11}[id];
    // A rematch winds the nine painted pieces back into the jester
    // before the whole mask tips out. The card itself stays spent.
    const again=id==='last_laugh';
    const flight=again?host.animate([
      {transform:'none'},
      {transform:'translateY(-60%) rotate(-9deg)',offset:.34},
      {transform:'translateY(-48%) rotate(7deg)',offset:.69,opacity:1},
      {transform:'translateY(-56%) rotate(-3deg)',offset:.82,opacity:1},
      {transform:'translateY(-26%) scale(.42)',opacity:0}
    ],{duration:life,fill:'both'}):
      host.animate([{transform:'none'},{offset:.26,transform:'translateY(-65%) rotate('+snap+'deg) scale(1.07)'},
      {transform:'translateY(-76%) rotate('+snap+'deg)'}],{duration:life,fill:'both'});
    // Follow the actual lift. The jester chimes as the pieces seal again.
    const impact=again?595:275;
    function hearGlass(){
      if(!host.isConnected||flight.playState==='idle')return;
      const t=flight.currentTime||0;
      if(t<impact)requestAnimationFrame(hearGlass);
      else if(t<impact+140&&typeof SFX!=='undefined')SFX.glass?.(again);
    }
    requestAnimationFrame(hearGlass);
    rim.forEach(([x,y],i)=>{
      const [a,b]=rim[(i+1)%rim.length],mx=(x+a)/2,my=(y+b)/2;
      const dx=mx-cx,dy=my-cy,spin=dx*.53+(i%2?18:-18);
      const shard=document.createElement('div');
      const edge=[cx+'% '+cy+'%',x+'% '+y+'%',a+'% '+b+'%'];
      shard.style.clipPath='polygon('+edge.join(',')+')';
      shard.style.transformOrigin=mx+'% '+my+'%';
      // Each fragment samples the same panes and lead as the whole card.
      const pane=face.querySelector('.glass-pane');
      if(pane){
        const piece=pane.cloneNode(false);
        piece.width=Math.min(pane.width,Math.ceil(w*2));
        piece.height=Math.round(piece.width*pane.height/pane.width);
        piece.getContext('2d').drawImage(pane,0,0,piece.width,piece.height);
        shard.appendChild(piece);
      }else shard.style.backgroundImage='url("'+img.src+'")';
      host.appendChild(shard);
      const lift=id==='second_sunrise'||id==='divine_grace';
      const delay=218+(lift?my:100-my)*1.1;
      if(again)shard.animate([
        {transform:'none'},
        {offset:.48,transform:'translate('+dx*.61+'%,'+dy*.5+'%) rotate('+spin+'deg) scaleX(.72)'},
        {offset:.86,transform:'translate('+-dx*.03+'%,'+-dy*.03+'%)'},
        {transform:'none'}
      ],{duration:500,delay:130+i*9,fill:'both'});
      else shard.animate([
        {transform:'none',opacity:1},
        {offset:.21,transform:'translate('+dx*.14+'%,'+dy*.1+'%) rotate('+spin*.12+'deg)',opacity:1},
        {offset:.53,transform:'translate('+dx*.48+'%,'+(dy*.35-6)+'%) rotate('+spin*.58+'deg) scaleX(.74)',opacity:.87},
        {transform:'translate('+dx*.74+'%,'+(dy*.5+(lift?-33:24))+'%) rotate('+spin+'deg) scale(.18,.62)',opacity:0}
      ],{duration:life-delay,delay,fill:'both'});
      const flash=document.createElement('i');shard.prepend(flash);
      flash.animate([{opacity:0},{opacity:.76,offset:.27},{opacity:0}],{duration:235,delay:delay+20+i%3*55,fill:'both'});
    });
  }
  return {mount,release};
})();