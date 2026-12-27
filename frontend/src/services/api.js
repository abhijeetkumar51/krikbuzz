import {API,matchId} from './context';

async function request(path){const r=await fetch(`${API}${path}`);if(!r.ok)throw Error(`Request failed (${r.status})`);return r.json();}
export const getMatch=()=>request(`/api/matches/${matchId}`);
export const getBalls=(since=0)=>request(`/api/matches/${matchId}/balls?since=${since}`);
