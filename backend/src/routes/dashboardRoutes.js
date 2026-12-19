import { Router } from 'express';
import { requireAuth, requireOrgContext } from '../middleware/auth.js';
import { asyncHandler } from '../utils/errors.js';
import { buildFinancialSnapshot } from '../services/dashboardService.js';

const router = Router();

router.use(requireAuth, requireOrgContext);

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const months = Math.min(12, Math.max(3, Number(req.query.months || 6)));
    const snapshot = await buildFinancialSnapshot(req.supabase, req.org.id, months);
    res.json(snapshot);
  })
);

export default router;
