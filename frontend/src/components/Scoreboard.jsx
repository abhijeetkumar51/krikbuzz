import React from 'react';
import {Flag,Icon} from './Icons';
import RecentBalls from './RecentBalls';
export default function Scoreboard({match:m,balls,saved,toggle}){
 const chase=m.innings===2,remaining=120-m.legal_balls;
 const rate=chase&&remaining>0&&m.status!=='completed'?((m.target-m.runs)*6/remaining).toFixed(2):null;
 return <section className="hero"><div className="stadium">
 <div className="meta"><strong className={m.status}>● {m.status}</strong> T20 <i/> Match {m.cycle} <i/> {chase?'2nd':'1st'} innings
 <button onClick={toggle} aria-label="Save match" aria-pressed={saved}><Icon name="star" fill={saved}/></button></div>
 <h1><Flag team={m.batting_team}/>{m.batting_team} <span>vs</span> <Flag team={m.bowling_team}/>{m.bowling_team}</h1>
 <div className="scoreline" aria-live="polite"><b>{m.runs}<em>/</em>{m.wickets}</b><span>{m.overs} <small>/ 20 ov</small></span></div>
 <div className="stats"><span>CRR <b>{Number(m.runRate).toFixed(2)}</b></span><i/><span>Extras <b>{m.extras}</b></span>{chase&&<><i/><span>Target <b>{m.target}</b></span></>}</div>
 {chase&&<div className="chase">{m.status==='completed'?(m.result_team?m.result_team+' won':m.runs===m.target-1?'Match tied':'Match complete'):m.batting_team+' need '+Math.max(0,m.target-m.runs)+' from '+remaining+' balls'}{rate&&<span>RRR {rate}</span>}</div>}
 </div><RecentBalls balls={balls.filter(b=>b.innings===m.innings)}/></section>
}
