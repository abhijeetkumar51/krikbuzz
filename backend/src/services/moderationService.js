const blockedPatterns = [
  /\b(kys|kill\s+yourself)\b/i,
  /\b(i\s*(will|'ll)\s+kill\s+you)\b/i,
];
const suspiciousPatterns = [
  /https?:\/\/\S+/i,
  /(.)\1{9,}/,
];

export function moderateChat(message) {
  if (blockedPatterns.some((pattern) => pattern.test(message))) return { action: 'block', reason: 'unsafe_content' };
  if (suspiciousPatterns.some((pattern) => pattern.test(message))) return { action: 'flag', reason: 'spam_or_link' };
  return { action: 'approve', reason: null };
}

export async function moderateChatWithAi(message) {
  const local = moderateChat(message);
  if (local.action === 'block' || !process.env.GROQ_API_KEY || process.env.GROQ_MODERATION_ENABLED === 'false') return local;
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile', temperature: 0, max_tokens: 24,
        messages: [
          { role: 'system', content: 'Classify this public cricket-chat message. Reply with exactly one word: ALLOW, FLAG, or BLOCK. BLOCK only for credible violent threats, targeted abuse, or self-harm encouragement. FLAG for likely spam, scams, explicit abuse, or hostile content needing moderator review. ALLOW ordinary sporting discussion.' },
          { role: 'user', content: message },
        ],
      }),
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return local;
    const verdict = (await response.json()).choices?.[0]?.message?.content?.trim().toUpperCase();
    if (verdict === 'BLOCK') return { action: 'block', reason: 'ai_unsafe_content' };
    if (verdict === 'FLAG') return { action: 'flag', reason: 'ai_review' };
    return local;
  } catch { return local; }
}
