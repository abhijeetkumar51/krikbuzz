import React from 'react';
const paths={
 live:'M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 15h2m4 0h2',
 trophy:'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 8 5 7M18 5h4q0 8-5 7M12 15v5m-5 1h10',
 chat:'M4 4h16v13H9l-5 4zM8 9h8M8 13h5',
 user:'M4 21a8 7 0 0 1 16 0M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 spark:'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4ZM19 2v6m-3-3h6',
 chart:'M4 20v-8m7 8V4m7 16V9',
 pick:'M12 21a9 9 0 1 1 9-9M12 17a5 5 0 1 1 5-5M12 12l9-9m-4 0v4h4',
 star:'M12 2l3 6.5 7 .9-5.2 5 1.3 7L12 18l-6.1 3.4 1.3-7L2 9.4l7-.9z',
 arrow:'M4 12h16m-7-7 7 7-7 7',
};
export function Icon({name,fill=false}){return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill={fill?'currentColor':'none'}><path d={paths[name]}/></svg>}
export function Flag({team}){
 if(team==='India')return <svg className="flag" viewBox="0 0 36 24"><path fill="#ff983f" d="M0 0h36v8H0z"/><path fill="white" d="M0 8h36v8H0z"/><path fill="#129642" d="M0 16h36v8H0z"/><circle cx="18" cy="12" r="3.4" fill="none" stroke="#173e91"/>{Array.from({length:12},(_,i)=><path key={i} stroke="#173e91" strokeWidth=".35" d="M18 8.6v6.8" transform={'rotate('+15*i+' 18 12)'}/>)}</svg>
 if(team==='Australia')return <svg className="flag" viewBox="0 0 36 24"><path fill="#143b9c" d="M0 0h36v24H0z"/><path stroke="white" strokeWidth="2" d="M0 0l18 12M0 12L18 0"/><path stroke="#ef3646" d="M0 0l18 12M0 12L18 0"/>{[4,2].map(w=><path key={w} stroke={w===4?'white':'#ef3646'} strokeWidth={w} d="M9 0v12M0 6h18"/>)}{[[9,18,7],[27,4,4],[22,11,4],[32,9,4],[27,20,4],[29,14,3]].map(([x,y,size])=><text key={y} x={x} y={y+size*.35} fill="white" textAnchor="middle" fontSize={size}>★</text>)}</svg>
 return <b className="flag initials">{team.slice(0,2).toUpperCase()}</b>
}
