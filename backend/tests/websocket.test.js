import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';

const enabled = process.env.RUN_INTEGRATION === '1';
const url = process.env.WS_URL || 'ws://localhost:5000/ws?matchId=demo&since=0';

test('WebSocket delivers consecutive balls', {skip:!enabled,timeout:12000},async t=>{
 const ws=new WebSocket(url);
 t.after(()=>ws.terminate());
 const seq=[];
 await new Promise((resolve,reject)=>{
  ws.on('error',reject);
  ws.on('message',raw=>{
   const m=JSON.parse(raw);
   if(m.type==='ball'&&seq.push(m.seq)===2)resolve();
  })
 });
 assert.equal(seq[1],seq[0]+1)
});
