// Reprint live upgradeable cards, side deals and boss signatures from the match renderer.
// Run from the project root with Playwright available and a local game server.
// Example: node tools/print-tiers.cjs http://127.0.0.1:8000/
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base=new URL(process.argv[2]);
assert.equal(base.protocol,'http:');
assert(['localhost','127.0.0.1','[::1]'].includes(base.hostname));
(async()=>{
  const browser=await chromium.launch({headless:true,args:['--disable-accelerated-2d-canvas','--mute-audio'],...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
  try{
    const page=await browser.newPage({serviceWorkers:'block'});
    await page.goto(new URL('fark_proto.html',base).href,{waitUntil:'load'});
    const output=await page.evaluate(async(ids)=>{
      const cards=FAM_CARDS.filter(d=>FAM_LIVE[d.id]&&famMaxTier(d)>1);
      for(const id of [...Object.keys(FarkMarks.bosses),...Object.keys(FarkMarks.deals)])cards.push({id,maxTier:1});
      const images={};
      if(!ids.length||ids.includes('tar_pit')){
        await Promise.all(FarkMarks.layers('tar_pit',1).map(img=>img.decode()));
        const cv=document.createElement('canvas');cv.width=cv.height=288;
        const ctx=cv.getContext('2d');ctx.translate(144,137);ctx.scale(4,4);
        FarkMarks.paint(ctx,'pitch',0,true);
        images.tar_marker=cv.toDataURL('image/webp',.97).split(',')[1];
      }
      for(const card of cards){
        const id=card.id;
        if(ids.length&&!ids.includes(id))continue;
        for(let tier=1;tier<=famMaxTier(card);tier++){
          await Promise.all(FarkMarks.layers(id,tier).map(img=>img.decode()));
          const cv=document.createElement('canvas');
          const deal=!!FarkMarks.deals[id];
          cv.width=deal?480:420;cv.height=deal?684:600;
          // Use the same software rasterizer on both reads of the loop seam.
          const ctx=cv.getContext('2d',{willReadFrequently:true});
          function draw(t){
            if(!FarkMarks.face(ctx,id,t,false,tier))throw Error('Artwork unavailable for '+id);
            return cv.toDataURL('image/webp',deal ? .95 : .94);
          }
          const url=draw(0);
          if(url!==draw(1)||!url.startsWith('data:image/webp;base64,'))throw Error('Invalid print for '+id);
          images[id+(tier>1?'-'+tier:'')]=url.split(',')[1];
        }
      }
      return images;
    },process.argv.slice(3));
    for(const [name,data] of Object.entries(output)){
      assert(/^[a-z_]+(-[23])?$/.test(name));
      fs.writeFileSync((name==='tar_marker'?'assets/fark/':'assets/fark/faces/')+name+'.webp',Buffer.from(data,'base64'));
    }
    console.log(Object.keys(output).length,'card faces printed');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
