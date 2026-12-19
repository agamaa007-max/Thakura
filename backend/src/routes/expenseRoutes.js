import { Router } from 'express';
import { requireAuth, requireOrgContext, requireRole, ROLE_GROUPS } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadDocument } from '../middleware/upload.js';
import { expenseCategorySchema, expenseSchema } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity } from '../utils/audit.js';
import { toCsv } from '../utils/csv.js';
import { uploadPrivateDocument, createSignedDocumentUrl } from '../services/storageService.js';
import { notifyApprovers } from '../services/notificationService.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('expense_categories')
      .select('*')
      .eq('organization_id', req.org.id)
      .order('name', { ascending: true });
    if (error) throw new AppError(500, 'CATEGORIES_FETCH_FAILED', error.message);
    res.json({ items: data || [] });
  })
);

router.post(
  '/categories',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  validate(expenseCategorySchema),
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('expense_categories')
      .insert({ ...req.body, organization_id: req.org.id, is_system: false })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') throw new AppError(409, 'DUPLICATE_CATEGORY', 'Category already exists.');
      throw new AppError(400, 'CATEGORY_CREATE_FAILED', error.message);
    }
    res.status(201).json({ item: data });
  })
);

router.delete(
  '/categories/:id',
  requireRole(ROLE_GROUPS.ADMINS),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('expense_categories')
      .delete()
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .eq('is_system', false);
    if (error) throw new AppError(400, 'CATEGORY_DELETE_FAILED', error.message);
    res.json({ message: 'Category removed.' });
  })
);

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('expenses')
      .select('expense_date, description, vendor_name, category_name, currency, amount, tax_amount, total_amount, status, notes')
      .eq('organization_id', req.org.id)
      .order('expense_date', { ascending: false });

    if (error) throw new AppError(500, 'EXPORT_FAILED', error.message);
    const csv = toCsv(
      [
        { key: 'expense_date', label: 'Date' },
        { key: 'description', label: 'Description' },
        { key: 'vendor_name', label: 'Vendor' },
        { key: 'category_name', label: 'Category' },
        { key: 'currency', label: 'Currency' },
        { key: 'amount', label: 'Amount' },
        { key: 'tax_amount', label: 'Tax' },
        { key: 'total_amount', label: 'Total' },
        { key: 'status', label: 'Status' },
        { key: 'notes', label: 'Notes' },
      ],
      data || []
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="thakura-expenses.csv"');
    res.send(csv);
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status = 'all', category = 'all' } = req.query;
    let query = req.supabase
      .from('expenses')
      .select('*', { count: 'exact' })
      .eq('organization_id', req.org.id)
      .order('expense_date', { ascending: false });

    if (status !== 'all') query = query.eq('status', status);
    if (category !== 'all') query = query.eq('category_name', category);
    if (search && String(search).trim()) {
      const term = String(search).trim().replace(/[%_]/g, '');
      query = query.or(`description.ilike.%${term}%,vendor_name.ilike.%${term}%`);
    }

    const { data, count, error } = await query;
    if (error) throw new AppError(500, 'EXPENSES_LIST_FAILED', error.message);
    res.json({ items: data || [], total: count || 0 });
  })
);

router.post(
  '/',
  requireRole(ROLE_GROUPS.EXPENSE_SUBMIT),
  validate(expenseSchema),
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('expenses')
      .insert({
        ...req.body,
        employee_id: req.body.employee_id || req.user.id,
        organization_id: req.org.id,
        status: 'draft',
        created_by: req.user.id,
      })
      .select('*')
      .single();

    if (error) throw new AppError(400, 'EXPENSE_CREATE_FAILED', error.message);

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'expense.created',
      entityType: 'expense',
      entityId: data.id,
      metadata: { description: data.description, total_amount: data.total_amount },
      ipAddress: req.ip,
    });

    res.status(201).json({ item: data });
  })
);

router.put(
  '/:id',
  requireRole(ROLE_GROUPS.EXPENSE_SUBMIT),
  validate(expenseSchema),
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('expenses')
      .update(req.body)
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .select('*')
      .single();

    if (error) throw new AppError(400, 'EXPENSE_UPDATE_FAILED', error.message);
    res.json({ item: data });
  })
);

router.post(
  '/:id/submit',
  requireRole(ROLE_GROUPS.EXPENSE_SUBMIT),
  asyncHandler(async (req, res) => {
    const { data: expense, error } = await req.supabase
      .from('expenses')
      .select('*')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .single();

    if (error || !expense) throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense not found.');
    if (!['draft', 'rejected'].includes(expense.status)) {
      throw new AppError(400, 'INVALID_TRANSITION', 'Only draft or rejected expenses can be submitted.');
    }

    await req.supabase
      .from('expenses')
      .update({ status: 'pending_approval', rejection_reason: null })
      .eq('id', expense.id)
      .eq('organization_id', req.org.id);

    const { data: approval } = await req.supabase
      .from('approvals')
      .insert({
        organization_id: req.org.id,
        entity_type: 'expense',
        entity_id: expense.id,
        requested_by: req.user.id,
        amount: expense.total_amount,
        currency: expense.currency,
        summary: expense.description,
      })
      .select('*')
      .single();

    await req.supabase.from('approval_history').insert({
      organization_id: req.org.id,
      approval_id: approval?.id || null,
      entity_type: 'expense',
      entity_id: expense.id,
      action: 'submitted',
      actor_id: req.user.id,
    });

    await notifyApprovers(req.supabaseAdmin, req.org.id, {
      type: 'expense_submitted',
      title: 'Expense submitted for approval',
      message: `${expense.description} (${expense.currency} ${expense.total_amount})`,
      entityType: 'expense',
      entityId: expense.id,
    });

    res.json({ message: 'Expense submitted for approval.', approval });
  })
);

router.post(
  '/:id/receipt',
  requireRole(ROLE_GROUPS.EXPENSE_SUBMIT),
  uploadDocument.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError(400, 'FILE_REQUIRED', 'Please attach a receipt PDF or image.');
    const uploaded = await uploadPrivateDocument(req.supabase, {
      organizationId: req.org.id,
      folder: 'receipts',
      file: req.file,
    });

    const { data, error } = await req.supabase
      .from('expenses')
      .update({
        receipt_path: uploaded.path,
        receipt_name: uploaded.name,
        receipt_mime: uploaded.mime,
      })
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .select('id, receipt_path, receipt_name, receipt_mime')
      .single();

    if (error) throw new AppError(400, 'RECEIPT_SAVE_FAILED', error.message);
    res.json({ receipt: data });
  })
);

router.get(
  '/:id/receipt-url',
  asyncHandler(async (req, res) => {
    const { data: expense } = await req.supabase
      .from('expenses')
      .select('receipt_path, receipt_name')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .maybeSingle();

    if (!expense) throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense not found.');
    const signedUrl = await createSignedDocumentUrl(req.supabase, expense.receipt_path, 300);
    res.json({ url: signedUrl, name: expense.receipt_name });
  })
);

router.delete(
  '/:id',
  requireRole(ROLE_GROUPS.EXPENSE_SUBMIT),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('expenses')
      .delete()
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id);

    if (error) throw new AppError(400, 'EXPENSE_DELETE_FAILED', error.message);
    res.json({ message: 'Expense deleted.' });
  })
);

export default router;
