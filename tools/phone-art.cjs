// Build from the unquantized painting. Never re-encode a lossy WebP or
// touch the checkout. Preserve paths, alpha, crop and layer registration.
const fs=require('node:fs'),path=require('node:path');
function budget(name){
  if(/^Backgrounds\/MAIN\/|^(Store|NewRun)\/optimized\/(?!dice_row)/.test(name))return [810,1440,86];
  if(/^Match\/Commoner\/Props\//.test(name))return [304,320,86];
  if(/^Match\/Commoner\/optimized\/Table/.test(name))return [900,1676,88];
  if(/^(Shelf|GameOver|LastOrders|Panels)\//.test(name))return [850,1792,87];
  if(/^Homescreen\/optimized\/(bg|logo_new)_/.test(name))return [910,1660,87];
  if(/^Frames\/Patrons\/optimized\/(bg_|frame_)/.test(name))return [336,610,90];
  if(/^(Feats|Badges|traits|Enchants)\//.test(name))return [280,300,88];
  if(/^Icons\//.test(name))return [320,320,90];
  // Keep score masks, portraits, cards, pixel-addressed effect sheets
  // and texture maps at authored resolution.
}
// A localized change to a painted icon can vanish into the average of a
// whole canvas. Compare small overlapping regions as well as the full frame.
// The samples are 64 x 64 RGB, flattened on the same warm background.
function samePainting(a,b){
  const side=64,tile=8;
  if(a.length!==side*side*3||b.length!==a.length)return false;
  const diff=new Uint16Array(side*side);
  let total=0;
  for(let i=0;i<a.length;i++){
    const d=Math.abs(a[i]-b[i]);
    diff[Math.floor(i/3)]+=d;
    total+=d;
  }
  if(total>4*a.length)return false;
  for(let y=0;y<=side-tile;y+=4)for(let x=0;x<=side-tile;x+=4){
    let area=0;
    for(let row=y;row<y+tile;row++)for(let col=x;col<x+tile;col++)area+=diff[row*side+col];
    if(area>20*tile*tile*3)return false;
  }
  return true;
}
async function run(){
  const root=path.resolve(process.argv[2]||'');
  if(path.basename(root)!=='_site'||!fs.existsSync(path.join(root,'fark_proto.html')))
    throw Error('Expected a staged _site');
  const sharp=require('sharp');
  let before=0,after=0,bBytes=0,aBytes=0,count=0;
  const tree=path.join(root,'Art/Assets');
  for(const rel of fs.readdirSync(tree,{recursive:true})){
    const name=rel.split(path.sep).join('/');
    if(!name.endsWith('_opt.webp'))continue;
    const rules=budget(name);if(!rules)continue;
    const file=path.join(tree,name),master=file.replace(/[/\\]optimized[/\\]([^/\\]+)_opt\.webp$/,path.sep+'$1.png');
    if(master===file||!fs.existsSync(master))continue;
    const original=fs.readFileSync(file);
    const src=await sharp(master).metadata(),dst=await sharp(original).metadata();
    const [w,h,quality]=rules;
    if(dst.width<=w&&dst.height<=h)continue;
    if(src.pages>1||dst.pages>1||Math.abs(src.width/src.height-dst.width/dst.height)>.003)continue;
    const scale=Math.min(w/dst.width,h/dst.height);
    const width=Math.round(dst.width*scale),height=Math.round(dst.height*scale);
    // A deliberately different master can sit next to a hand-corrected
    // export. Compare premultiplied thumbnails before trusting the source.
    const sample=f=>sharp(f).resize(64,64,{fit:'fill'}).flatten({background:'#765840'}).removeAlpha().raw().toBuffer();
    const [a,b]=await Promise.all([sample(original),sample(master)]);
    if(!samePainting(a,b)){console.log('Preserving distinct export',name);continue;}
    const data=await sharp(master).resize(width,height,{fit:'fill'}).webp({quality,alphaQuality:94,effort:5,smartSubsample:true}).toBuffer();
    const n=fs.statSync(file).size;
    if(data.length>n*1.08)continue;
    const check=await sharp(data).metadata();
    if(check.width!==width||check.height!==height||dst.hasAlpha&&!check.hasAlpha)continue;
    before+=dst.width*dst.height;after+=width*height;bBytes+=n;aBytes+=data.length;
    fs.writeFileSync(file,data);count++;
  }
  console.log('Resized images',count,'pixels',before,'->',after,'bytes',bBytes,'->',aBytes);
  if(!count||before<=after)throw Error('No phone art generated');
}
module.exports={samePainting};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
