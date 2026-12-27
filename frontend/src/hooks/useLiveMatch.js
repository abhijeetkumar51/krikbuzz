import {useState,useEffect} from 'react';
import {getMatch,getBalls} from '../services/api';
import {WS,matchId} from '../services/context';
export function useLiveMatch(){
 const [match,setMatch]=useState(null),[balls,setBalls]=useState([]),[status,setStatus]=useState('Connecting'),[error,setError]=useState('');
 useEffect(()=>{
  let closed=false,ws,timer,last,attempt=0;
  function retry(){
   if(closed)return;
   setStatus(navigator.onLine?'Reconnecting':'Offline');
   timer=setTimeout(connect,Math.min(10000,500*2**attempt++));
  }
  async function connect(){
   try{
    const state=await getMatch();
    const history=await getBalls(last??Math.max(0,state.latestSeq-30));
    if(closed)return;
    last??=Math.max(0,state.latestSeq-30);
    for(const ball of history.balls){
     if(ball.seq!==last+1)throw Error('Missing delivery');
     last=ball.seq;
    }
    if(last>state.latestSeq){last=state.latestSeq}
    const batch=history.balls.filter(b=>b.seq<=last).reverse();
    setBalls(old=>[...batch,...old.filter(b=>!batch.some(n=>n.seq===b.seq))].slice(0,30));
    setMatch(state);setError('');
    ws=new WebSocket(WS+'/ws?matchId='+encodeURIComponent(matchId)+'&since='+last);
    ws.onclose=retry;
    ws.onmessage=({data})=>{
     if(closed)return;
     const m=JSON.parse(data);
     if(m.type==='synced'){if(m.match&&m.seq===last)setMatch(m.match);attempt=0;setStatus('Connected')}
     if(m.type==='match_status'&&m.match?.latestSeq>=last)setMatch(m.match);
     if(m.type==='commentary')setBalls(old=>old.map(b=>b.seq===m.seq?{...b,commentary:m.commentary}:b));
     if(m.type!=='ball'||m.seq<=last)return;
     if(m.seq!==last+1||!m.match){ws.close();return}
     last=m.seq;setMatch(m.match);setBalls(old=>[m,...old].slice(0,30))
    }
   }catch(e){if(!closed){setError(e.message);retry()}}
  }
  connect();return()=>{closed=true;clearTimeout(timer);ws?.close()}
 },[]);
 return {match,balls,status,error}
}
