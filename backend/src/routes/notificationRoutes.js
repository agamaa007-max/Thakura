import { Router } from 'express';
import { requireAuth, requireOrgContext } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('notifications')
      .select('*')
      .eq('organization_id', req.org.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw new AppError(500, 'NOTIFICATIONS_FAILED', error.message);
    const unreadCount = (data || []).filter((n) => !n.is_read).length;
    res.json({ items: data || [], unreadCount });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .select('*')
      .single();

    if (error) throw new AppError(400, 'MARK_READ_FAILED', error.message);
    res.json({ item: data });
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('organization_id', req.org.id)
      .eq('is_read', false);

    if (error) throw new AppError(400, 'MARK_ALL_READ_FAILED', error.message);
    res.json({ message: 'All notifications marked as read.' });
  })
);

export default router;
