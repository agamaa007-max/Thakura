import { Router } from 'express';
import { requireAuth, requireOrgContext, requireRole, ROLE_GROUPS } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { approvalDecisionSchema } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity } from '../utils/audit.js';
import { createNotification } from '../services/notificationService.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status = 'pending' } = req.query;
    let query = req.supabase
      .from('approvals')
      .select('*')
      .eq('organization_id', req.org.id)
      .order('created_at', { ascending: false });

    if (status !== 'all') query = query.eq('status', status);
    const { data, error } = await query;
    if (error) throw new AppError(500, 'APPROVALS_FETCH_FAILED', error.message);
    res.json({ items: data || [] });
  })
);

router.get(
  '/history',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('approval_history')
      .select('*')
      .eq('organization_id', req.org.id)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw new AppError(500, 'HISTORY_FETCH_FAILED', error.message);
    res.json({ items: data || [] });
  })
);

async function processDecision(req, res, decision) {
  const { reason = '' } = req.body || {};
  if (decision === 'rejected' && !reason.trim()) {
    throw new AppError(400, 'REASON_REQUIRED', 'A rejection reason is required.');
  }

  const { data: approval, error } = await req.supabase
    .from('approvals')
    .select('*')
    .eq('id', req.params.id)
    .eq('organization_id', req.org.id)
    .single();

  if (error || !approval) throw new AppError(404, 'APPROVAL_NOT_FOUND', 'Approval request not found.');
  if (approval.status !== 'pending') {
    throw new AppError(400, 'ALREADY_DECIDED', `This approval has already been ${approval.status}.`);
  }

  const now = new Date().toISOString();
  await req.supabase
    .from('approvals')
    .update({
      status: decision,
      decided_by: req.user.id,
      decided_at: now,
      decision_reason: reason || null,
    })
    .eq('id', approval.id)
    .eq('organization_id', req.org.id);

  const table = approval.entity_type === 'bill' ? 'bills' : 'expenses';
  const updateFields =
    decision === 'approved'
      ? { status: 'approved', approved_by: req.user.id, approved_at: now }
      : { status: 'rejected', rejected_by: req.user.id, rejected_at: now, rejection_reason: reason };

  await req.supabase
    .from(table)
    .update(updateFields)
    .eq('id', approval.entity_id)
    .eq('organization_id', req.org.id);

  await req.supabase.from('approval_history').insert({
    organization_id: req.org.id,
    approval_id: approval.id,
    entity_type: approval.entity_type,
    entity_id: approval.entity_id,
    action: decision,
    actor_id: req.user.id,
    comment: reason || null,
  });

  if (approval.requested_by) {
    await createNotification(req.supabaseAdmin || req.supabase, {
      organizationId: req.org.id,
      userId: approval.requested_by,
      type: `${approval.entity_type}_${decision}`,
      title: `${approval.entity_type === 'bill' ? 'Bill' : 'Expense'} ${decision}`,
      message: `${approval.summary}${reason ? ` — Reason: ${reason}` : ''}`,
      entityType: approval.entity_type,
      entityId: approval.entity_id,
    });
  }

  await logActivity(req.supabase, {
    organizationId: req.org.id,
    actorId: req.user.id,
    action: `approval.${decision}`,
    entityType: approval.entity_type,
    entityId: approval.entity_id,
    metadata: { approval_id: approval.id, reason: reason || null },
    ipAddress: req.ip,
  });

  res.json({ message: `Request ${decision}.`, status: decision });
}

router.post(
  '/:id/approve',
  requireRole(ROLE_GROUPS.APPROVERS),
  validate(approvalDecisionSchema),
  asyncHandler((req, res) => processDecision(req, res, 'approved'))
);

router.post(
  '/:id/reject',
  requireRole(ROLE_GROUPS.APPROVERS),
  validate(approvalDecisionSchema),
  asyncHandler((req, res) => processDecision(req, res, 'rejected'))
);

export default router;
