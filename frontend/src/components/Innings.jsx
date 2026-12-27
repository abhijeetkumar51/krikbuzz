import React,{useEffect,useState} from 'react';
import {API,matchId} from '../services/context';
export default function Innings({match,chart}){
 const [rows,set]=useState(null);
 useEffect(()=>{
  const controller=new AbortController();
  fetch(API+'/api/matches/'+matchId+'/innings/'+match.cycle,{signal:controller.signal}).then(r=>r.json()).then(data=>set(data.overs||false)).catch(()=>{if(!controller.signal.aborted)set(false)});
  return ()=>controller.abort()
 },[match.latestSeq,match.cycle]);
 if(!rows)return <p>{rows===false?'Could not load innings.':'Loading innings…'}</p>;
 const peak=Math.max(1,...rows.map(x=>x.runs));
 return [1,2].map(n=>{
  const data=rows.filter(r=>r.innings===n);
  const sum=k=>data.reduce((a,r)=>a+r[k],0);
  return <section key={n} className="innings"><h2>{n===1?match.team_a:match.team_b} · {data.length?sum('runs')+'/'+sum('wickets'):'Yet to bat'}</h2>
  {!!data.length&&<>{chart&&<><p>Runs per over · pink marks a wicket</p><div className="bars">{data.map(d=><div key={d.over}><b>{d.runs}</b><i title={d.wickets+' wickets'} style={{height:Math.max(2,d.runs/peak*120),background:d.wickets?'#ff738a':undefined}}/><span>{d.over+1}</span></div>)}</div></>}<details><summary>Over breakdown</summary>
  <p>{sum('fours')} fours · {sum('sixes')} sixes · {sum('extras')} extras</p>
  <table><thead><tr>{['Over','Runs','Wkts','4s','6s','Extras'].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{data.map(d=><tr key={d.over}><td>{d.over+1}</td><td>{d.runs}</td><td>{d.wickets}</td><td>{d.fours}</td><td>{d.sixes}</td><td>{d.extras}</td></tr>)}</tbody></table></details></>}
  </section>
 })
}
