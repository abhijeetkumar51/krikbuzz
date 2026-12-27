import {pool} from '../config/db.js';
import { Router } from 'express';
import { login, me, register, users } from '../controllers/auth.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
const router = Router();
router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, me);
router.get('/users', requireAuth, requireRole('admin'), users);
router.get('/predictions',requireAuth,async(req,res)=>{
 const {rows}=await pool.query(`SELECT p.match_id,p.cycle_number,p.predicted_team,p.points,m.team_a,m.team_b
 FROM predictions p JOIN matches m ON m.id=p.match_id WHERE user_id=$1 ORDER BY p.updated_at DESC LIMIT 50`,[req.user.id]);
 res.json({history:rows});
});
export default router;
