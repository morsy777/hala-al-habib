import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {inlineImage} from '../lib/product-images.mjs';
const output='lib/generated-preview-catalog.json';
if(process.env.VERCEL_ENV!=='preview'){await writeFile(output,'null\n');}
else {
 // Only read public data; the official Redis catalog is never written from preview.
 const response=await fetch('https://hala-al-habib.vercel.app/api/products',{signal:AbortSignal.timeout(20000),cache:'no-store'});
 if(!response.ok)throw Error('Public catalog snapshot unavailable');
 const products=await response.json();
 if(!Array.isArray(products)||!products.every(p=>p.active===true))throw Error('Invalid public catalog snapshot');
 const blobEnabled=Boolean(process.env.BLOB_READ_WRITE_TOKEN);
 const blob=blobEnabled?await import('@vercel/blob'):null;
 const folder='public/assets/preview-catalog-v3';
 if(!blobEnabled)await mkdir(folder,{recursive:true});
 const snapshot=[];let count=0;
 const urls=new Map();
 for(const p of products){
  const image=inlineImage(p.image);
  if(!image){snapshot.push(p);continue;}
  const filename=image.hash+'.'+image.ext;
  let url=urls.get(image.hash);
  if(!url){
   if(blobEnabled){
    const pathname='preview-catalog-v3/'+filename;
    const existing=await blob.list({token:process.env.BLOB_READ_WRITE_TOKEN,prefix:pathname,limit:10});
    const saved=existing.blobs.find(item=>item.pathname===pathname);
    const result=saved||await blob.put(pathname,image.bytes,{token:process.env.BLOB_READ_WRITE_TOKEN,access:'public',addRandomSuffix:false,allowOverwrite:false,contentType:image.type,cacheControlMaxAge:31536000});
    url=result.url;
    if(typeof url!=='string'||!url.startsWith('https://'))throw Error('Invalid Blob image URL');
    const check=await fetch(url,{signal:AbortSignal.timeout(20000),cache:'no-store'});
    if(!check.ok)throw Error('Blob image download verification failed');
    const hash=createHash('sha256').update(Buffer.from(await check.arrayBuffer())).digest('hex');
    if(hash!==image.hash)throw Error('Blob image checksum mismatch');
   }else{
    await writeFile(folder+'/'+filename,image.bytes);
    url='/assets/preview-catalog-v3/'+filename;
   }
   urls.set(image.hash,url);
  }
  snapshot.push({...p,image:url});count++;
 }
 await writeFile(output,JSON.stringify(snapshot)+'\n');
 console.log('Preview public snapshot: '+products.length+' products, '+count+' separate images, '+Buffer.byteLength(JSON.stringify(snapshot))+' JSON bytes; storage='+ (blobEnabled?'verified Vercel Blob':'local preview files (Blob not configured)'));
}
