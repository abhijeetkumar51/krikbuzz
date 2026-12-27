import { approveChat, chatCounts, chatView, listFlaggedChat, removeChat } from '../repositories/chatRepository.js';
import { chatEvents } from '../services/chatEvents.js';
import { listUsers, updateUserRole } from '../repositories/userRepository.js';
import { getMatch } from '../services/matchService.js';

export async function flagged(_req, res, next) {
  try { return res.json({ messages: (await listFlaggedChat()).map((message) => ({ ...chatView(message), moderationReason: message.moderation_reason })) }); } catch (error) { return next(error); }
}
export async function approve(req, res, next) {
  try {
    const id = Number(req.params.id); if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid chat message id' });
    const message = await approveChat(id); if (!message) return res.status(404).json({ error: 'Flagged chat message not found' });
    const view = chatView(message); chatEvents.emit('approved', view);
    return res.json({ message: view });
  } catch (error) { return next(error); }
}
export async function remove(req, res, next) {
  try {
    const id = Number(req.params.id); if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid chat message id' });
    if (!await removeChat(id)) return res.status(404).json({ error: 'Flagged chat message not found' });
    return res.status(204).end();
  } catch (error) { return next(error); }
}
export async function overview(_req, res, next) {
  try {
    const users = await listUsers(); const chat = await chatCounts(); const match = await getMatch('demo');
    return res.json({ users: users.length, admins: users.filter((user) => user.role === 'admin').length, chatMessages: chat.total, flaggedMessages: chat.flagged, match: { cycle: match.cycle, innings: match.innings, runs: match.runs, wickets: match.wickets, overs: match.overs } });
  } catch (error) { return next(error); }
}
export async function users(_req, res, next) {
  try { return res.json({ users: (await listUsers()).map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.created_at })) }); } catch (error) { return next(error); }
}
export async function changeRole(req, res, next) {
  try {
    const role = req.body.role;
    if (!['fan', 'admin'].includes(role)) return res.status(400).json({ error: 'Role must be fan or admin.' });
    if (req.user.id === req.params.id && role !== 'admin') return res.status(400).json({ error: 'You cannot remove your own admin role.' });
    const user = await updateUserRole(req.params.id, role); if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { return next(error); }
}
