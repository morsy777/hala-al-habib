// Run explicitly in a trusted server environment. Default is read-only dry run.
import {redis} from '../lib/store.mjs';
import {inlineImage,persistProductImage} from '../lib/product-images.mjs';
const key='hala:catalog:v1';
const raw=await redis(['GET',key]);
if(!raw)throw Error('No stored catalog; nothing to migrate');
const products=JSON.parse(raw);
if(!Array.isArray(products))throw Error('Invalid stored catalog');
const count=products.filter(p=>inlineImage(p.image)).length;
console.log('Catalog products: '+products.length+'; inline raster images: '+count);
if(process.argv.includes('--apply')&&count){
 if(process.env.VERCEL_ENV==='preview')throw Error('Production migration cannot run in preview');
 if(!process.env.BLOB_READ_WRITE_TOKEN)throw Error('Blob token not configured');
 const next=[];
 for(const p of products)next.push(inlineImage(p.image)?{...p,image:await persistProductImage(p.image)}:p);
 const backup=key+':backup:'+new Date().toISOString();
 // Atomically verify the old value, back it up, and replace it. Never overwrite concurrent edits.
 const applied=await redis(['EVAL',"local current=redis.call('GET',KEYS[1]); if current~=ARGV[1] then return 0 end; redis.call('SET',KEYS[2],current); redis.call('SET',KEYS[1],ARGV[2]); return 1",2,key,backup,raw,JSON.stringify(next)]);
 if(Number(applied)!==1)throw Error('Catalog changed concurrently; no catalog data overwritten');
 console.log('Migration applied; original catalog backed up to '+backup);
}else console.log('Dry run only: no uploads and no catalog changes.');
