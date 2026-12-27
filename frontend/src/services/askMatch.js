import {API,matchId} from './context';
import { getToken } from './auth';

export async function askMatch(question) {
  const response = await fetch(`${API}/api/matches/${matchId}/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` }, body: JSON.stringify({ question }) });
  const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Could not answer your question'); return body;
}
