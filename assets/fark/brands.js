// The shop, dice, lane markers and moving illustrations use the same prints.
window.FK_ENCH_ICONS=Object.freeze({
  tithe:'assets/fark/signs/tithe.webp?v=2',
  ward:'assets/fark/signs/ward.webp?v=2',
  snare:'assets/fark/signs/snare.webp?v=2',
  break:'assets/fark/signs/break.webp?v=2',
  trade:'assets/fark/signs/trade.webp?v=2',
  snuff:'assets/fark/signs/snuff.webp?v=2',
  fog:'assets/fark/signs/fog.webp?v=2',
  quicksilver:'assets/fark/signs/quicksilver.webp?v=2'
});
window.FarkSigns=(()=>{
  const images=new Map();
  // One small painted atlas for candlelight, smoke and banks of fog. The
  // live die and the lingering table layers share a single download.
  let sheet;
  function hearth(){
    if(typeof Image==='undefined')return null;
    if(!sheet){
      sheet=new Image();sheet.src='assets/fark/signs/hearth.webp';
    }
    return sheet.naturalWidth===768&&sheet.naturalHeight===512?sheet:null;
  }
  let repaint=0;
  function get(id){
    const src=window.FK_ENCH_ICONS[id];
    if(!src||typeof Image==='undefined')return null;
    let im=images.get(id);
    if(!im){
      im=new Image();
      images.set(id,im);
      im.onload=()=>{
        if(window.D3X&&!repaint)repaint=requestAnimationFrame(()=>{
          repaint=0;
          window.D3X?._reskin?.();
          // A CSS die can have been painted before the print decoded.
          if(typeof D3!=='undefined')for(const d of D3.list||[]){
            if(d._waitingWing&&d.slot?.isConnected)D3._paint(d);
          }
        });
      };
      im.onerror=()=>images.delete(id);
      im.src=src;
    }
    return im.complete&&im.naturalWidth?im:null;
  }
  // The shop runs this on the die's own spin clock. All coordinates are local
  // to the open offer. Closing it also removes the painting on that frame.
  function inscribe(panel,chip,id){
    const source=panel?.querySelector('#stEnchPickIcon');
    const print=get(id);
    if(!source||!chip||!print)return;
    const b=panel.getBoundingClientRect(),from=source.getBoundingClientRect(),to=chip.getBoundingClientRect();
    if(!b.width||!b.height||!to.width)return;
    const canvas=document.createElement('canvas');
    const ratio=Math.min(2,Math.max(1.5,window.devicePixelRatio||1));
    const w=b.width,h=b.height,u=to.width;
    const ox=from.x-b.x+from.width/2,oy=from.y-b.y+from.height/2;
    const x=to.x-b.x+u/2,y=to.y-b.y+to.height*.31;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:61';
    const c=canvas.getContext('2d');if(!c)return;
    c.scale(ratio,ratio);
    c.imageSmoothingQuality='high';
    c.lineCap='round';
    panel.appendChild(canvas);
    const {sin,cos,PI}=Math,cl=n=>Math.max(0,Math.min(1,n));
    const colour=({ward:'#91d1c2',trade:'#a6d4c4',break:'#fde4bd',fog:'#d6e1df',quicksilver:'#dbe9f4'})[id]||'#ffc764';
    const dir=x<ox?-1:1;
    function path(t){
      const f=cl(t),dx=(x-ox)*f,dy=(y-oy)*f*f,arc=sin(PI*f);
      return [ox+dx+dir*arc*Math.min(u,w*.11),oy+dy-arc*u*.34];
    }
    return t=>{
      if(t>=1||!panel.isConnected){canvas.remove();return;}
      c.clearRect(0,0,w,h);
      const q=cl(t/.42),k=cl((t-.42)/.53);
      if(q>0&&k<.24){
        const p=q*q*(2-q),tail=Math.min(p,cl((q-.18)/.91+k));
        const [a,d]=path(p);
        const size=u*(.24+.57*sin(PI*q))*(1-k/.24);
        c.save();
        c.globalAlpha=cl(q*6)*(1-k/.24);
        for(let j=0;j<9;j++){
          const f=j/9;
          c.beginPath();c.moveTo(...path(tail+(p-tail)*f));c.lineTo(...path(tail+(p-tail)*(f+1/9)));
          c.strokeStyle=colour;c.lineWidth=.45+f*u*.045;c.stroke();
        }
        c.translate(a,d);c.rotate(dir*.48*sin(PI*p));
        c.drawImage(print,-size/2,-size/2,size,size);c.restore();
      }
      if(k<=0||k===1)return;
      const out=1-(1-k)**3;
      for(let j=0;j<9;j++){
        const a=2*PI*(j+.19)/9,r=u*(.28+out*(.37+(j%3)*.13));
        const span=u*(.055+.115*(j%2))*sin(PI*k)**.5;
        c.save();c.translate(x+cos(a)*r,y+sin(a)*r);
        c.globalAlpha=1-k*k;
        if(id==='fog'||id==='snuff'){
          c.rotate(a+PI/2);c.beginPath();c.moveTo(-span*1.8,0);c.quadraticCurveTo(0,-span,span*1.8,0);
          c.strokeStyle=colour;c.lineWidth=u*.045;c.stroke();
        }else if(id==='break'||id==='tithe'){
          c.rotate(a+out*1.7);c.fillStyle=colour;c.beginPath();
          c.ellipse(0,0,span*.66,span*.38,0,0,PI*2);c.fill();
        }else{
          c.rotate(a+(id==='trade'||id==='quicksilver'?1.2:0));
          c.fillStyle=j%2?colour:'#fff2c6';c.beginPath();
          c.moveTo(-span,0);c.lineTo(0,-span*.25);c.lineTo(span,0);c.lineTo(0,span*.25);c.fill();
        }
        c.restore();
      }
    };
  }
  return {get,inscribe,hearth};
})();
