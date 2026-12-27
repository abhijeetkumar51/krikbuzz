import {Icon} from './Icons';
import React, { useState } from 'react';
import { askMatch } from '../services/askMatch';

export default function AskMatch({ user, onSignIn }) {
  const [question, setQuestion] = useState(''); const [answer, setAnswer] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  async function submit(event) { event.preventDefault(); if (!user) { onSignIn(); return; } if (question.trim().length < 3) return; setLoading(true); setError(''); setAnswer(''); try { const result = await askMatch(question); setAnswer(result.answer); } catch (reason) { setError(reason.message); } finally { setLoading(false); } }
  return <section className="panel ask-panel"><div><h2><Icon name="spark"/> Ask the Match</h2><p>Ask about the live score or recent balls.</p></div><form onSubmit={submit}><input aria-label="Your match question" value={question} maxLength="400" onChange={(event) => setQuestion(event.target.value)} placeholder={'What happened last over?'} disabled={loading} /><button aria-label={user?'Ask':'Sign in to ask'} disabled={loading}>{loading ? 'Thinking…' : <Icon name="arrow"/>}</button></form>{answer && <p className="ask-answer">{answer}</p>}{error && <p className="auth-error">{error}</p>}</section>;
}
