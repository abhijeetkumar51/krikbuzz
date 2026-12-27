import {createClient} from 'redis';
import {randomUUID} from 'node:crypto';
import {metrics,log} from './ops.js';
const source=randomUUID();
let pub,sub,deliver=()=>{},active=false;
export const redisReady=()=>Boolean(active&&pub?.isReady&&sub?.isReady);
export function redisCommands(){return pub?.isReady?pub:null}
export async function startRealtimeBus(onEvent){
 deliver=onEvent;
 if(!process.env.REDIS_URL)return log('redis_disabled','warn');
 pub=createClient({url:process.env.REDIS_URL,disableOfflineQueue:true,socket:{connectTimeout:1200,reconnectStrategy:n=>Math.min(5000,250*(n+1))}});
 sub=pub.duplicate();
 for(const connection of [pub,sub])connection.on('error',()=>log('redis_disconnected','warn'));
 const connect=Promise.all([pub.connect(),sub.connect()]).then(async()=>{
  await sub.pSubscribe('match:*',(raw,channel)=>{
   try{
    const data=JSON.parse(raw);
    if(data.source!==source&&channel===topic(data.event))deliver(data.event);
   }catch{log('invalid_event','warn')}
  });
  active=true;log('redis_connected')
 }).catch(()=>log('redis_unavailable','warn'));
 await Promise.race([connect,new Promise(resolve=>setTimeout(resolve,1500))]);
}
const topic=e=>'match:'+e.matchId+':'+(e.type==='ball'?'balls':e.type);
export async function publishRealtime(event){
 deliver(event);
 try{
  if(!pub?.isReady)throw Error();
  await pub.publish(topic(event),JSON.stringify({source,event}));
 }catch{metrics.redis_publish_failures_total++;log('redis_publish_failed','warn',event.matchId,event.seq)}
}
export async function stopRealtimeBus(){
 active=false;
 for(const c of [sub,pub])if(c?.isOpen)await c.disconnect()
}
