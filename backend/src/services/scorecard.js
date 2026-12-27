import { overs } from './scoreEngine.js';

// Keep lineup order stable. Delivery history is the source for every statistic.
const squads = {
 India: ['Aarav Sethi','Dev Malhotra','Ishan Nair','Kabir Rao','Vihaan Joshi','Rohan Das','Arjun Gill','Aryan Mehta','Sahil Reddy','Kunal Sen','Neel Kapoor'],
 Australia: ['Evan Walsh','Luke Carter','Owen Lane','Noah Reid','Max Cole','Finn West','Sam Blake','Caleb Hayes','Liam Price','Dylan Brooks','Jesse Ford']
};
function roster(team) {
 return Object.hasOwn(squads,team) ? squads[team] : Array.from({length:11},(_,i)=>team+' #'+(i+1));
}
function rate(runs,balls,factor){
 return balls ? Number((runs*factor/balls).toFixed(2)) : null;
}
function inningsCard(team,opponent,balls,active){
 const batting=roster(team).map(name=>({name,runs:0,balls:0,fours:0,sixes:0,dots:0,status:'Did not bat'}));
 const bowling=roster(opponent).slice(6).map(name=>({name,balls:0,runs:0,wickets:0,maidens:0,dots:0,wides:0,noBalls:0}));
 let striker=0,partner=1,next=2,legal=0,runs=0,extras=0,overRuns=0;
 const fall=[],stands=[];
 let stand;
 for(const ball of balls){
  const bowler=bowling[Math.floor(legal/6)%5];
  const batter=batting[striker];
  const total=ball.runs+ball.extra_runs;
  if(!stand){
   stand={pair:[batter.name,batting[partner].name],runs:0,balls:0};
   stands.push(stand);
  }
  stand.runs+=total;
  batter.status=batting[partner].status='Not out';
  runs+=total;
  extras+=ball.extra_runs;
  bowler.runs+=total;
  overRuns+=total;
  batter.runs+=ball.runs;
  if(ball.runs===4)batter.fours++;
  if(ball.runs===6)batter.sixes++;
  if(ball.extra_type==='wide')bowler.wides++;
  else batter.balls++;
  if(ball.extra_type==='no-ball')bowler.noBalls++;
  if(ball.is_legal){
   legal++;bowler.balls++;stand.balls++;
   if(total===0){batter.dots++;bowler.dots++}
  }
  if(ball.wicket){
   bowler.wickets++;
   batter.status='Out · '+bowler.name;
   fall.push({runs,name:batter.name,overs:overs(legal)});
   striker=next++;
   stand=null;
  }else if(ball.runs%2)[striker,partner]=[partner,striker];
  if(ball.is_legal&&legal%6===0){
   if(overRuns===0)bowler.maidens++;
   overRuns=0;
   [striker,partner]=[partner,striker];
  }
 }
 if(active&&legal<120&&fall.length<10){
  batting[striker].status='On strike';
  batting[partner].status='Non-striker';
  bowling[Math.floor(legal/6)%5].current=true;
 }
 return {team,opponent,runs,extras,wickets:fall.length,overs:overs(legal),fall,stands,
  batting:batting.map(b=>({...b,sr:rate(b.runs,b.balls,100)})),
  bowling:bowling.map(b=>({...b,overs:overs(b.balls),economy:rate(b.runs,b.balls,6)}))};
}
export function scorecard(match,cycle,rows){
 const current=match.cycle===cycle;
 return [1,2].map(n=>{
  const teams=[match.team_a,match.team_b];
  const balls=rows.filter(b=>b.innings===n);
  if(!balls.length&&(!current||match.innings!==n))return null;
  return inningsCard(teams[n-1],teams[2-n],balls,current&&match.innings===n&&match.status!=='completed');
 }).filter(Boolean);
}
