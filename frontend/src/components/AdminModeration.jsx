import React, { useEffect, useState } from 'react';
import { approveMessage, getFlaggedMessages, rejectMessage } from '../services/admin';

export default function AdminModeration({ user }) {
  const [messages, setMessages] = useState([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  useEffect(() => { if (user?.role !== 'admin') return; getFlaggedMessages().then(({ messages: queue }) => setMessages(queue)).catch((reason) => setError(reason.message)).finally(() => setLoading(false)); }, [user]);
  if (user?.role !== 'admin') return null;
  async function act(id, action) { setError(''); try { if (action === 'approve') await approveMessage(id); else await rejectMessage(id); setMessages((queue) => queue.filter((message) => message.id !== id)); } catch (reason) { setError(reason.message); } }
  return <section className="panel moderation-panel"><div className="moderation-title"><div><h2>Admin moderation queue</h2><p>Flagged messages stay private until approved.</p></div><span>{messages.length} PENDING</span></div>{loading ? <p>Loading review queue…</p> : messages.length ? <div className="moderation-list">{messages.map((message) => <article key={message.id}><p><b>{message.user.name}</b> · {message.message}</p><small>Flagged: {message.moderationReason}</small><div><button className="approve" onClick={() => act(message.id, 'approve')}>Approve</button><button className="reject" onClick={() => act(message.id, 'reject')}>Reject</button></div></article>)}</div> : <p>No flagged messages waiting for review.</p>}{error && <p className="auth-error">{error}</p>}</section>;
}
