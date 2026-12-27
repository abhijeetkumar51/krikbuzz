import React,{useState} from 'react';
import {Outcome} from './RecentBalls';
export default function BallFeed({balls}){
 const [filter,set]=useState('All balls');
 const visible=balls.filter(b=>filter==='All balls'||(filter==='Wickets'?b.wicket:b.runs>=4));
 return <div className="feed"><div className="section-heading"><h2>Ball-by-ball</h2><select aria-label="Filter recent commentary" value={filter} onChange={e=>set(e.target.value)}>{['All balls','Boundaries','Wickets'].map(v=><option key={v}>{v}</option>)}</select></div>
 {visible.map((b,i)=><React.Fragment key={b.seq}>{i>0&&visible[i-1].innings!==b.innings&&<h3>First innings</h3>}<article><b>{b.over}.{b.ball}</b><Outcome b={b}/><div>{b.commentary}</div><time>{new Date(b.createdAt).toLocaleTimeString('en-GB')}</time></article></React.Fragment>)}
 {!visible.length&&<p>No matching deliveries in the recent feed.</p>}</div>
}
