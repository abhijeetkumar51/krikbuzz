import {scorecard} from '../services/scorecard.js';
import {pool} from '../config/db.js';
import { Router } from 'express';
import { getMatch, getBalls, viewMatch } from '../services/matchService.js';
import { requireAuth } from '../middleware/auth.js';
import { getMine, save } from '../controllers/prediction.controller.js';
import { history } from '../controllers/chat.controller.js';
import { ask } from '../controllers/askMatch.controller.js';
import { listMatches, validateListQuery } from '../repositories/matchRepositoryV3.js';

const router = Router();
router.get('/', async (req, res, next) => {
  try {
    const query = validateListQuery(req.query); if (query.error) return res.status(400).json({ error: query.error });
    const result = await listMatches(query);
    return res.json({ matches: result.matches.map(viewMatch), pagination: { page: query.page, limit: query.limit, total: result.total, totalPages: Math.ceil(result.total / query.limit) } });
  } catch (error) { return next(error); }
});
router.get('/:id', async (req, res, next) => { try { const match = await getMatch(req.params.id); return match ? res.json(match) : res.status(404).json({ error: 'Match not found' }); } catch (error) { return next(error); } });
router.get('/:id/balls', async (req, res, next) => {
  try { const since = Number(req.query.since ?? 0); if (!Number.isInteger(since) || since < 0) return res.status(400).json({ error: 'since must be a non-negative integer' }); if (!await getMatch(req.params.id)) return res.status(404).json({ error: 'Match not found' }); return res.json({ balls: await getBalls(req.params.id, since) }); } catch (error) { return next(error); }
});
router.get('/:id/scorecard/:cycle',async(req,res)=>{
 const cycle=Number(req.params.cycle);
 if(!/^\d+$/.test(req.params.cycle)||!Number.isSafeInteger(cycle)||cycle<1)return res.sendStatus(400);
 const match=await getMatch(req.params.id);
 if(!match||cycle>match.cycle)return res.sendStatus(404);
 const {rows}=await pool.query(`SELECT innings,runs,extra_runs,extra_type,wicket,is_legal
   FROM balls WHERE match_id=$1 AND cycle_number=$2 AND seq<=$3 ORDER BY seq`,
   [match.id,cycle,match.latestSeq]);
 if(!rows.length&&cycle!==match.cycle)return res.sendStatus(404);
 res.json({cycle,simulated:true,innings:scorecard(match,cycle,rows)});
});
router.get('/:id/innings/:cycle',async(req,res)=>{
 const cycle=Number(req.params.cycle);
 if(!Number.isSafeInteger(cycle)||cycle<1||cycle>2147483647)return res.sendStatus(400);
 const {rows}=await pool.query(`SELECT innings,over_number AS over, sum(runs+extra_runs)::int AS runs,
 sum(extra_runs)::int AS extras,count(*) FILTER(WHERE wicket)::int AS wickets,
 count(*) FILTER(WHERE is_legal)::int AS legal,count(*) FILTER(WHERE runs=4)::int AS fours,
 count(*) FILTER(WHERE runs=6)::int AS sixes FROM balls WHERE match_id=$1 AND cycle_number=$2
 GROUP BY innings,over_number ORDER BY innings,over_number`,[req.params.id,cycle]);
 res.json({overs:rows})
});
router.get('/:id/predictions/me', requireAuth, getMine);
router.post('/:id/predictions', requireAuth, save);
router.get('/:id/chat', history);
router.post('/:id/ask', requireAuth, ask);
export default router;
