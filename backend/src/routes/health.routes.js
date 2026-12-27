import { Router } from 'express'; const r=Router(); r.get('/',(_q,res)=>res.json({status:'ok'})); export default r;
