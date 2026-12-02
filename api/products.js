import {getCatalog,getHiddenCategories} from '../lib/store.mjs';
import {publicCatalog} from '../lib/product-images.mjs';
import {readFile} from 'node:fs/promises';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 try{
  if(process.env.VERCEL_ENV==='preview'){
   const snapshot=JSON.parse(await readFile(new URL('../lib/generated-preview-catalog.json',import.meta.url),'utf8'));
   if(Array.isArray(snapshot))return res.status(200).json(snapshot);
  }
  const [catalog,hidden]=await Promise.all([getCatalog(),getHiddenCategories()]);
  return res.status(200).json(publicCatalog(catalog,hidden));
 }catch{return res.status(503).json({error:'Catalog unavailable'})}
}
