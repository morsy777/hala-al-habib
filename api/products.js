import {getCatalog} from '../lib/store.mjs';
export default async function handler(req,res){res.setHeader('Cache-Control','no-store');if(req.method!=='GET'){res.status(405).json({error:'Method not allowed'});return}try{res.status(200).json((await getCatalog()).filter(p=>p.active))}catch{res.status(503).json({error:'Catalog unavailable'})}}
