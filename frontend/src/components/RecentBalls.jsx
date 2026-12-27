import React from 'react';
export function Outcome({b}){
 const label=b.wicket?'W':b.extraType==='wide'?'Wd':b.extraType?'Nb':b.runs;
 return <span title={b.commentary} className={'outcome o'+label}>{label}</span>
}
export default function RecentBalls({balls}){
 return <div className="recent"><strong>Recent balls</strong><div>{!balls.length&&<small>Waiting for the first ball</small>}{balls.slice(0,12).reverse().map((b,i,a)=><React.Fragment key={b.seq}>{i>0&&b.over!==a[i-1].over&&<i/>}<Outcome b={b}/></React.Fragment>)}</div></div>
}
