import { Router } from 'express';
import { requireAuth, requireOrgContext, requireRole, ROLE_GROUPS } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadDocument } from '../middleware/upload.js';
import { billSchema } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { calculateDocumentTotals } from '../utils/calculations.js';
import { logActivity } from '../utils/audit.js';
import { toCsv } from '../utils/csv.js';
import { uploadPrivateDocument, createSignedDocumentUrl } from '../services/storageService.js';
import { notifyApprovers } from '../services/notificationService.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('bills')
      .select('bill_number, issue_date, due_date, currency, subtotal, tax_amount, discount_amount, total_amount, amount_paid, balance_due, status, vendors(name)')
      .eq('organization_id', req.org.id)
      .order('issue_date', { ascending: false });

    if (error) throw new AppError(500, 'EXPORT_FAILED', error.message);

    const csv = toCsv(
      [
        { key: 'bill_number', label: 'Bill Number' },
        { label: 'Vendor', value: (r) => r.vendors?.name || '' },
        { key: 'issue_date', label: 'Issue Date' },
        { key: 'due_date', label: 'Due Date' },
        { key: 'currency', label: 'Currency' },
        { key: 'subtotal', label: 'Subtotal' },
        { key: 'tax_amount', label: 'Tax' },
        { key: 'discount_amount', label: 'Discount' },
        { key: 'total_amount', label: 'Total' },
        { key: 'amount_paid', label: 'Paid' },
        { key: 'balance_due', label: 'Balance Due' },
        { key: 'status', label: 'Status' },
      ],
      data || []
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="thakura-bills.csv"');
    res.send(csv);
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status = 'all', sort = 'due_date', order = 'asc', page = 1, pageSize = 25 } = req.query;
    const allowedSort = ['bill_number', 'issue_date', 'due_date', 'total_amount', 'balance_due', 'status', 'created_at'];
    const sortCol = allowedSort.includes(sort) ? sort : 'due_date';
    const ascending = order === 'asc';
    const limit = Math.min(100, Math.max(1, Number(pageSize)));
    const from = (Math.max(1, Number(page)) - 1) * limit;

    let query = req.supabase
      .from('bills')
      .select('*, vendors(id, name, email)', { count: 'exact' })
      .eq('organization_id', req.org.id)
      .order(sortCol, { ascending })
      .range(from, from + limit - 1);

    if (status !== 'all') query = query.eq('status', status);
    if (search && String(search).trim()) {
      const term = String(search).trim().replace(/[%_]/g, '');
      query = query.or(`bill_number.ilike.%${term}%,description.ilike.%${term}%`);
    }

    const { data, count, error } = await query;
    if (error) throw new AppError(500, 'BILLS_LIST_FAILED', error.message);

    res.json({ items: data || [], total: count || 0, page: Number(page), pageSize: limit });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { data: bill, error } = await req.supabase
      .from('bills')
      .select('*, vendors(*), bill_items(*)')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .single();

    if (error || !bill) throw new AppError(404, 'BILL_NOT_FOUND', 'Bill not found.');

    const [paymentsRes, historyRes] = await Promise.all([
      req.supabase
        .from('payments')
        .select('*')
        .eq('organization_id', req.org.id)
        .eq('bill_id', bill.id)
        .order('payment_date', { ascending: false }),
      req.supabase
        .from('approval_history')
        .select('*')
        .eq('organization_id', req.org.id)
        .eq('entity_type', 'bill')
        .eq('entity_id', bill.id)
        .order('created_at', { ascending: false }),
    ]);

    res.json({
      bill,
      payments: paymentsRes.data || [],
      approvalHistory: historyRes.data || [],
    });
  })
);

router.post(
  '/',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  validate(billSchema),
  asyncHandler(async (req, res) => {
    const { items, discount_amount, tax_amount, status = 'draft', ...rest } = req.body;
    const totals = calculateDocumentTotals(items, discount_amount, tax_amount);

    const { data: bill, error } = await req.supabase
      .from('bills')
      .insert({
        ...rest,
        organization_id: req.org.id,
        subtotal: totals.subtotal,
        tax_amount: totals.tax_amount,
        discount_amount: totals.discount_amount,
        total_amount: totals.total_amount,
        status: status === 'cancelled' ? 'draft' : status,
        created_by: req.user.id,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError(409, 'DUPLICATE_BILL_NUMBER', 'A bill with this number already exists in your organization.');
      }
      throw new AppError(400, 'BILL_CREATE_FAILED', error.message);
    }

    const lineRows = totals.items.map((item) => ({
      ...item,
      bill_id: bill.id,
      organization_id: req.org.id,
    }));
    const { error: itemErr } = await req.supabase.from('bill_items').insert(lineRows);
    if (itemErr) throw new AppError(400, 'BILL_ITEMS_FAILED', itemErr.message);

    if (bill.status === 'pending_approval') {
      await req.supabase.from('approvals').insert({
        organization_id: req.org.id,
        entity_type: 'bill',
        entity_id: bill.id,
        requested_by: req.user.id,
        amount: bill.total_amount,
        currency: bill.currency,
        summary: `Bill ${bill.bill_number}`,
      });
      await req.supabase.from('approval_history').insert({
        organization_id: req.org.id,
        entity_type: 'bill',
        entity_id: bill.id,
        action: 'submitted',
        actor_id: req.user.id,
      });
      await notifyApprovers(req.supabaseAdmin, req.org.id, {
        type: 'bill_approval_request',
        title: `Bill approval requested: ${bill.bill_number}`,
        message: `Amount ${bill.currency} ${bill.total_amount} awaits approval.`,
        entityType: 'bill',
        entityId: bill.id,
      });
    }

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'bill.created',
      entityType: 'bill',
      entityId: bill.id,
      metadata: { bill_number: bill.bill_number, total_amount: bill.total_amount },
      ipAddress: req.ip,
    });

    res.status(201).json({ bill });
  })
);

router.put(
  '/:id',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  validate(billSchema),
  asyncHandler(async (req, res) => {
    const { data: existing } = await req.supabase
      .from('bills')
      .select('id, status')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .maybeSingle();

    if (!existing) throw new AppError(404, 'BILL_NOT_FOUND', 'Bill not found.');
    if (['paid', 'partially_paid'].includes(existing.status)) {
      throw new AppError(400, 'BILL_LOCKED', 'Cannot modify line items of a bill that already has payments recorded.');
    }

    const { items, discount_amount, tax_amount, status, ...rest } = req.body;
    const totals = calculateDocumentTotals(items, discount_amount, tax_amount);

    const { data: bill, error } = await req.supabase
      .from('bills')
      .update({
        ...rest,
        subtotal: totals.subtotal,
        tax_amount: totals.tax_amount,
        discount_amount: totals.discount_amount,
        total_amount: totals.total_amount,
        ...(status ? { status } : {}),
      })
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .select('*')
      .single();

    if (error) throw new AppError(400, 'BILL_UPDATE_FAILED', error.message);

    await req.supabase.from('bill_items').delete().eq('bill_id', bill.id).eq('organization_id', req.org.id);
    await req.supabase.from('bill_items').insert(
      totals.items.map((item) => ({ ...item, bill_id: bill.id, organization_id: req.org.id }))
    );

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'bill.updated',
      entityType: 'bill',
      entityId: bill.id,
      metadata: { bill_number: bill.bill_number },
      ipAddress: req.ip,
    });

    res.json({ bill });
  })
);

router.post(
  '/:id/submit',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  asyncHandler(async (req, res) => {
    const { data: bill, error } = await req.supabase
      .from('bills')
      .select('*')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .single();

    if (error || !bill) throw new AppError(404, 'BILL_NOT_FOUND', 'Bill not found.');
    if (!['draft', 'rejected'].includes(bill.status)) {
      throw new AppError(400, 'INVALID_STATUS_TRANSITION', 'Only draft or rejected bills can be submitted for approval.');
    }

    await req.supabase
      .from('bills')
      .update({ status: 'pending_approval', rejection_reason: null })
      .eq('id', bill.id)
      .eq('organization_id', req.org.id);

    const { data: approval } = await req.supabase
      .from('approvals')
      .insert({
        organization_id: req.org.id,
        entity_type: 'bill',
        entity_id: bill.id,
        requested_by: req.user.id,
        amount: bill.total_amount,
        currency: bill.currency,
        summary: `Bill ${bill.bill_number}`,
      })
      .select('*')
      .single();

    await req.supabase.from('approval_history').insert({
      organization_id: req.org.id,
      approval_id: approval?.id || null,
      entity_type: 'bill',
      entity_id: bill.id,
      action: 'submitted',
      actor_id: req.user.id,
    });

    await notifyApprovers(req.supabaseAdmin, req.org.id, {
      type: 'bill_approval_request',
      title: `Bill approval requested: ${bill.bill_number}`,
      message: `Amount ${bill.currency} ${bill.total_amount} awaits review.`,
      entityType: 'bill',
      entityId: bill.id,
    });

    res.json({ message: 'Bill submitted for approval.', approval });
  })
);

router.post(
  '/:id/document',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  uploadDocument.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError(400, 'FILE_REQUIRED', 'Please attach a PDF or image file.');
    const uploaded = await uploadPrivateDocument(req.supabase, {
      organizationId: req.org.id,
      folder: 'bills',
      file: req.file,
    });

    const { data, error } = await req.supabase
      .from('bills')
      .update({
        document_path: uploaded.path,
        document_name: uploaded.name,
        document_mime: uploaded.mime,
      })
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .select('id, document_path, document_name, document_mime')
      .single();

    if (error) throw new AppError(400, 'DOCUMENT_SAVE_FAILED', error.message);
    res.json({ document: data });
  })
);

router.get(
  '/:id/document-url',
  asyncHandler(async (req, res) => {
    const { data: bill } = await req.supabase
      .from('bills')
      .select('document_path, document_name')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .maybeSingle();

    if (!bill) throw new AppError(404, 'BILL_NOT_FOUND', 'Bill not found.');
    const signedUrl = await createSignedDocumentUrl(req.supabase, bill.document_path, 300);
    res.json({ url: signedUrl, name: bill.document_name });
  })
);

router.delete(
  '/:id',
  requireRole(ROLE_GROUPS.APPROVERS),
  asyncHandler(async (req, res) => {
    const { data: bill } = await req.supabase
      .from('bills')
      .select('id, bill_number, status')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .maybeSingle();

    if (!bill) throw new AppError(404, 'BILL_NOT_FOUND', 'Bill not found.');
    if (['paid', 'partially_paid'].includes(bill.status)) {
      throw new AppError(400, 'BILL_DELETE_BLOCKED', 'Cannot delete a bill with recorded payments.');
    }

    const { error } = await req.supabase
      .from('bills')
      .delete()
      .eq('id', bill.id)
      .eq('organization_id', req.org.id);

    if (error) throw new AppError(400, 'BILL_DELETE_FAILED', error.message);

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'bill.deleted',
      entityType: 'bill',
      entityId: bill.id,
      metadata: { bill_number: bill.bill_number },
      ipAddress: req.ip,
    });

    res.json({ message: 'Bill deleted.' });
  })
);

export default router;
