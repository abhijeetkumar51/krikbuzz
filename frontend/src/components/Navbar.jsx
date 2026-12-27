import React from 'react';
import {Icon} from './Icons';
export default function Navbar({page,status,user,onAuth,onLogout}){
 const items=[['centre','live','Match centre'],['matches','calendar','Matches'],['leaderboard','trophy','Leaderboard'],['chat','chat','Fan chat']];
 if(user?.role==='admin')items.push(['admin','user','Admin']);
 return <header className="topbar"><div className="wrap">
 <a className="brand" href="#centre"><svg width="42" height="36" viewBox="0 0 42 36" fill="currentColor"><path d="M2 10h15l-4 4H2zm-2 8h11v4H0zm5 8h8l3 4H5z"/><circle cx="26" cy="18" r="15"/><path d="M15 28Q29 26 36 7" fill="none" stroke="#07101a" strokeWidth="3"/><path d="M13 24Q26 22 32 4" fill="none" stroke="#07101a" strokeDasharray="2 2" strokeWidth="1.5"/></svg>Krikbuzz<span>Live</span></a>
 <nav>{items.map(([id,icon,label])=><a key={id} href={'#'+id} aria-current={page===id?'page':undefined}><Icon name={icon}/>{label}</a>)}</nav>
 <div className="actions"><span role="status" className={status==='Connected'?'online':''}><i aria-hidden="true"/><span>{status}</span></span>
 <button onClick={user?()=>location.hash='profile':onAuth} title={user?.role}><Icon name="user"/><span className="account-name">{user?user.name:'Sign in'}</span></button></div></div></header>
}
