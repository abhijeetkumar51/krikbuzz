import PlayerCard from './components/PlayerCard';
import Profile from './components/Profile';
import React, { useState } from 'react';
import {useLiveMatch} from './hooks/useLiveMatch';
import { useAuth } from './hooks/useAuth';
import Navbar from './components/Navbar';
import Scoreboard from './components/Scoreboard';
import BallFeed from './components/BallFeed';
import AuthDialog from './components/AuthDialog';
import PredictionPanel from './components/PredictionPanel';
import Leaderboard from './components/Leaderboard';
import ChatPanel from './components/ChatPanel';
import AdminModeration from './components/AdminModeration';
import AdminDashboard from './components/AdminDashboard';
import AskMatch from './components/AskMatch';
import {matchId} from './services/context';
import Matches from './components/Matches';
import Innings from './components/Innings';
import './auth.css';
import './leaderboard.css';
import './chat.css';
import './admin.css';
import './admin-dashboard.css';
import './index.css';
import './polish.css';

function readSaved(key){
 try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}
}
export default function App(){
 const {user,token,checking,authenticate,logout}=useAuth();
 const {match,balls,status,error}=useLiveMatch();
 const [modal,show]=useState(false),[route,go]=useState(location.hash.slice(1));
 const key='kb.saved.'+(user?.id||'guest');
 const [saved,setSaved]=useState(()=>readSaved(key));
 React.useEffect(()=>setSaved(readSaved(key)),[key]);
 function toggle(id){
  const next=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];
  localStorage.setItem(key,JSON.stringify(next));setSaved(next)
 }
 React.useEffect(()=>{
  function change(){go(location.hash.slice(1));scrollTo(0,0)}
  function escape(e){if(e.key==='Escape')show(false)}
  addEventListener('hashchange',change);addEventListener('keydown',escape);
  return ()=>{removeEventListener('hashchange',change);removeEventListener('keydown',escape)}
 },[]);
 const page=['matches','chat','leaderboard','admin','profile'].includes(route)?route:'centre';
 const props={user,onSignIn:()=>show(true)};
 const fixtures={saved,toggle,match};
 const tabs={centre:'Commentary',scorecard:'Scorecard',players:'Player stats',analysis:'Analysis'};
 return <><a className="skip" href="#content" onClick={e=>{e.preventDefault();document.getElementById('content').focus()}}>Skip to content</a><Navbar page={page} status={status} user={user} onAuth={props.onSignIn} onLogout={logout}/>
 <main id="content" tabIndex={-1} className="wrap">
 {error&&<p role="alert">Match updates unavailable. Retrying… <a href="#matches">Browse matches</a></p>}
 {page==='profile'&&user?<Profile user={user} logout={()=>{logout();location.hash='centre'}}/>:page==='matches'?<Matches {...fixtures}/>:page==='admin'?(user?.role==='admin'?<><Matches {...fixtures} admin/><div className="columns"><AdminDashboard user={user}/><AdminModeration user={user}/></div></>:<p>Admin access required.</p>):page==='leaderboard'?<Leaderboard user={user} cycle={match?.cycle}/>:!match?<p role="status">Connecting to match…</p>:<>
 <Scoreboard match={match} balls={balls.filter(b=>b.cycle===match.cycle)} saved={saved.includes(matchId)} toggle={()=>toggle(matchId)}/>
 <div className="columns">
 {page==='chat'?<ChatPanel {...props} token={token}/>:<section className="panel primary">
 <div className="tabs">{Object.entries(tabs).map(([k,v])=><a key={k} href={'#'+k} aria-current={k===(tabs[route]?route:'centre')?'page':undefined}>{v}</a>)}</div>
 {['scorecard','players'].includes(route)?<PlayerCard key={match.cycle} match={match} ranking={route==='players'}/>:route==='analysis'?<Innings match={match} chart/>:<BallFeed balls={balls.filter(b=>b.cycle===match.cycle)}/>}</section>}
 <aside><PredictionPanel key={match.cycle+match.status} match={match} {...props}/><AskMatch {...props}/>{page!=='chat'&&<ChatPanel {...props} token={token}/>}</aside>
 </div></>}
 </main>{modal&&!checking&&<AuthDialog onClose={()=>show(false)} onAuthenticate={authenticate}/>}</>
}
