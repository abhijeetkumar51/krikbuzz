import {API,matchId} from './context';

export async function getLeaderboard() {
  const response = await fetch(`${API}/api/leaderboard?limit=20`);
  if (!response.ok) throw new Error('Could not load leaderboard');
  return response.json();
}
