import {API,matchId} from './context';
import { getToken } from './auth';

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}`, ...options.headers }, ...options });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Prediction request failed');
  return body;
}
export const getMyPrediction = () => request(`/api/matches/${matchId}/predictions/me`);
export const savePrediction = (predictedTeam) => request(`/api/matches/${matchId}/predictions`, { method: 'POST', body: JSON.stringify({ predictedTeam }) });
