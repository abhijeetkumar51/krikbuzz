import {API,matchId} from './context';

export async function getChat(since = 0) {
  const response = await fetch(`${API}/api/matches/${matchId}/chat?since=${since}`);
  if (!response.ok) throw new Error('Could not load chat history');
  return response.json();
}
