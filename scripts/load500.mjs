import WebSocket from '../backend/node_modules/ws/wrapper.mjs';
import {setTimeout as wait} from 'node:timers/promises';
const base=process.env.API_URL||'http://127.0.0.1:18088';
const count=Number(process.env.CLIENTS||500);
const sequence=async()=> (await (await fetch(base+'/api/matches/demo')).json()).latestSeq;
const start=await sequence();
const clients=Array.from({length:count},()=>({last:start,seen:new Set()}));
const latency=[];
let duplicates=0,outOfOrder=0,errors=0,peak=0;
async function until(fn){
 for(let i=0;i<200;i++){if(fn())return;await wait(100)}
 throw Error('Timed out waiting for sockets or deliveries')
}
function connect(c,round){
 const ws=c.ws=new WebSocket(base.replace(/^http/,'ws')+'/ws?matchId=demo&since='+c.last);
 ws.on('error',()=>errors++);
 ws.on('message',raw=>{
  const b=JSON.parse(raw);
  if(b.type==='synced'){c.ready=round;return}
  if(b.type!=='ball')return;
  if(c.seen.has(b.seq))duplicates++;
  else if(b.seq!==c.last+1)outOfOrder++;
  c.last=Math.max(c.last,b.seq);c.seen.add(b.seq);
  if(c.ready===round)latency.push(Date.now()-Date.parse(b.createdAt))
 })
}
let target=start;
try{
 for(let round=1;round<=2;round++){
  clients.forEach(c=>connect(c,round));
  await until(()=>clients.every(c=>c.ready===round));
  peak=Math.max(peak,clients.filter(c=>c.ws.readyState===1).length);
  target=await sequence()+2;
  await until(()=>clients.every(c=>c.last>=target));
  clients.forEach(c=>c.ws.close());
  await until(()=>clients.every(c=>c.ws.readyState===3));
  if(round===1)await wait(3700)
 }
}finally{
 let missing=0,recovered=0;
 for(const c of clients){
  c.ws?.terminate();let gaps=0;
  for(let i=start+1;i<=target;i++)if(!c.seen.has(i))gaps++;
  missing+=gaps;if(!gaps&&c.ready===2&&c.last>=target)recovered++
 }
 console.log({count,peak,successful:clients.filter(c=>c.ready).length,errors,start,target,missing,duplicates,outOfOrder,recovered,recoveryPercent:100*recovered/count,liveSamples:latency.length,avgMs:latency.reduce((a,b)=>a+b,0)/latency.length,maxMs:Math.max(...latency),clientRSS:process.memoryUsage().rss});
 if(errors||missing||duplicates||outOfOrder||recovered!==count||peak!==count||!latency.length)process.exitCode=1;
}
