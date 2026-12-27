import { askMatch } from '../services/askMatchService.js';

export async function ask(req, res, next) {
  try {
    const question = typeof req.body.question === 'string' ? req.body.question.trim().replace(/\s+/g, ' ') : '';
    if (question.length < 3 || question.length > 400) return res.status(400).json({ error: 'Ask a question between 3 and 400 characters.' });
    const result = await askMatch({ userId: req.user.id, matchId: req.params.id, question });
    if (result.error) return res.status(result.error.startsWith('Please wait') ? 429 : 503).json(result);
    return res.json(result);
  } catch (error) { return next(error); }
}
