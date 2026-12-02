import {getCatalog,getHiddenCategories} from '../lib/store.mjs';
import {inlineImage} from '../lib/product-images.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'&&req.method!=='HEAD')return res.status(405).json({error:'Method not allowed'});
 try{
  const query=new URL(req.url,'http://localhost').searchParams,id=query.get('id'),hash=query.get('v');
  if(!id||id.length>80||!hash||!(/^[a-f0-9]{64}$/.test(hash)))return res.status(400).json({error:'Invalid image'});
  const [catalog,hidden]=await Promise.all([getCatalog(),getHiddenCategories()]);
  const product=catalog.find(p=>p.id===id&&p.active&&!hidden.includes(p.category));
  const image=inlineImage(product?.image);
  if(!image||image.hash!==hash)return res.status(404).json({error:'Image not found'});
  res.setHeader('Content-Type',image.type);
  // Cache briefly on the CDN; don't retain a hidden product indefinitely.
  res.setHeader('Cache-Control','public, max-age=300, s-maxage=300');
  res.setHeader('Content-Length',String(image.bytes.length));
  return res.status(200).end(req.method==='HEAD'?undefined:image.bytes);
 }catch{return res.status(503).json({error:'Image unavailable'})}
}
