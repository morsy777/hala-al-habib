// Explicit one-off production migration; dry run by default.
import {createHash} from 'node:crypto';
import {redis} from '../lib/store.mjs';
import {inlineImage} from '../lib/product-images.mjs';
const buildMode=process.argv.includes('--build');
if(buildMode&&(process.env.VERCEL_ENV!=='production'||process.env.HALA_MIGRATE_IMAGES!=='1')){
 console.log('Production image migration not requested.');process.exit(0);
}
const apply=process.argv.includes('--apply')||buildMode;
if(apply&&process.env.VERCEL_ENV==='preview')throw Error('Production migration cannot run in preview');
const key='hala:catalog:v1';
const raw=await redis(['GET',key]);
if(!raw)throw Error('No stored catalog; nothing to migrate');
const products=JSON.parse(raw);
if(!Array.isArray(products))throw Error('Invalid stored catalog');
const inline=products.filter(p=>typeof p.image==='string'&&p.image.startsWith('data:'));
if(inline.some(p=>!inlineImage(p.image)))throw Error('Invalid legacy raster; no catalog changed');
console.log('Catalog products: '+products.length+'; inline raster images: '+inline.length);
if(!apply||!inline.length){console.log(apply?'No inline images remain; migration already complete.':'Dry run only; no uploads or database changes.');process.exit(0);}
if(!process.env.BLOB_READ_WRITE_TOKEN)throw Error('Blob storage not configured');
const {list,put}=await import('@vercel/blob');
const verified=new Map();
const next=[];
for(const p of products){
 const image=inlineImage(p.image);
 if(!image){next.push(p);continue;}
 let url=verified.get(image.hash);
 if(!url){
  // Reuse byte-identical preview uploads if already in the connected store.
  const filename=image.hash+'.'+image.ext;
  const previewPath='preview-catalog-v3/'+filename;
  const productPath='products/'+filename;
  const candidates=await list({token:process.env.BLOB_READ_WRITE_TOKEN,prefix:previewPath,limit:10});
  let file=candidates.blobs.find(x=>x.pathname===previewPath);
  if(!file){const existing=await list({token:process.env.BLOB_READ_WRITE_TOKEN,prefix:productPath,limit:10});file=existing.blobs.find(x=>x.pathname===productPath);}
  if(!file)file=await put(productPath,image.bytes,{token:process.env.BLOB_READ_WRITE_TOKEN,access:'public',addRandomSuffix:false,allowOverwrite:false,contentType:image.type,cacheControlMaxAge:31536000});
  url=file.url;
  if(typeof url!=='string'||!url.startsWith('https://'))throw Error('Invalid Blob URL');
  const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('Blob download verification failed');
  if(createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex')!==image.hash)throw Error('Blob checksum mismatch');
  verified.set(image.hash,url);
 }
 next.push({...p,image:url});
}
if(next.length!==products.length||next.some((p,i)=>Object.keys(products[i]).some(k=>k!=='image'&&JSON.stringify(p[k])!==JSON.stringify(products[i][k]))))throw Error('Catalog field verification failed');
const backup=key+':backup:blob:'+new Date().toISOString();
const applied=await redis(['EVAL',"local current=redis.call('GET',KEYS[1]); if current~=ARGV[1] then return 0 end; redis.call('SET',KEYS[2],current); redis.call('SET',KEYS[1],ARGV[2]); return 1",2,key,backup,raw,JSON.stringify(next)]);
if(Number(applied)!==1)throw Error('Concurrent catalog edit; original catalog not overwritten');
console.log('Verified and migrated '+inline.length+' images; original catalog backed up to '+backup);
