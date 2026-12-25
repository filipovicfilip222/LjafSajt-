import sharp from 'sharp'; import fs from 'fs'; import zlib from 'zlib';
const R=process.argv[2]||'../..', P=JSON.parse(fs.readFileSync('out/paths.json')), W=JSON.parse(fs.readFileSync('out/word.json'));
fs.writeFileSync(R+'/public/pik.bin', zlib.gzipSync(fs.readFileSync('out/pik.bin'),{level:9}));
fs.mkdirSync(R+'/src/data',{recursive:true});
fs.writeFileSync(R+'/src/data/pik.ts',`/* Generisano iz logoa (scripts/model). Ne menjati ručno. */\nexport const SILUETA = ${JSON.stringify(P.sil)};\nexport const LAK = ${JSON.stringify(P.lac)};\nexport const LINIJA = ${JSON.stringify(P.scar)};\nexport const POTPIS = ${JSON.stringify(W)};\n`);
const svg=(inner,vb,w,h=w)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${inner}</svg>`);
const pik=(o='')=>`<g ${o}><path d="${P.sil}" fill="#f4f3ef"/><path fill-rule="evenodd" d="${P.lac}" fill="#0a0a0b"/><path d="${P.scar}" fill="#0a0a0b"/></g>`;
// shadow: soft silhouette, white on black (alphaMap reads green)
await sharp(svg(`<rect x="-150" y="-150" width="300" height="300" fill="#000"/><path d="${P.sil}" fill="#fff"/>`,'-200 -200 400 400',256)).blur(11).linear(1.04,-6).resize(112,112).grayscale().png({compressionLevel:9}).toFile(R+'/public/senka.png');
// icons: card-white tile so the black spade reads on dark and light tabs
const tile=(r,s)=>`<rect x="-120" y="-120" width="240" height="240" rx="${r}" fill="#f4f3ef"/>${pik(`transform="scale(${s})"`)}`;
for(const [n,z,r,s] of [['icon-192.png',192,46,1],['icon-512.png',512,46,1],['icon-maskable-512.png',512,0,.78],['apple-touch-icon.png',180,0,.95]])
  await sharp(svg(tile(r,s),'-120 -120 240 240',z)).png({compressionLevel:9,palette:true}).toFile(`${R}/public/${n}`);
const ico=await sharp(svg(tile(40,1.05),'-120 -120 240 240',48)).png().toBuffer();
const hd=Buffer.alloc(22); hd.writeUInt16LE(1,2); hd.writeUInt16LE(1,4); hd[6]=48; hd[7]=48; hd.writeUInt16LE(1,10); hd.writeUInt16LE(32,12); hd.writeUInt32LE(ico.length,14); hd.writeUInt32LE(22,18);
fs.writeFileSync(R+'/public/favicon.ico',Buffer.concat([hd,ico]));
for(const f of ['public','src/data']) for(const x of fs.readdirSync(R+'/'+f)) console.log(f+'/'+x, fs.statSync(R+'/'+f+'/'+x).size);
