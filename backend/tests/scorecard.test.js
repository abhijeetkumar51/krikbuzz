import test from 'node:test';
import assert from 'node:assert/strict';
import {scorecard} from '../src/services/scorecard.js';
const match={team_a:'India',team_b:'Australia',cycle:5,status:'live',innings:1};
const ball=(runs=0,wicket=false,extra_type=null)=>({innings:1,runs,wicket,extra_type,is_legal:!extra_type,extra_runs:extra_type?1:0});
test('batters switch on odd runs and again at end of over',()=>{
 const [c]=scorecard(match,5,[ball(1),ball(4),ball(),ball(),ball(),ball(),ball(6)]);
 assert.deepEqual(c.batting.slice(0,2).map(b=>b.runs),[7,4]);
 assert.deepEqual(c.bowling.slice(0,2).map(b=>b.runs),[5,6]);
 assert.equal(c.batting[0].sr,350);
 assert.equal(c.stands[0].runs,11);
});
test('wides and no balls are charged to bowler without advancing over',()=>{
 const [c]=scorecard(match,5,[ball(0,false,'wide'),ball(4,false,'no-ball'),ball(0,true),ball(2)]);
 assert.deepEqual([c.runs,c.extras,c.batting[0].balls,c.batting[0].runs,c.batting[2].runs],[8,2,2,4,2]);
 assert.deepEqual([c.bowling[0].economy,c.bowling[0].wickets,c.bowling[0].overs],[24,1,'0.2']);
 assert.deepEqual(c.stands.map(s=>s.runs),[6,2]);
 assert.equal(c.fall[0].runs,6);
});
test('20 overs give five bowlers four maidens each and no current bowler',()=>{
 const [c]=scorecard({...match,innings:2},5,Array.from({length:120},()=>ball()));
 assert.ok(c.bowling.every(b=>b.maidens===4&&b.overs==='4.0'&&!b.current));
 assert.equal(c.overs,'20.0');
});
test('all out closes the pair and second innings starts with fresh players',()=>{
 const [a,b]=scorecard({...match,innings:2},5,[...Array.from({length:10},()=>ball(0,true)),{...ball(1),innings:2}]);
 assert.equal(a.fall.length,10);
 assert.equal(a.batting.filter(p=>p.status==='Not out').length,1);
 assert.equal(b.batting[0].runs,1);
 assert.equal(b.team,'Australia');
 assert.equal(b.bowling[0].wickets,0);
});
