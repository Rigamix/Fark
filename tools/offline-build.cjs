// Run against the final staged site, after image compression.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(process.argv[2] || '.');
const read = f => fs.readFileSync(path.join(root, f));
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const files = ['fark_proto.html','Fark_Intro.html','index.html','manifest.json','favicon.png'];
for (const tree of ['Art','assets']) for (const f of fs.readdirSync(path.join(root,tree),{recursive:true})) {
  const name = tree+'/'+f.split(path.sep).join('/');
  if (/^assets\/(_archive|audit|_mockups\/props)\//.test(name)) continue;
  if (/\.(webp|png|jpe?g|gif|avif|css|js|json|mp3|wav|ogg|m4a|svg|ttf|otf|woff2?|glb|wasm)$/i.test(name)) files.push(name);
}
const items = [], aliases = {};
const list = new Set(files);
const html = read('fark_proto.html').toString();
// Retired laboratory assets and earlier screens are still available
// online. Only omit specific unused families from the installation, never
// infer reachability from a filename search (bosses and props are dynamic).
const retired=[
  /^assets\/models\/dice\/(materials-v1|bevel-v2|finish-v1|pbr-v3)\.js$/,
  /^assets\/models\/die_uv_guide(_over_art)?\.png$/,
  /^assets\/(Characters_ART\/[^/]+|Environment_ART\/(gameover|gauntlet|levelUp|loadout|main_04|match)|Menu_Art\/(Gauntlet|Settings)|Night_Art\/plate_room2?|_mockups\/new_main\/bg)\.png$/,
  /^Art\/Assets\/(panel_main|Logo|FX\/Enchants\/FOG\/Fog_sprite)\.png$/,
  /^Art\/Assets\/(Win\/Standard\/optimized\/win_standard_|Loss\/optimized\/loss_standard_|Match\/Commoner\/optimized\/Table(?:Lit)?_opt\.webp)/,
];
const flatTitle=/\bvar HS_DEPTH\s*=\s*false;/.test(html);
if(flatTitle)
  retired.push(/^Art\/Assets\/Homescreen\/(zdepth\.png|optimized\/(zdepth|hs_layer_[^/]+|logo)_opt\.webp)$/);
const live=[html,read('manifest.json'),...files.filter(p=>/^assets\/fark\/.+\.(js|css)$/.test(p)).map(read)].join('\n');
for(const name of files.sort()) {
  // The optional depth renderer still contains its loader URL even when disabled.
  if(flatTitle&&name==='Art/Assets/Homescreen/hs_home_data.js')continue;
  if(retired.some(re=>re.test(name))&&!live.includes(name))continue;
  // Art has pre-rendered optimized twins. Preserve raw source URLs
  // for sprites / texture maps whose exact pixel geometry matters.
  const twin = name.replace(/\/([^/]+)\.png$/, '/optimized/$1_opt.webp');
  if(name.startsWith('Art/') && twin!==name && list.has(twin) &&
      !/\/(FX|Dice)\//.test(name) && !name.endsWith('/zdepth.png')
      && !html.includes(name)) {
    if(!retired.some(re=>re.test(twin))||live.includes(twin))aliases[name] = twin;
    continue;
  }
  const data=read(name);
  items.push([name,data.length,hash(data)]);
}
for (const file of ['assets/fark/offline.js','assets/fark/intro.js','assets/fark/bone.js','assets/vendor/three.min.js','assets/Audio/ambiance.mp3',
  'Art/Assets/Match/Commoner/optimized/Table_new_opt.webp','assets/models/die_glb.js']) {
  if (!items.some(([p])=>p===file)) throw new Error('Missing from offline pack '+file);
}
const worker=read('sw.js');
const id=hash(worker+JSON.stringify([items,aliases])).slice(0,20);
const bytes=items.reduce((s,i)=>s+i[1],0);
const write=(name,data)=>fs.writeFileSync(path.join(root,name),data);
write('fark-pack.json',JSON.stringify({id,bytes,items,aliases}));

console.log(id,items.length,'files,',Object.keys(aliases).length,'aliases,',Math.ceil(bytes/1e6),'MB');
