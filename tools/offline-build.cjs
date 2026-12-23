// Run against the final staged site, after image compression.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(process.argv[2] || '.');
const read = f => fs.readFileSync(path.join(root, f));
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const files = ['fark_proto.html','index.html','manifest.json','favicon.png'];
for (const tree of ['Art','assets']) for (const f of fs.readdirSync(path.join(root,tree),{recursive:true})) {
  const name = tree+'/'+f.split(path.sep).join('/');
  if (/^assets\/(_archive|audit|_mockups\/props)\//.test(name)) continue;
  if (/\.(webp|png|jpe?g|gif|avif|css|js|json|mp3|wav|ogg|m4a|svg|ttf|otf|woff2?|glb|wasm)$/i.test(name)) files.push(name);
}
const items = [], aliases = {};
const list = new Set(files);
const html = read('fark_proto.html').toString();
for(const name of files.sort()) {
  // Art has pre-rendered optimized twins. Preserve raw source URLs
  // for sprites / texture maps whose exact pixel geometry matters.
  const twin = name.replace(/\/([^/]+)\.png$/, '/optimized/$1_opt.webp');
  if(name.startsWith('Art/') && twin!==name && list.has(twin) &&
      !/\/(FX|Dice)\//.test(name) && !name.endsWith('/zdepth.png')
      && !html.includes(name)) {
    aliases[name] = twin;
    continue;
  }
  const data=read(name);
  items.push([name,data.length,hash(data)]);
}
for (const file of ['assets/fark/offline.js','assets/vendor/three.min.js','assets/Audio/ambiance.mp3',
  'Art/Assets/Match/Commoner/optimized/Table_new_opt.webp','assets/models/die_glb.js']) {
  if (!list.has(file)) throw new Error('Missing '+file);
}
const worker=read('sw.js');
const id=hash(worker+JSON.stringify([items,aliases])).slice(0,20);
const bytes=items.reduce((s,i)=>s+i[1],0);
const write=(name,data)=>fs.writeFileSync(path.join(root,name),data);
write('fark-pack.json',JSON.stringify({id,bytes,items,aliases}));

console.log(id,items.length,'files,',Object.keys(aliases).length,'aliases,',Math.ceil(bytes/1e6),'MB');
