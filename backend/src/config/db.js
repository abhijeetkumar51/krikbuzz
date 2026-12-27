import pg from 'pg';
import 'dotenv/config';
import {metrics,log} from '../services/ops.js';
import {AsyncLocalStorage} from 'node:async_hooks';
export const actorContext=new AsyncLocalStorage();
const { Pool } = pg;
export const pool = new Pool({ connectionTimeoutMillis:3000, statement_timeout:15000, connectionString: process.env.DATABASE_URL });
export async function checkDatabase() { await pool.query('SELECT 1'); }
pool.on('error',()=>log('database_error','error'));
pool.on('connect',client=>{
 const query=client.query.bind(client);
 client.query=(...args)=>{
   const result=query(...args);
   result?.catch?.(()=>metrics.db_failures_total++);
   return result;
 };
});
const query=pool.query.bind(pool);
pool.query=async(sql,params)=>{
 const actor=actorContext.getStore();
 if(!actor || !/\b(UPDATE|INSERT|DELETE)\b/i.test(sql)){
   try{return await query(sql,params)}catch(e){metrics.db_failures_total++;throw e}
 }
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  await client.query("SELECT set_config('app.actor',$1,true),set_config('app.action',$2,true)",actor);
  const result=await client.query(sql,params);
  await client.query('COMMIT');
  return result;
 }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
};
