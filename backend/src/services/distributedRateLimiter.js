import {redisCommands} from './realtimeBus.js';
import {randomUUID} from 'node:crypto';
const buckets=new Map();
setInterval(()=>{for(const [k,v] of buckets)if(v.until<Date.now())buckets.delete(k)},60000).unref();
const script=`
redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',ARGV[1]-ARGV[2])
if redis.call('ZCARD',KEYS[1])>=tonumber(ARGV[3]) then
 return redis.call('ZRANGE',KEYS[1],0,0,'WITHSCORES')[2]+ARGV[2]-ARGV[1]
end
redis.call('ZADD',KEYS[1],ARGV[1],ARGV[4])
redis.call('PEXPIRE',KEYS[1],ARGV[2])
return 0`;
export async function consumeLimit(key,{limit,windowSeconds}){
 const now=Date.now(),ms=windowSeconds*1000,redis=redisCommands();
 if(redis)try{
  const wait=await redis.eval(script,{keys:[key],arguments:[String(now),String(ms),String(limit),randomUUID()]});
  return {allowed:!wait,retryAfterMs:wait};
 }catch{}
 const times=(buckets.get(key)?.times||[]).filter(t=>t>now-ms);
 if(times.length>=limit)return {allowed:false,retryAfterMs:times[0]+ms-now};
 times.push(now);buckets.set(key,{times,until:now+ms});return {allowed:true,retryAfterMs:0}
}
