import React,{useEffect,useState} from 'react';
import {API} from '../services/context';
import {getToken} from '../services/auth';
export default function Profile({user,logout}){
 const [history,set]=useState(null);
 useEffect(()=>{
  fetch(API+'/api/auth/predictions',{headers:{Authorization:'Bearer '+getToken()}})
   .then(r=>r.json()).then(data=>set(data.history||false)).catch(()=>set(false))
 },[user.id]);
 const wins=history?history.filter(p=>p.points===10).length:0;
 return <section className="panel"><div className="section-heading"><h1>{user.name} · {user.role}</h1><button onClick={logout}>Sign out</button></div>
 <p>{user.email}</p><hr/><h2>Prediction history</h2>
 {!history?<p>{history===false?'Unable to load predictions.':'Loading…'}</p>:history.length?<><p>Last {history.length} picks · {wins} correct · {wins*10} points</p>
 <table><thead><tr><th>Match</th><th>Cycle</th><th>Pick</th><th>Points</th></tr></thead><tbody>{history.map(p=><tr key={p.match_id+p.cycle_number}><td><a href={'?match='+p.match_id}>{p.team_a} vs {p.team_b}</a></td><td>{p.cycle_number}</td><td>{p.predicted_team}</td><td>{p.points??'Pending'}</td></tr>)}</tbody></table></>:<p>Your first prediction will appear here.</p>}</section>
}
