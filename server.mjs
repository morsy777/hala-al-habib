import http from 'node:http';
import products from './api/products.js';
import productImage from './api/product-image.js';
import admin from './api/admin.js';
import analytics from './api/analytics.js';
http.createServer(async(req,res)=>{res.status=n=>{res.statusCode=n;return res};res.json=d=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(d))};try{const pathname=new URL(req.url,'http://localhost').pathname;const handler=pathname==='/api/admin'?admin:pathname==='/api/products'?products:pathname==='/api/product-image'?productImage:pathname==='/api/analytics'?analytics:null;if(!handler)return res.status(404).json({error:'Not found'});let chunks=[],n=0;for await(const c of req){n+=c.length;if(n>600000)return res.status(413).json({error:'Too large'});chunks.push(c)}if(chunks.length)req.body=JSON.parse(Buffer.concat(chunks));await handler(req,res)}catch{return res.status(400).json({error:'Bad request'})}}).listen(Number(process.env.PORT)||3001,()=>console.log('Local API: http://localhost:3001'));
