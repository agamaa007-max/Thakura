import { Router } from 'express';
import { isStripeConfigured } from '../config/env.js';
import { requireAuth, requireOrgContext, requireRole, ROLE_GROUPS } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { settingsUpdateSchema } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity } from '../utils/audit.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [orgRes, settingsRes, subRes] = await Promise.all([
      req.supabase.from('organizations').select('*').eq('id', req.org.id).single(),
      req.supabase.from('organization_settings').select('*').eq('organization_id', req.org.id).maybeSingle(),
      req.supabase.from('subscriptions').select('*').eq('organization_id', req.org.id).maybeSingle(),
    ]);

    if (orgRes.error) throw new AppError(500, 'SETTINGS_FETCH_FAILED', orgRes.error.message);

    res.json({
      organization: orgRes.data,
      settings: settingsRes.data || {},
      subscription: subRes.data || { plan_key: 'free', status: 'active' },
      billingProviderConfigured: isStripeConfigured(),
    });
  })
);

router.put(
  '/',
  requireRole(ROLE_GROUPS.ADMINS),
  validate(settingsUpdateSchema),
  asyncHandler(async (req, res) => {
    const { organization, settings } = req.body;
    if (organization && Object.keys(organization).length > 0) {
      const { error } = await req.supabase
        .from('organizations')
        .update({ ...organization, email: organization.email === '' ? null : organization.email })
        .eq('id', req.org.id);
      if (error) throw new AppError(400, 'ORG_UPDATE_FAILED', error.message);
    }

    if (settings && Object.keys(settings).length > 0) {
      const { error } = await req.supabase
        .from('organization_settings')
        .upsert({ organization_id: req.org.id, ...settings });
      if (error) throw new AppError(400, 'SETTINGS_UPDATE_FAILED', error.message);
    }

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'settings.updated',
      entityType: 'organization_settings',
      entityId: req.org.id,
      ipAddress: req.ip,
    });

    const [orgRes, settingsRes] = await Promise.all([
      req.supabase.from('organizations').select('*').eq('id', req.org.id).single(),
      req.supabase.from('organization_settings').select('*').eq('organization_id', req.org.id).maybeSingle(),
    ]);

    res.json({ organization: orgRes.data, settings: settingsRes.data || {} });
  })
);

router.get(
  '/subscription',
  asyncHandler(async (req, res) => {
    const monthStart = `${new Date().toISOString().slice(0, 7)}-01`;
    const [subRes, invCountRes, memberCountRes, aiCountRes] = await Promise.all([
      req.supabase.from('subscriptions').select('*').eq('organization_id', req.org.id).maybeSingle(),
      req.supabase.from('invoices').select('id', { count: 'exact', head: true }).eq('organization_id', req.org.id).gte('created_at', monthStart),
      req.supabase.from('organization_members').select('id', { count: 'exact', head: true }).eq('organization_id', req.org.id).eq('status', 'active'),
      req.supabase.from('ai_usage_logs').select('id', { count: 'exact', head: true }).eq('organization_id', req.org.id).gte('created_at', monthStart),
    ]);

    res.json({
      subscription: subRes.data || { plan_key: 'free', status: 'active' },
      usage: {
        invoicesThisMonth: invCountRes.count || 0,
        activeMembers: memberCountRes.count || 0,
        aiRequestsThisMonth: aiCountRes.count || 0,
      },
      billingProviderConfigured: isStripeConfigured(),
    });
  })
);

router.get(
  '/activity-logs',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('activity_logs')
      .select('*')
      .eq('organization_id', req.org.id)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw new AppError(500, 'ACTIVITY_FETCH_FAILED', error.message);
    res.json({ items: data || [] });
  })
);

export default router;
