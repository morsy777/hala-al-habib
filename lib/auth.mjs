import {createHmac,scryptSync,timingSafeEqual,randomBytes} from 'node:crypto';
import {redis} from './store.mjs';
const key='hala:admin:password:v1';
const safe=(a,b)=>{let x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
export const configured=()=>Boolean(process.env.ADMIN_PASSWORD_HASH&&process.env.ADMIN_SESSION_SECRET?.length>=32);
const remote=()=>Boolean((process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL)&&(process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN));
let localHash;
async function currentHash(){if(!configured())throw Error('Admin credentials not configured');if(remote()){await redis(['SET',key,process.env.ADMIN_PASSWORD_HASH,'NX']);const value=await redis(['GET',key]);if(typeof value!=='string'||!value)throw Error('Credentials unavailable');return value}if(process.env.VERCEL)throw Error('Storage unavailable');return localHash||process.env.ADMIN_PASSWORD_HASH}
function valid(password,stored){if(typeof password!=='string'||password.length>200)return false;const [salt,hash]=stored.split(':');if(!salt||!hash||!/^[0-9a-f]{128}$/i.test(hash))return false;return safe(scryptSync(password,salt,64).toString('hex'),hash)}
export async function checkPassword(password){return configured()&&valid(password,await currentHash())}
function mac(s,hash){return createHmac('sha256',process.env.ADMIN_SESSION_SECRET).update(s+'.'+hash).digest('hex')}
export async function session(){const data=Date.now()+8*3600*1000+'.'+randomBytes(16).toString('hex');return data+'.'+mac(data,await currentHash())}
export async function authorized(req){if(!configured()||(process.env.VERCEL&&!remote()))return false;let t=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('hala_session='))?.slice(13);if(!t)return false;const [exp,nonce,sig,...rest]=t.split('.');return !rest.length&&Number(exp)>Date.now()&&!!nonce&&!!sig&&safe(mac(exp+'.'+nonce,await currentHash()),sig)}
export async function changePassword(oldPassword,newPassword){if(typeof newPassword!=='string'||newPassword.length<12||newPassword.length>128||newPassword===oldPassword)return 'Invalid new password';const old=await currentHash();if(!valid(oldPassword,old))return 'Invalid password';const salt=randomBytes(16).toString('hex'),next=salt+':'+scryptSync(newPassword,salt,64).toString('hex');if(remote()){const ok=await redis(['EVAL',"if redis.call('GET',KEYS[1]) == ARGV[1] then redis.call('SET',KEYS[1],ARGV[2]); return 1 else return 0 end",1,key,old,next]);if(Number(ok)!==1)return 'Password changed concurrently'}else localHash=next;return null}
export function cookie(token,maxAge=28800){return `hala_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${process.env.VERCEL?'; Secure':''}`}
