import { getMatch, getBalls } from './matchService.js';

const requests = new Map();
export const isAskMatchConfigured = (apiKey = process.env.GROQ_API_KEY) => Boolean(apiKey);
function allow(userId) {
  const now = Date.now(); const windowMs = 60_000; const limit = 5;
  const recent = (requests.get(userId) || []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) return false;
  recent.push(now); requests.set(userId, recent); return true;
}

export async function askMatch({ userId, matchId, question }) {
  if (!allow(userId)) return { error: 'Please wait before asking another match question.' };
  if (!isAskMatchConfigured()) return { error: 'Ask the Match is not configured yet.' };
  const match = await getMatch(matchId);
  if (!match) return { error: 'Match not found.' };
  const recentBalls = await getBalls(matchId, Math.max(0, Number(match.last_seq || match.latestSeq) - 18));
  const facts = {
    teams: [match.team_a, match.team_b], battingTeam: match.batting_team, bowlingTeam: match.bowling_team,
    innings: match.innings, runs: match.runs, wickets: match.wickets, overs: match.overs,
    extras: match.extras, target: match.target, status: match.status, cycle: match.cycle,
    recentDeliveries: recentBalls.slice(-12).map((ball) => ({ over: `${ball.over}.${ball.ball}`, commentary: ball.templateCommentary || ball.commentary, runs: ball.runs, wicket: ball.wicket, extraType: ball.extraType })),
  };
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile', temperature: 0.2, max_tokens: 140,
        messages: [
          { role: 'system', content: 'You answer cricket match questions using only the supplied JSON facts. Do not invent players, events, statistics, or predictions. If the facts do not contain an answer, say so clearly. Be concise and friendly.' },
          { role: 'user', content: `MATCH FACTS:\n${JSON.stringify(facts)}\n\nQUESTION:\n${question}` },
        ], }), signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return { error: 'Ask the Match is temporarily unavailable.' };
    const answer = (await response.json()).choices?.[0]?.message?.content?.trim();
    return answer && answer.length <= 1_000 ? { answer } : { error: 'Ask the Match could not create an answer.' };
  } catch { return { error: 'Ask the Match is temporarily unavailable.' }; }
}
