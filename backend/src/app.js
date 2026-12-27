import express from 'express';
import {fileURLToPath} from 'node:url';
import cors from 'cors';
import health from './routes/health.routes.js';
import matches from './routes/matchV3.routes.js';
import auth from './routes/auth.routes.js';
import leaderboard from './routes/leaderboard.routes.js';
import admin from './routes/admin.routes.js';
import adminMatches from './routes/adminMatch.routes.js'; 
import {randomUUID} from 'node:crypto';
import {metrics,log,allowed,validId} from './services/ops.js';
import {consumeLimit} from './services/distributedRateLimiter.js';
import {redisReady,redisCommands} from './services/realtimeBus.js';
import {checkDatabase} from './config/db.js';
export const app=express();
app.disable('x-powered-by');
if(process.env.TRUST_PROXY==='1')app.set('trust proxy',1);
app.use((req,res,next)=>{
 req.id=randomUUID();
 res.set({'X-Request-Id':req.id,'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'",'Cache-Control':'no-store'});
 const start=performance.now();
 res.on('finish',()=>{
  metrics.http_requests_total++;metrics.http_duration_seconds_count++;
  metrics.http_duration_seconds_sum+=(performance.now()-start)/1000;
  log('http_'+res.statusCode,'info',null,null,req.id)
 });
 if(!allowed(req.headers.origin))return res.sendStatus(403);
 next();
});
app.use(cors({origin:true}));
if(process.env.SERVE_FRONTEND==='1'){
 app.use('/metrics',(_req,res)=>res.sendStatus(404));
 app.use(express.static(fileURLToPath(new URL('../../frontend/dist/',import.meta.url)),{
  setHeaders(res){
   res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' wss:; frame-ancestors 'none'");
   res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  }
 }));
}
app.use('/api/health',health);
app.get('/api/ready',async(req,res)=>{
 const postgres=await checkDatabase().then(()=>true,()=>false);
 const redis=redisReady()&&await Promise.race([redisCommands().ping().then(()=>true,()=>false),new Promise(r=>setTimeout(()=>r(false),1000))]);
 res.status(postgres&&redis?200:503).json({status:!postgres?'unavailable':redis?'ready':'degraded',postgres,redis})
});
app.get('/metrics',(req,res)=>res.type('text/plain').send(Object.entries(metrics).map(([k,v])=>'krikbuzz_'+k+' '+v).join('\n')+'\n'));
app.use(express.json({limit:'8kb'}));
app.use('/api',async(req,res,next)=>{
 const [,area,id,sub]=req.path.split('/');
 if(area==='matches'&&id&&!validId(id))return res.sendStatus(400);
 if(area==='admin'&&id==='matches'&&sub&&!validId(sub))return res.sendStatus(400);
 if(area==='admin'&&id==='users'&&sub&&!/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(sub))return res.sendStatus(400);
 if(req.query.since!==undefined&&(!/^\d+$/.test(req.query.since)||!Number.isSafeInteger(Number(req.query.since))))return res.sendStatus(400);
 req.body??={};
 if(req.body.password!==undefined&&(typeof req.body.password!=='string'||Buffer.byteLength(req.body.password)>72))return res.status(400).json({error:'Invalid password length'});
 const category=area==='auth'?'auth':area==='admin'?'admin':sub==='predictions'?'prediction':'rest';
 const limit={auth:20,admin:120,prediction:30,rest:600}[category];
 const decision=await consumeLimit('kb:'+category+':'+req.ip,{limit,windowSeconds:60});
 if(!decision.allowed)return res.set('Retry-After',String(Math.ceil(decision.retryAfterMs/1000))).status(429).json({error:'Please try again later.'});
 next()
});
app.use('/api/matches',matches);
app.use('/api/auth',auth);
app.use('/api/leaderboard',leaderboard);
app.use('/api/admin',adminMatches);
app.use('/api/admin',admin);
app.use((err,req,res,next)=>{
 log('request_failed','error',null,null,req.id);
 res.status([400,413].includes(err.status)?err.status:500).json({error:'Request failed'})
});
