import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const seed=JSON.parse(await readFile(new URL('./catalog.json',import.meta.url),'utf8'));
const local=fileURLToPath(new URL('../.local/catalog.json',import.meta.url));
const key='hala:catalog:v1';
const remote=()=>Boolean((process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL)&&(process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN));
export async function redis(cmd){const r=await fetch((process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL),{method:'POST',headers:{Authorization:`Bearer ${(process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN)}`,'Content-Type':'application/json'},body:JSON.stringify(cmd)});if(!r.ok)throw Error('Storage unavailable');const d=await r.json();if(d.error)throw Error('Storage error');return d.result;}
export function writable(){return remote()||!process.env.VERCEL}
export async function getCatalog(){if(remote()){let val=await redis(['GET',key]);return val?JSON.parse(val):structuredClone(seed)}if(process.env.VERCEL)return structuredClone(seed);try{return JSON.parse(await readFile(local,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e;return structuredClone(seed)}}
export async function setCatalog(data){if(remote()){await redis(['SET',key,JSON.stringify(data)]);return;}if(process.env.VERCEL)throw Error('Configure persistent storage first');await mkdir(path.dirname(local),{recursive:true});const tmp=local+'.'+randomBytes(8).toString('hex');await writeFile(tmp,JSON.stringify(data));await rename(tmp,local)}
export function validate(p){if(!p||typeof p!=='object')throw Error('Invalid product');const str=(v,n)=>{if(typeof v!=='string'||!v.trim()||v.length>n)throw Error('Invalid field');return v.trim()};const price=p.price===null?null:Number(p.price),discount=Number(p.discount??0);if(price!==null&&(!Number.isSafeInteger(price)||price<0||price>1000000))throw Error('Invalid price');if(!Number.isInteger(discount)||discount<0||discount>99)throw Error('Invalid discount');const image=str(p.image,500000);if(!/^(assets\/[a-z0-9-]+\.webp$|https:\/\/[^\s]+$|data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$)/i.test(image))throw Error('Invalid image');const offerUntil=p.offerUntil?new Date(p.offerUntil).toISOString():null;return {offerUntil,id:str(p.id,80),name:str(p.name,120),category:str(p.category,80),weight:str(p.weight,120),price,discount,image,active:p.active===true}}
export async function rateLimit(ip){if(!remote())return null;const k='hala:login:'+ip;const n=await redis(['INCR',k]);if(n===1)await redis(['EXPIRE',k,900]);return n>8}
