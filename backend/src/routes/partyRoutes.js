import { Router } from 'express';
import { requireAuth, requireOrgContext, requireRole, ROLE_GROUPS } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { customerSchema, vendorSchema } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity } from '../utils/audit.js';
import { round2 } from '../utils/calculations.js';

function createPartyRouter({ table, foreignKey, docTable, schema, entityLabel }) {
  const router = Router();
  router.use(requireAuth, requireOrgContext);

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const { search = '', status = 'active' } = req.query;
      let query = req.supabase
        .from(table)
        .select('*')
        .eq('organization_id', req.org.id)
        .order('name', { ascending: true });

      if (status !== 'all') query = query.eq('status', status);
      if (search && String(search).trim()) {
        const term = String(search).trim().replace(/[%_]/g, '');
        query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,contact_name.ilike.%${term}%`);
      }

      const { data: parties, error } = await query;
      if (error) throw new AppError(500, 'FETCH_FAILED', error.message);

      // Attach live outstanding balance & document counts
      const { data: docs } = await req.supabase
        .from(docTable)
        .select(`${foreignKey}, total_amount, balance_due, status`)
        .eq('organization_id', req.org.id);

      const summaryMap = new Map();
      for (const doc of docs || []) {
        if (['cancelled', 'rejected'].includes(doc.status)) continue;
        const id = doc[foreignKey];
        const prev = summaryMap.get(id) || { total_amount: 0, outstanding_balance: 0, document_count: 0 };
        prev.total_amount = round2(prev.total_amount + Number(doc.total_amount || 0));
        if (doc.status !== 'paid' && doc.status !== 'draft') {
          prev.outstanding_balance = round2(prev.outstanding_balance + Number(doc.balance_due || 0));
        }
        prev.document_count += 1;
        summaryMap.set(id, prev);
      }

      const enriched = (parties || []).map((p) => {
        const summary = summaryMap.get(p.id) || { total_amount: 0, outstanding_balance: 0, document_count: 0 };
        // Hide tax_id for viewers/employees if sensitive
        const sanitized = { ...p, ...summary };
        if (['viewer', 'employee'].includes(req.org.role)) {
          sanitized.tax_id = sanitized.tax_id ? '••••••' : null;
        }
        return sanitized;
      });

      res.json({ items: enriched });
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const { data: party, error } = await req.supabase
        .from(table)
        .select('*')
        .eq('id', req.params.id)
        .eq('organization_id', req.org.id)
        .single();

      if (error || !party) throw new AppError(404, 'NOT_FOUND', `${entityLabel} not found.`);

      const { data: docs } = await req.supabase
        .from(docTable)
        .select('*')
        .eq('organization_id', req.org.id)
        .eq(foreignKey, party.id)
        .order('issue_date', { ascending: false });

      if (['viewer', 'employee'].includes(req.org.role) && party.tax_id) {
        party.tax_id = '••••••';
      }

      res.json({ item: party, documents: docs || [] });
    })
  );

  router.post(
    '/',
    requireRole(ROLE_GROUPS.FINANCE_WRITE),
    validate(schema),
    asyncHandler(async (req, res) => {
      const payload = {
        ...req.body,
        email: req.body.email || null,
        organization_id: req.org.id,
        created_by: req.user.id,
      };
      const { data, error } = await req.supabase.from(table).insert(payload).select('*').single();
      if (error) throw new AppError(400, 'CREATE_FAILED', error.message);

      await logActivity(req.supabase, {
        organizationId: req.org.id,
        actorId: req.user.id,
        action: `${entityLabel.toLowerCase()}.created`,
        entityType: entityLabel.toLowerCase(),
        entityId: data.id,
        metadata: { name: data.name },
        ipAddress: req.ip,
      });

      res.status(201).json({ item: data });
    })
  );

  router.put(
    '/:id',
    requireRole(ROLE_GROUPS.FINANCE_WRITE),
    validate(schema),
    asyncHandler(async (req, res) => {
      const payload = { ...req.body, email: req.body.email || null };
      const { data, error } = await req.supabase
        .from(table)
        .update(payload)
        .eq('id', req.params.id)
        .eq('organization_id', req.org.id)
        .select('*')
        .single();

      if (error) throw new AppError(400, 'UPDATE_FAILED', error.message);

      await logActivity(req.supabase, {
        organizationId: req.org.id,
        actorId: req.user.id,
        action: `${entityLabel.toLowerCase()}.updated`,
        entityType: entityLabel.toLowerCase(),
        entityId: data.id,
        metadata: { name: data.name },
        ipAddress: req.ip,
      });

      res.json({ item: data });
    })
  );

  router.patch(
    '/:id/archive',
    requireRole(ROLE_GROUPS.FINANCE_WRITE),
    asyncHandler(async (req, res) => {
      const nextStatus = req.body?.status === 'active' ? 'active' : 'archived';
      const { data, error } = await req.supabase
        .from(table)
        .update({ status: nextStatus })
        .eq('id', req.params.id)
        .eq('organization_id', req.org.id)
        .select('id, name, status')
        .single();

      if (error) throw new AppError(400, 'ARCHIVE_FAILED', error.message);

      await logActivity(req.supabase, {
        organizationId: req.org.id,
        actorId: req.user.id,
        action: `${entityLabel.toLowerCase()}.${nextStatus}`,
        entityType: entityLabel.toLowerCase(),
        entityId: data.id,
        ipAddress: req.ip,
      });

      res.json({ item: data });
    })
  );

  return router;
}

export const vendorRoutes = createPartyRouter({
  table: 'vendors',
  foreignKey: 'vendor_id',
  docTable: 'bills',
  schema: vendorSchema,
  entityLabel: 'Vendor',
});

export const customerRoutes = createPartyRouter({
  table: 'customers',
  foreignKey: 'customer_id',
  docTable: 'invoices',
  schema: customerSchema,
  entityLabel: 'Customer',
});
