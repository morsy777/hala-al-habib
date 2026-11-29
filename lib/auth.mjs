import {createHmac,scryptSync,timingSafeEqual,randomBytes} from 'node:crypto';
const safe=(a,b)=>{let x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
export const configured=()=>Boolean(process.env.ADMIN_PASSWORD_HASH&&process.env.ADMIN_SESSION_SECRET?.length>=32);
export function checkPassword(password){if(!configured()||typeof password!=='string'||password.length>200)return false;const [salt,hash]=process.env.ADMIN_PASSWORD_HASH.split(':');if(!salt||!hash||!/^[0-9a-f]{128}$/i.test(hash))return false;return safe(scryptSync(password,salt,64).toString('hex'),hash)}
function mac(s){return createHmac('sha256',process.env.ADMIN_SESSION_SECRET).update(s).digest('hex')}
export function session(){const data=Date.now()+8*3600*1000+'.'+randomBytes(16).toString('hex');return data+'.'+mac(data)}
export function authorized(req){if(!configured())return false;let t=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('hala_session='))?.slice(13);if(!t)return false;const [exp,nonce,sig,...rest]=t.split('.');return !rest.length&&Number(exp)>Date.now()&&!!nonce&&!!sig&&safe(mac(exp+'.'+nonce),sig)}
export function cookie(token,maxAge=28800){return `hala_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${process.env.VERCEL?'; Secure':''}`}
