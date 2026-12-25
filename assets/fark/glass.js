// Use the original painting as the pane map. A narrow strip of dark lead
// overlaps the edge of each coloured piece. The opaque lead masks all light behind it.
const FarkGlass=(()=>{
  const cache=new Map();
  function panes(img){
    const key=img.currentSrc||img.src;
    if(cache.has(key))return cache.get(key);
    const c=document.createElement('canvas'),w=c.width=360,h=c.height=513;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0,w,h);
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
      // Dark, solid came. Bright, thin panes transmit more of the table.
      const colour=1-lead;
      v[j]=colour*(r*1.17-y0*.09)+lead*39;
      v[j+1]=colour*(g*1.17-y0*.09)+lead*26;
      v[j+2]=colour*(b*1.17-y0*.09)+lead*32;
      v[j+3]=lead*Math.min(255,v[j+3]*255/250)+colour*v[j+3]*(.66+.07*(1-y0/255));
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
    host.animate([{transform:'none'},{offset:.26,transform:'translateY(-65%) rotate('+snap+'deg) scale(1.07)'},
      {transform:'translateY(-76%) rotate('+snap+'deg)'}],{duration:life,fill:'both'});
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
      shard.animate([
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