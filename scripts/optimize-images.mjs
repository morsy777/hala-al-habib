import sharp from 'sharp';
import {mkdir,readdir,writeFile,stat} from 'node:fs/promises';
import {join} from 'node:path';

const dir='public/assets', out=join(dir,'optimized-v2'), hero='hero-stuffed-dates.webp';
await mkdir(out,{recursive:true});
const names=(await readdir(dir)).filter(n=>n===hero||/^campaign-.*\.webp$/i.test(n));
if(!names.includes(hero))throw new Error('Missing original hero image');
const manifest={};
for(const name of names){
  const input=join(dir,name);
  const meta=await sharp(input).metadata();
  if(!meta.width)throw new Error('Image width unavailable: '+name);
  const sizes=name===hero?[480,768,1024,1254]:[160,320,480,768,1024];
  const widths=[...new Set(sizes.map(w=>Math.min(w,meta.width)).concat(meta.width))].sort((a,b)=>a-b);
  if(name===hero&&meta.width!==1254)throw new Error('Hero size changed; update responsive preload');
  const items=[];
  for(const width of widths){
    const filename=name.replace(/\.webp$/i,'-'+width+'.webp');
    const target=join(out,filename);
    await sharp(input).resize({width,withoutEnlargement:true}).webp({quality:width<=480?78:82,effort:5,alphaQuality:95}).toFile(target);
    items.push({width,path:'assets/optimized-v2/'+filename});
    console.log(name,width,(await stat(target)).size+' bytes');
  }
  manifest['assets/'+name]=items;
}
await writeFile('src/generated-images.json',JSON.stringify(manifest,null,2)+'\n');
