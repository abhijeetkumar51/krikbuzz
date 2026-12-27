import { Router } from 'express'; import { pool } from '../config/db.js'; import { getMatch,getBalls,viewMatch } from '../services/matchService.js'; import { requireAuth } from '../middleware/auth.js'; import { getMine, save } from '../controllers/prediction.controller.js'; import { history } from '../controllers/chat.controller.js'; import { ask } from '../controllers/askMatch.controller.js'; const r=Router();
r.get('/',async(_q,res,next)=>{try{const {rows}=await pool.query('SELECT * FROM matches ORDER BY id');res.json({matches:rows.map(viewMatch)});}catch(e){next(e)}});
r.get('/:id',async(req,res,next)=>{try{const m=await getMatch(req.params.id);if(!m)return res.status(404).json({error:'Match not found'});res.json(m)}catch(e){next(e)}});
r.get('/:id/balls',async(req,res,next)=>{try{const since=Number(req.query.since??0);if(!Number.isInteger(since)||since<0)return res.status(400).json({error:'since must be a non-negative integer'});if(!await getMatch(req.params.id))return res.status(404).json({error:'Match not found'});res.json({balls:await getBalls(req.params.id,since)})}catch(e){next(e)}});
r.get('/:id/predictions/me', requireAuth, getMine);
r.post('/:id/predictions', requireAuth, save);
r.get('/:id/chat', history);
r.post('/:id/ask', requireAuth, ask);
export default r;
