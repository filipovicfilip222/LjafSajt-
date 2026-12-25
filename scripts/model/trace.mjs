import sharp from 'sharp'; import potrace from 'potrace'; import fs from 'fs';
const src='logo.png';
// alpha -> black on white, 4x upscale for a smooth trace
const {data,info}=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const g=Buffer.alloc(info.width*info.height), l=Buffer.alloc(g.length);
for(let i=0;i<g.length;i++){g[i]=255-data[i*4+3]; l[i]=255-Math.round(data[i*4+3]*data[i*4]/255);}
const raw={raw:{width:info.width,height:info.height,channels:1}};
await sharp(g,raw).png().toFile('alpha.png'); await sharp(l,raw).png().toFile('lum.png');
const parts={spade:[0,0,826,760],word:[0,840,826,268]};
for(const [n,[x,y,w,h]] of Object.entries(parts)){
 const up=await sharp(l,raw).extract({left:x,top:y,width:w,height:h}).resize(w*4,h*4,{kernel:'lanczos3'}).blur(n=='spade'?3:1.6).png().toBuffer();
 await new Promise((r,j)=>potrace.trace(up,{threshold:128,turdSize:n=='spade'?120:260,optTolerance:n=='spade'?1.2:1.5,alphaMax:1.1},(e,svg)=>{if(e)return j(e);fs.writeFileSync(n+'.svg',svg);console.log(n,svg.length,(svg.match(/M/g)||[]).length);r()}));
 await sharp(n+'.svg').flatten({background:'#fff'}).resize(900).png().toFile(n+'-prev.png');
}
