import 'dotenv/config';
import http from 'node:http';
import {app} from './app.js';
import {checkDatabase} from './config/db.js';
import {createHub} from './websocket/aiHub.js';
import {generateBall} from './services/simulatorV3.js';
import {enrichCommentary} from './services/aiCommentaryService.js';
import {publishRealtime,startRealtimeBus} from './services/realtimeBus.js';
import {activeSimulatorMatches} from './repositories/adminMatchRepository.js';
import {metrics,log} from './services/ops.js';
const interval=Number(process.env.SIMULATOR_INTERVAL_MS||3000);
if(!Number.isSafeInteger(interval)||interval<100)throw Error('Invalid interval');
if(process.env.NODE_ENV==='production'&&(!process.env.CORS_ORIGIN||!process.env.DATABASE_URL||!process.env.REDIS_URL||!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32||/replace-with|krikbuzz-phase2/.test(process.env.JWT_SECRET)))throw Error('Production configuration incomplete');
if(process.env.NODE_ENV==='production'){
 for(const origin of process.env.CORS_ORIGIN.split(',').map(s=>s.trim())){
  const url=new URL(origin);
  if(url.origin!==origin||!(url.protocol==='https:'||(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))))throw Error('Invalid production origin');
 }
 if(!/^[1-9]\d*$/.test(process.env.WS_IP_LIMIT||'40'))throw Error('Invalid WebSocket limit');
}
const server=http.createServer(app);
const hub=createHub(server);
await checkDatabase();
await startRealtimeBus(hub.broadcast);
server.listen(Number(process.env.PORT||5000),()=>log('listening'));
async function tick({id}){
 try{
  const ball=await generateBall(id,interval);
  if(!ball)return;
  metrics.deliveries_total++;log('ball_committed','info',id,ball.seq);
  await publishRealtime(ball);
  const commentary=await enrichCommentary(ball);
  if(commentary)await publishRealtime({type:'commentary',matchId:id,seq:ball.seq,commentary});
 }catch{metrics.simulator_failures_total++;log('simulation_failed','error',id)}
}
if(process.env.SIMULATOR_DISABLED!=='true')setInterval(async()=>{
 try{for(const match of await activeSimulatorMatches())void tick(match)}
 catch{metrics.simulator_failures_total++;log('scheduler_failed','error')}
},Math.min(150,interval));
