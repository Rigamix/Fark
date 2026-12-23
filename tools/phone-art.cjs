// Build from the unquantized painting. Never re-encode a lossy WebP or
// touch the checkout. Preserve paths, alpha, crop and layer registration.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const root=path.resolve(process.argv[2]||'');
if(path.basename(root)!=='_site'||!fs.existsSync(path.join(root,'fark_proto.html')))
  throw Error('Expected a staged _site');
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
async function run(){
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
    if(a.length!==b.length||a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/a.length>4){console.log('Preserving distinct export',name);continue;}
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
run().catch(e=>{console.error(e);process.exitCode=1});
