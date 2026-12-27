import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { getBalls, getMatch } from '../services/matchService.js';
import { createChat, chatView } from '../repositories/chatRepository.js';
import { findUserById } from '../repositories/userRepository.js';
import { consumeLimit } from '../services/distributedRateLimiter.js';
import { moderateChatWithAi } from '../services/moderationService.js';
import { publishRealtime,redisReady } from '../services/realtimeBus.js';
import { chatEvents } from '../services/chatEvents.js';

import {metrics,allowed,validId} from '../services/ops.js';

function send(socket,msg){
 if(socket.readyState!==WebSocket.OPEN)return;
 if(socket.bufferedAmount>2097152)return socket.terminate();
 socket.send(JSON.stringify(msg));
}
function deliver(c,event){
 if(event.type==='ball'){
  if(event.seq<=c.last)return;
  if(event.seq!==c.last+1)return c.socket.close(1013,'Replay required');
  c.last=event.seq;
  metrics.broadcast_seconds_count++;
  metrics.broadcast_seconds_sum+=Math.max(0,Date.now()-Date.parse(event.createdAt)||0)/1000;
 }
 send(c.socket,event);
}
export function createHub(server){
 const clients=new Set(),counts=new Map();
 const wss=new WebSocketServer({server,path:'/ws',maxPayload:4096});
 wss.on('error',()=>process.exit(1));
 function broadcast(event){
  for(const c of clients){
   if((c.chat&&event.type!=='chat')||c.matchId!==event.matchId)continue;
   if(c.ready)deliver(c,event);
   else if(c.queue.length<512)c.queue.push(event);
   else c.socket.terminate()
  }
 }
 chatEvents.on('approved',publishRealtime);
 // A missed Redis notification must not leave a paused or idle match stale.
 let checking=false;
 const reconcile=setInterval(async()=>{
  if(checking)return;
  checking=true;
  try{
   const watched=[...clients].filter(c=>c.ready&&!c.chat);
   for(const id of new Set(watched.map(c=>c.matchId))){
    const state=await getMatch(id);
    if(!state)continue;
    for(const c of watched){
     if(c.matchId!==id)continue;
     if(c.last<state.latestSeq&&Date.now()-new Date(state.updated_at)>300)c.socket.close(1013,'Sync from history');
     else if(c.last===state.latestSeq&&!redisReady())send(c.socket,{type:'match_status',matchId:id,match:state});
    }
   }
  }catch{}finally{checking=false}
 },5000);
 const timer=setInterval(()=>{
  for(const c of clients){
   if(!c.alive){c.socket.terminate();continue}
   c.alive=false;c.socket.ping()
  }
 },30000);
 wss.on('close',()=>{clearInterval(reconcile);clearInterval(timer);chatEvents.off('approved',publishRealtime)});
 wss.on('connection',async(socket,req)=>{
  socket.on('error',()=>socket.terminate());
  const ip=(process.env.TRUST_PROXY==='1'&&req.headers['x-real-ip'])||req.socket.remoteAddress;
  const params=new URL(req.url,'http://localhost').searchParams;
  const matchId=params.get('matchId'),cursor=params.get('since')??'0',since=Number(cursor);
  if(!allowed(req.headers.origin)||!validId(matchId)||!/^\d+$/.test(cursor)||!Number.isSafeInteger(since)||(counts.get(ip)||0)>=Number(process.env.WS_IP_LIMIT||(process.env.NODE_ENV==='production'?40:600)))return socket.close(1008,'Invalid subscription');
  const c={matchId,socket,queue:[],last:since,alive:true,ready:false};
  clients.add(c);counts.set(ip,(counts.get(ip)||0)+1);metrics.ws_active++;
  if(since>0)metrics.ws_reconnects_total++;
  socket.on('pong',()=>c.alive=true);
  socket.on('close',()=>{
   clients.delete(c);metrics.ws_active--;
   if(counts.get(ip)===1)counts.delete(ip);else counts.set(ip,counts.get(ip)-1);
  });
  try{
   const match=await getMatch(matchId);
   if(!match||since>match.latestSeq)return socket.close(1008,'Invalid match or sequence');
   c.chat=params.get('chat')==='1';
   if(c.chat)c.last=match.latestSeq;
   while(c.last<match.latestSeq&&socket.readyState===WebSocket.OPEN){
    const page=await getBalls(matchId,c.last,256);
    if(!page.length)return socket.close(1013);
    for(const b of page){
     if(socket.readyState!==WebSocket.OPEN)return;
     if(b.seq!==c.last+1)return socket.close(1013);
     c.last=b.seq;
     await new Promise((resolve,reject)=>socket.send(JSON.stringify(b),e=>e?reject(e):resolve()));
    }
   }
   c.ready=true;
   for(const event of c.queue)deliver(c,event);
   c.queue=[];
   send(socket,{type:'synced',matchId,seq:c.last,match:match.latestSeq===c.last?match:undefined});
  }catch{return socket.close(1011,'Replay failed')}
  socket.on('message',async(raw,binary)=>{
   try{
    const incoming=JSON.parse(raw.toString());
    if(binary||incoming?.type!=='chat')return socket.close(1008,'Invalid payload');
    const token=incoming.token;
    if(typeof token!=='string')return send(socket,{type:'error',error:'Sign in to chat.'});
    const user=await findUserById(jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256']}).sub);
    if(!user)return socket.close(1008);
    const text = typeof incoming.message === 'string' ? incoming.message.trim().replace(/\s+/g, ' ') : '';
        if (!text || text.length > 500) return send(socket, { type: 'error', error: 'Chat messages must contain 1–500 characters.' });
        const limit = await consumeLimit(`krikbuzz:chat:${user.id}`, { limit: 5, windowSeconds: 10 });
        if (!limit.allowed) return send(socket, { type: 'error', error: `Too many messages. Please wait ${Math.ceil(limit.retryAfterMs / 1000)} seconds.` });
        const moderation = await moderateChatWithAi(text);
        if (moderation.action === 'block') return send(socket, { type: 'error', error: 'This message cannot be sent because it violates chat safety rules.' });
        const match = await getMatch(matchId);
        const saved = await createChat({ matchId, cycleNumber: match.cycle_number, userId: user.id, message: text, moderationStatus: moderation.action === 'flag' ? 'flagged' : 'approved', moderationReason: moderation.reason });
        if (moderation.action === 'flag') return send(socket, { type: 'error', error: 'Your message is held for moderator review.' });
        await publishRealtime(chatView(saved));
      } catch { send(socket, { type: 'error', error: 'Could not send chat message.' }); }
    });

 });
 return {broadcast};
}
