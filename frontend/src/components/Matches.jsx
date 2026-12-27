import React,{useEffect,useState} from 'react';
import {API} from '../services/context';
import {createFixture,controlFixture} from '../services/admin';
import {Flag,Icon} from './Icons';
export default function Matches({admin=false,saved,toggle,match}){
 const [list,setList]=useState([]),[error,setError]=useState(''),[filter,setFilter]=useState('All'),[busy,setBusy]=useState(false),[version,refresh]=useState(0);
 useEffect(()=>{
  let active=true;
  async function load(){
   let all=[],page=1;
   do{
    const r=await fetch(API+'/api/matches?limit=100&page='+page);
    if(!r.ok)throw Error('Could not load matches');
    const data=await r.json();all.push(...data.matches);
    if(page++>=data.pagination.totalPages)break;
   }while(active);
   if(active)setList(all)
  }
  load().catch(e=>setError(e.message));return ()=>{active=false}
 },[version]);
 async function run(action){
  setBusy(true);setError('');
  try{await action();refresh(x=>x+1)}catch(e){setError(e.message)}finally{setBusy(false)}
 }
 const rows=list.map(m=>m.id===match?.id&&!admin?match:m).filter(m=>filter==='All'||(filter==='Saved'?saved.includes(m.id):m.status===filter.toLowerCase()));
 return <section><div className="section-heading"><h1>{admin?'Manage matches':'Matches'}</h1><button onClick={()=>refresh(x=>x+1)}>Refresh</button></div>
 {admin?<form className="panel create" onSubmit={e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));run(()=>createFixture(data))}}>{['id','teamA','teamB'].map((name,i)=><input key={name} required name={name} placeholder={['Match ID','First team','Second team'][i]} aria-label={name}/>)}<button disabled={busy}>Create match</button></form>:<div className="tabs">{['All','Live','Paused','Completed','Saved'].map(k=><button key={k} aria-pressed={filter===k} onClick={()=>setFilter(k)}>{k}</button>)}</div>}
 {error&&<p role="alert">{error}</p>}
 <div className="fixtures">{rows.map(m=><article key={m.id} className="panel"><div className="section-heading"><strong>{m.status.toUpperCase()} · {m.id}</strong><button aria-label={'Save '+m.id} aria-pressed={saved.includes(m.id)} onClick={()=>toggle(m.id)}><Icon name="star" fill={saved.includes(m.id)}/></button></div>
 <a href={'?match='+m.id+'#centre'}>{[m.team_a,m.team_b].map(t=><h2 key={t}><Flag team={t}/>{t}<b>{t===m.batting_team?m.runs+'/'+m.wickets:m.target?m.target-1:'—'}</b></h2>)}Open match →</a>
 {admin&&m.status!=='completed'&&<div className="controls">{[m.status==='live'?'pause':m.started_at?'resume':'start',m.simulator_enabled?'simulator/stop':'simulator/start','complete'].map(op=><button disabled={busy} key={op} onClick={()=>{if(op!=='complete'||confirm('End '+m.id+' permanently?'))run(()=>controlFixture(m.id,op))}}>{op.replace('/',' ')}</button>)}</div>}</article>)}</div>
 {!rows.length&&<p>No matches to display.</p>}</section>
}
