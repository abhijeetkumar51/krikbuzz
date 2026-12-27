import { pool } from '../config/db.js';

const pending=new Set();

function promptFor(ball) {
  return JSON.stringify({
    innings: ball.innings,
    over: `${ball.over}.${ball.ball}`,
    runs: ball.runs,
    extraRuns: ball.extraRuns,
    extraType: ball.extraType,
    wicket: ball.wicket,
    totalRuns: ball.totalRuns,
    totalWickets: ball.totalWickets,
  });
}

export async function enrichCommentary(ball) {
  if (!process.env.GROQ_API_KEY || pending.has(ball.matchId)) return null;
  pending.add(ball.matchId);
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 48,
        messages: [
          { role: 'system', content: 'You are a lively but factual cricket commentator. Use only the supplied event facts. Write one sentence of at most 18 words. No markdown, no score invention.' },
          { role: 'user', content: promptFor(ball) },
        ],
      }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    const body = await response.json();
    const commentary = body.choices?.[0]?.message?.content?.trim().replace(/\s+/g, ' ');
    if (!commentary || commentary.length > 220) return null;
    await pool.query('UPDATE balls SET ai_commentary=$1 WHERE match_id=$2 AND seq=$3', [commentary, ball.matchId, ball.seq]);
    return commentary;
  } catch { return null; } finally { pending.delete(ball.matchId); }
}
