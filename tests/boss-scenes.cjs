// Both the tavern and its challenge panel use the same foreground. Test
// the actual resolver and shipped artwork, including lost progress.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {TIERS}=require('../tools/run-rules.cjs')();
const root=path.resolve(__dirname,'..'),art='Art/Assets/Backgrounds/MAIN/';
const html=fs.readFileSync(path.join(root,'fark_proto.html'),'utf8');
const source=html.slice(html.indexOf('function _bossScene('),html.indexOf('function _ptRoom('));
const {scene,recover}=Function('FK_ART',source+'\nreturn {scene:_bossScene,recover:_bossArtFallback}')({bossBg:art});
const paintings=new Set(),frames=new Set();
for(const tier of TIERS){
  const need=tier.pointsNeeded,half=Math.ceil(need/2),boss=tier.boss.name;
  const frame=scene(tier,need).frame;
  assert.equal(frame,'assets/fark/frames/'+boss.toLowerCase()+'.webp');
  const pic=fs.readFileSync(path.join(root,frame));
  assert.equal(pic.toString('ascii',8,16),'WEBPVP8X');
  assert(pic[20]&16,'frame needs alpha');
  assert.deepEqual([pic.readUIntLE(24,3)+1,pic.readUIntLE(27,3)+1],[752,1488]);
  frames.add(pic.toString('base64'));
  for(const pts of [0,half-1,half,need,need+1,need-1,0]){
    assert.equal(scene(tier,pts).frame,frame);
    const {pose,ready,fg,bg}=scene(tier,pts);
    assert.equal(pose,pts>=need?'ready':pts>=half?'curious':'idle',boss+' at '+pts);
    assert.equal(ready,pts>=need);
    assert(fg.startsWith(art+boss+'/optimized/')&&fg.endsWith('_'+pose+'_opt.webp'));
    assert(fs.existsSync(path.join(root,bg)),bg);
    const file=fs.readFileSync(path.join(root,fg));
    assert.equal(file.toString('ascii',12,16),'VP8X');
    assert(file[20]&16,fg+' needs transparency');
    assert.equal((file.readUIntLE(24,3)+1)*16,(file.readUIntLE(27,3)+1)*9,fg+' must match room');
    paintings.add(fg);
    // Losing a request can replace a pose but never change the game gate.
    const panel={classList:{contains:name=>name==='bp-portrait'},dataset:{pose}};
    const img={src:fg,getAttribute(key){return this[key]},dataset:{pose},parentElement:panel,isConnected:true};
    if(!ready){
      recover(img);
      assert.equal(img.src,scene(tier,need).fg);
      assert.equal(panel.dataset.pose,'ready');
      assert.equal(scene(tier,pts).ready,false);
    }
    recover(img);
    assert(img.src.endsWith('_ready.png')&&fs.existsSync(path.join(root,img.src)));
    assert.equal(img.onerror,null);
    img.src=bg;
    recover(img);
    assert(img.src.endsWith('_env_BG.png')&&fs.existsSync(path.join(root,img.src)));
  }
}
assert.equal(paintings.size,24);
assert.equal(frames.size,8);
console.log('All 8 bosses have 3 distinct transparent paintings and same-host fallbacks.');

const rules=require('../assets/fark/rules.js');
const text=html.slice(html.indexOf('function _tableCue('),html.indexOf('function _updateTellHUD('));
const cue=Function('FarkRules',text+'\nreturn _tableCue;')(rules);
function reminder(i,rolls=0,balance=45,extra={},buff=false,early=false){
  return cue(TIERS[i].boss.tell,rolls,extra,balance,buff,early);
}
assert.equal(reminder(1),'500+ to bank');
assert.deepEqual([0,1,2,3].map(n=>reminder(0,n)),['2 rolls to bank','1 more roll','Bank open','Bank open']);
assert.equal(reminder(0,1,45,{},false,true),'Bank open');
assert.equal(reminder(2),'15% die theft');
assert.deepEqual([15,5,2,0,-2].map(g=>reminder(3,0,g)),['5g per roll','5g per roll','2g per roll','Free rolls','Free rolls']);
assert.deepEqual([0,1,2,3,4].map(n=>reminder(4,n)),['3 rolls left','2 rolls left','1 roll left','Hot Dice only','Hot Dice only']);
assert.equal(reminder(5),'Dice powers off');
assert.equal(reminder(6),'Play as usual');
assert.equal(reminder(6,0,45,{},true),'Enchants boosted');
assert.equal(reminder(7),'No minimum');
assert.equal(reminder(7,0,45,{lastNpcBank:1550}),(1550).toLocaleString()+'+ to bank');
console.log('All eight table reminders use the current gate, roll, purse or opponent bank.');
