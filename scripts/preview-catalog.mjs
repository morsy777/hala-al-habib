import {mkdir,writeFile} from 'node:fs/promises';
import {inlineImage} from '../lib/product-images.mjs';
const output='lib/generated-preview-catalog.json';
if(process.env.VERCEL_ENV!=='preview'){await writeFile(output,'null\n');}
else {
 // Read only the public active catalog. Never request admin data or write production.
 const response=await fetch('https://hala-al-habib.vercel.app/api/products',{signal:AbortSignal.timeout(20000),cache:'no-store'});
 if(!response.ok)throw Error('Public catalog snapshot unavailable');
 const products=await response.json();
 if(!Array.isArray(products)||!products.every(p=>p.active===true))throw Error('Invalid public catalog snapshot');
 const folder='public/assets/preview-catalog-v3';await mkdir(folder,{recursive:true});
 const snapshot=[];let count=0;
 for(const p of products){
  const image=inlineImage(p.image);
  if(image){
   const filename=image.hash+'.'+image.ext;
   await writeFile(folder+'/'+filename,image.bytes);
   snapshot.push({...p,image:'/assets/preview-catalog-v3/'+filename});count++;
  }else snapshot.push(p);
 }
 await writeFile(output,JSON.stringify(snapshot)+'\n');
 console.log('Preview public snapshot: '+products.length+' products, '+count+' separate images, '+Buffer.byteLength(JSON.stringify(snapshot))+' JSON bytes');
}
