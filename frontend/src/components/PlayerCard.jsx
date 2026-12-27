import React,{useEffect,useState} from 'react';
import {API,matchId} from '../services/context';
import {Flag} from './Icons';
import './players.css';

const decimal=value=>value==null?'—':value.toFixed(2);
function StatsTable({players,bowl=false,ranking=false}){
 const headers=bowl?['Bowler','O','M','R','W','Econ']:['Batter','R','B','4s','6s','SR'];
 return <div className="stat-scroll"><table className="stat-table">
  <thead><tr>{headers.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
  <tbody>{players.map((p,i)=><tr key={p.team+'-'+p.name} className={p.current||p.status==='On strike'?'at-crease':''}>
   <th scope="row"><details><summary>{ranking&&<span>{i+1}. </span>}{p.name}{p.status==='On strike'?' *':''}</summary>
    <small>{p.dots} dot balls · {bowl?p.wides+' wides · '+p.noBalls+' no-balls':(p.fours*4+p.sixes*6)+' boundary runs'}</small></details>
    <small>{ranking?p.team:bowl?(p.current?'Bowling now':''):p.status}</small></th>
   {(bowl?[p.overs,p.maidens,p.runs,p.wickets,decimal(p.economy)]:[p.runs,p.balls,p.fours,p.sixes,decimal(p.sr)]).map((v,j)=><td key={j} className={j===(bowl?3:0)?'key-stat':''}>{v}</td>)}
  </tr>)}</tbody>
 </table></div>
}
function Rankings({innings}){
 const [kind,setKind]=useState('Runs');
 const bowl=['Wickets','Economy'].includes(kind);
 const players=innings.flatMap(card=>(bowl?card.bowling:card.batting).map(p=>({...p,team:bowl?card.opponent:card.team})))
  .filter(p=>kind==='Economy'||kind==='Strike rate'?p.balls>0:bowl?p.balls||p.wides||p.noBalls:p.status!=='Did not bat')
  .sort((a,b)=>kind==='Runs'?b.runs-a.runs||a.balls-b.balls:kind==='Strike rate'?b.sr-a.sr:kind==='Economy'?a.economy-b.economy:b.wickets-a.wickets||a.runs-b.runs);
 return <><div className="section-heading"><h2>Player stats</h2>
 <select aria-label="Rank by" value={kind} onChange={e=>setKind(e.target.value)}>{['Runs','Strike rate','Wickets','Economy'].map(k=><option key={k}>{k}</option>)}</select></div>
 <p>Both teams · Current match only</p>
 {players.length?<StatsTable players={players} bowl={bowl} ranking/>:<p>Waiting for the first delivery.</p>}</>
}
export default function PlayerCard({match,ranking}){
 const [cards,setCards]=useState(null),[selected,choose]=useState(null),[error,setError]=useState(false);
 useEffect(()=>{
  const abort=new AbortController();
  fetch(API+'/api/matches/'+matchId+'/scorecard/'+match.cycle,{signal:abort.signal})
   .then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(data=>{if(!abort.signal.aborted){setCards(data.innings);setError(false)}})
   .catch(()=>{if(!abort.signal.aborted)setError(true)});
  return ()=>abort.abort()
 },[match.cycle,match.latestSeq,match.status]);
 if(!cards)return <p className="innings">{error?'Scorecard unavailable.':'Loading player data…'}</p>;
 const card=cards.find(c=>c.team===selected)||cards.at(-1);
 if(!card)return <p className="innings">No deliveries yet.</p>;
 const batted=card.batting.filter(p=>p.status!=='Did not bat');
 const waiting=card.batting.filter(p=>p.status==='Did not bat');
 const bowlers=card.bowling.filter(p=>p.balls||p.current||p.wides||p.noBalls);
 return <section className="innings players">
 {error&&<p role="alert">Update delayed. Showing last available stats.</p>}
 {ranking?<Rankings innings={cards}/>:<>
 <div className="team-tabs">{cards.map(c=><button key={c.team} aria-pressed={c.team===card.team} onClick={()=>choose(c.team)}><Flag team={c.team}/>{c.team} <strong>{c.runs}/{c.wickets}</strong></button>)}</div>
 <div className="section-heading"><h2>Batting</h2><span>{card.overs} ov · {card.extras} extras</span></div>
 <StatsTable players={batted}/>
 {!!waiting.length&&<details className="waiting"><summary>Did not bat ({waiting.length})</summary>{waiting.map(p=>p.name).join(', ')}</details>}
 <div className="section-heading"><h2>Bowling</h2><span>{card.opponent}</span></div>
 <StatsTable players={bowlers} bowl/>
 {card.stands.length>0&&<><h2>Partnerships</h2>{card.stands.map((s,i)=><div key={i} className="stand"><span>{s.pair.join(' & ')}</span><b>{s.runs} ({s.balls})</b><progress value={s.runs} max={card.runs||1}/></div>)}</>}
 {!!card.fall.length&&<><h2>Fall of wickets</h2><p>{card.fall.map((w,i)=>w.runs+'–'+(i+1)+' '+w.name+' ('+w.overs+' ov)').join(' · ')}</p></>}
 </>}
 <p className="source">Simulated lineups · Select a player name for more stats.</p>
 </section>
}
