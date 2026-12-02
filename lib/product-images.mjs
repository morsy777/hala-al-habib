import {createHash} from 'node:crypto';

export function inlineImage(value){
 if(typeof value!=='string')return null;
 const match=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(value);
 if(!match)return null;
 const type=match[1].toLowerCase(),bytes=Buffer.from(match[2],'base64');
 if(!bytes.length||bytes.length>375000)return null;
 // Only known raster signatures; never serve executable or SVG content.
 const valid=type==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:type==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP';
 if(!valid)return null;
 return {bytes,type:'image/'+type,ext:type==='jpeg'?'jpg':type,hash:createHash('sha256').update(bytes).digest('hex')};
}
export function publicCatalog(products,hidden=[]){
 return products.filter(p=>p.active&&!hidden.includes(p.category)).map(p=>{
  const image=inlineImage(p.image);
  return image?{...p,image:'/api/product-image?id='+encodeURIComponent(p.id)+'&v='+image.hash}:p;
 });
}
export async function persistProductImage(value,{prefix='products',putImage}={}){
 const image=inlineImage(value);
 if(!image){if(typeof value==='string'&&value.startsWith('data:'))throw Error('Invalid raster image');return value;}
 if(!putImage&&!process.env.BLOB_READ_WRITE_TOKEN){if(process.env.VERCEL_ENV==='production')throw Error('Blob storage not configured');return value;}
 const put=putImage||(await import('@vercel/blob')).put;
 const result=await put(prefix+'/'+image.hash+'.'+image.ext,image.bytes,{token:process.env.BLOB_READ_WRITE_TOKEN,access:'public',addRandomSuffix:true,contentType:image.type,cacheControlMaxAge:31536000});
 if(typeof result.url!=='string'||!result.url.startsWith('https://'))throw Error('Invalid image upload response');
 return result.url;
}
