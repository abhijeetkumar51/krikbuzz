import test from 'node:test';
import assert from 'node:assert/strict';
import {consumeLimit} from '../src/services/distributedRateLimiter.js';
import {publishRealtime,startRealtimeBus,redisReady} from '../src/services/realtimeBus.js';
test('local degraded mode still broadcasts once and enforces limits',async()=>{
 process.env.REDIS_URL='';
 const events=[];
 await startRealtimeBus(e=>events.push(e));
 assert.equal(redisReady(),false);
 await publishRealtime({type:'ball',matchId:'ab',seq:1});
 assert.equal(events.length,1);
 for(const expected of [true,false])assert.equal((await consumeLimit('x',{limit:1,windowSeconds:1})).allowed,expected);
});
