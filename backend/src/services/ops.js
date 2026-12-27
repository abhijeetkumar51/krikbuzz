import { randomUUID } from 'node:crypto';
export const metrics = Object.fromEntries(['http_requests_total','http_duration_seconds_sum','http_duration_seconds_count','ws_active','ws_reconnects_total','deliveries_total','broadcast_seconds_sum','broadcast_seconds_count','redis_publish_failures_total','db_failures_total','simulator_failures_total'].map(k=>[k,0]));
export function log(event,level='info',matchId=null,sequence=null,requestId=randomUUID()){
 if(level==='info' && ['warn','error'].includes(process.env.LOG_LEVEL))return;
 console.log(JSON.stringify({timestamp:new Date(),level,service:'backend',event,requestId,matchId,sequence}));
}
export const allowed=origin=>!origin||(process.env.CORS_ORIGIN||'http://localhost:5173,http://127.0.0.1:5173').split(',').map(x=>x.trim()).includes(origin);
export const validId=id=>typeof id==='string' && /^[a-z0-9][a-z0-9-]{1,48}$/.test(id);
