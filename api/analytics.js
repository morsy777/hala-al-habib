import {authorized} from '../lib/auth.mjs';
const projectId='prj_7Ta4fvO3KTqjEXfQJDyTVKCbNjBz';
const teamId='team_wcchbTiEXfHjBXbPL058EZRp';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('Vary','Cookie');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 try{if(!(await authorized(req)))return res.status(401).json({error:'Unauthorized'})}catch{return res.status(503).json({error:'Session unavailable'})}
 const token=process.env.VERCEL_ANALYTICS_TOKEN;
 if(!token)return res.status(503).json({error:'Analytics token not configured'});
 const days=new URL(req.url,'http://localhost').searchParams.get('days')==='30'?30:7;
 const until=new Date(),since=new Date(until.getTime()-days*86400000);
 async function query(endpoint,by){
  const url=new URL('https://api.vercel.com/v1/query/web-analytics/visits/'+endpoint);
  for(const [k,v] of Object.entries({projectId,teamId,since:since.toISOString(),until:until.toISOString()}))url.searchParams.set(k,v);
  if(by){url.searchParams.set('by',by);url.searchParams.set('limit',String(by==='day'?days+1:10))}
  const r=await fetch(url,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000),cache:'no-store'});
  if(!r.ok)throw Error('Analytics unavailable');
  return (await r.json()).data;
 }
 const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
 const rows=(data,key)=>Array.isArray(data)?data.slice(0,31).map(r=>({label:String(r[key]??(key==='timestamp'?'':'غير محدد')).slice(0,180),visitors:num(r.visitors),pageviews:num(r.pageviews)})):[];
 try{
  const total=await query('count');
  if(!total||num(total.visitors)===null||num(total.pageviews)===null)throw Error('Analytics unavailable');
  const keys=['day','referrerHostname','country','deviceType','requestPath'];
  const detail=await Promise.allSettled(keys.map(k=>query('aggregate',k)));
  const breakdown={};
  keys.forEach((k,i)=>{breakdown[k]=detail[i].status==='fulfilled'?rows(detail[i].value,k==='day'?'timestamp':k):null});
  return res.status(200).json({days,visitors:total.visitors,pageviews:total.pageviews,breakdown});
 }catch{return res.status(502).json({error:'Analytics unavailable'})}
}
