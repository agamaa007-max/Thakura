import { Router } from 'express';
import { requireAuth, requireOrgContext, requireRole, ROLE_GROUPS } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { invoiceSchema } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { calculateDocumentTotals } from '../utils/calculations.js';
import { logActivity } from '../utils/audit.js';
import { toCsv } from '../utils/csv.js';
import { sendEmail } from '../services/emailService.js';
import { createNotification } from '../services/notificationService.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('invoices')
      .select('invoice_number, issue_date, due_date, currency, subtotal, tax_amount, discount_amount, total_amount, amount_paid, balance_due, status, customers(name)')
      .eq('organization_id', req.org.id)
      .order('issue_date', { ascending: false });

    if (error) throw new AppError(500, 'EXPORT_FAILED', error.message);

    const csv = toCsv(
      [
        { key: 'invoice_number', label: 'Invoice Number' },
        { label: 'Customer', value: (r) => r.customers?.name || '' },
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
    res.setHeader('Content-Disposition', 'attachment; filename="thakura-invoices.csv"');
    res.send(csv);
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status = 'all', sort = 'issue_date', order = 'desc', page = 1, pageSize = 25 } = req.query;
    const allowedSort = ['invoice_number', 'issue_date', 'due_date', 'total_amount', 'balance_due', 'status', 'created_at'];
    const sortCol = allowedSort.includes(sort) ? sort : 'issue_date';
    const limit = Math.min(100, Math.max(1, Number(pageSize)));
    const from = (Math.max(1, Number(page)) - 1) * limit;

    let query = req.supabase
      .from('invoices')
      .select('*, customers(id, name, email)', { count: 'exact' })
      .eq('organization_id', req.org.id)
      .order(sortCol, { ascending: order === 'asc' })
      .range(from, from + limit - 1);

    if (status !== 'all') query = query.eq('status', status);
    if (search && String(search).trim()) {
      const term = String(search).trim().replace(/[%_]/g, '');
      query = query.or(`invoice_number.ilike.%${term}%,reference.ilike.%${term}%`);
    }

    const { data, count, error } = await query;
    if (error) throw new AppError(500, 'INVOICES_LIST_FAILED', error.message);
    res.json({ items: data || [], total: count || 0, page: Number(page), pageSize: limit });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { data: invoice, error } = await req.supabase
      .from('invoices')
      .select('*, customers(*), invoice_items(*)')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .single();

    if (error || !invoice) throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');

    const [paymentsRes, orgRes] = await Promise.all([
      req.supabase
        .from('payments')
        .select('*')
        .eq('organization_id', req.org.id)
        .eq('invoice_id', invoice.id)
        .order('payment_date', { ascending: false }),
      req.supabase.from('organizations').select('*').eq('id', req.org.id).single(),
    ]);

    res.json({ invoice, payments: paymentsRes.data || [], organization: orgRes.data || null });
  })
);

router.post(
  '/',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  validate(invoiceSchema),
  asyncHandler(async (req, res) => {
    const { items, discount_amount, tax_amount, invoice_number, status = 'draft', ...rest } = req.body;
    const totals = calculateDocumentTotals(items, discount_amount, tax_amount);

    let generatedNumber = invoice_number;
    if (!generatedNumber) {
      const { data: nextNum, error: rpcErr } = await req.supabase.rpc('next_invoice_number', {
        p_org_id: req.org.id,
      });
      if (rpcErr || !nextNum) {
        generatedNumber = `INV-${Date.now()}`;
      } else {
        generatedNumber = nextNum;
      }
    }

    const { data: invoice, error } = await req.supabase
      .from('invoices')
      .insert({
        ...rest,
        invoice_number: generatedNumber,
        organization_id: req.org.id,
        subtotal: totals.subtotal,
        tax_amount: totals.tax_amount,
        discount_amount: totals.discount_amount,
        total_amount: totals.total_amount,
        status,
        sent_at: status === 'sent' ? new Date().toISOString() : null,
        created_by: req.user.id,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError(409, 'DUPLICATE_INVOICE_NUMBER', 'An invoice with this number already exists.');
      }
      throw new AppError(400, 'INVOICE_CREATE_FAILED', error.message);
    }

    const { error: itemErr } = await req.supabase.from('invoice_items').insert(
      totals.items.map((item) => ({ ...item, invoice_id: invoice.id, organization_id: req.org.id }))
    );
    if (itemErr) throw new AppError(400, 'INVOICE_ITEMS_FAILED', itemErr.message);

    await createNotification(req.supabaseAdmin || req.supabase, {
      organizationId: req.org.id,
      userId: req.user.id,
      type: 'new_invoice',
      title: `Invoice created: ${invoice.invoice_number}`,
      message: `Invoice total ${invoice.currency} ${invoice.total_amount}`,
      entityType: 'invoice',
      entityId: invoice.id,
    });

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'invoice.created',
      entityType: 'invoice',
      entityId: invoice.id,
      metadata: { invoice_number: invoice.invoice_number, total_amount: invoice.total_amount },
      ipAddress: req.ip,
    });

    res.status(201).json({ invoice });
  })
);

router.put(
  '/:id',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  validate(invoiceSchema),
  asyncHandler(async (req, res) => {
    const { data: existing } = await req.supabase
      .from('invoices')
      .select('id, status')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .maybeSingle();

    if (!existing) throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
    if (['paid', 'partially_paid'].includes(existing.status)) {
      throw new AppError(400, 'INVOICE_LOCKED', 'Cannot edit an invoice with recorded payments.');
    }

    const { items, discount_amount, tax_amount, status, ...rest } = req.body;
    const totals = calculateDocumentTotals(items, discount_amount, tax_amount);

    const { data: invoice, error } = await req.supabase
      .from('invoices')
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

    if (error) throw new AppError(400, 'INVOICE_UPDATE_FAILED', error.message);

    await req.supabase.from('invoice_items').delete().eq('invoice_id', invoice.id).eq('organization_id', req.org.id);
    await req.supabase.from('invoice_items').insert(
      totals.items.map((item) => ({ ...item, invoice_id: invoice.id, organization_id: req.org.id }))
    );

    res.json({ invoice });
  })
);

router.post(
  '/:id/send',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  asyncHandler(async (req, res) => {
    const { data: invoice } = await req.supabase
      .from('invoices')
      .select('*, customers(name, email)')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .single();

    if (!invoice) throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
    const recipient = req.body?.email || invoice.customers?.email;
    if (!recipient) {
      throw new AppError(400, 'MISSING_RECIPIENT', 'Customer email address is required to send this invoice.');
    }

    const emailResult = await sendEmail({
      to: recipient,
      subject: `Invoice ${invoice.invoice_number} — ${invoice.currency} ${invoice.total_amount}`,
      text: `Invoice ${invoice.invoice_number} is ready. Total due: ${invoice.currency} ${invoice.balance_due}. Due date: ${invoice.due_date}.`,
      html: `<p>Hello ${invoice.customers?.name || ''},</p><p>Please find your invoice <strong>${invoice.invoice_number}</strong>.</p><p>Balance due: <strong>${invoice.currency} ${invoice.balance_due}</strong><br/>Due date: <strong>${invoice.due_date}</strong></p><p>${invoice.payment_instructions || ''}</p>`,
    });

    if (emailResult.sent) {
      await req.supabase
        .from('invoices')
        .update({ status: invoice.status === 'draft' ? 'sent' : invoice.status, sent_at: new Date().toISOString() })
        .eq('id', invoice.id)
        .eq('organization_id', req.org.id);
    }

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: emailResult.sent ? 'invoice.sent' : 'invoice.send_attempted_unconfigured',
      entityType: 'invoice',
      entityId: invoice.id,
      metadata: { recipient, sent: emailResult.sent },
      ipAddress: req.ip,
    });

    res.json({
      emailDelivery: emailResult,
      message: emailResult.sent
        ? `Invoice ${invoice.invoice_number} sent to ${recipient}.`
        : 'SMTP email provider is not configured. Invoice was NOT emailed; configure SMTP_* variables in backend/.env to enable delivery.',
    });
  })
);

router.post(
  '/:id/remind',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  asyncHandler(async (req, res) => {
    const { data: invoice } = await req.supabase
      .from('invoices')
      .select('*, customers(name, email)')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .single();

    if (!invoice) throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
    const recipient = invoice.customers?.email;
    if (!recipient) throw new AppError(400, 'MISSING_RECIPIENT', 'Customer email address is missing.');

    const emailResult = await sendEmail({
      to: recipient,
      subject: `Payment Reminder: Invoice ${invoice.invoice_number}`,
      text: `Friendly reminder that Invoice ${invoice.invoice_number} has a balance of ${invoice.currency} ${invoice.balance_due} due on ${invoice.due_date}.`,
      html: `<p>Hello ${invoice.customers?.name || ''},</p><p>This is a friendly reminder regarding invoice <strong>${invoice.invoice_number}</strong>.</p><p>Remaining balance: <strong>${invoice.currency} ${invoice.balance_due}</strong><br/>Due date: <strong>${invoice.due_date}</strong></p>`,
    });

    if (emailResult.sent) {
      await req.supabase
        .from('invoices')
        .update({ last_reminder_at: new Date().toISOString() })
        .eq('id', invoice.id)
        .eq('organization_id', req.org.id);
    }

    res.json({
      emailDelivery: emailResult,
      message: emailResult.sent
        ? `Payment reminder sent to ${recipient}.`
        : 'SMTP email provider is not configured. Reminder was NOT emailed.',
    });
  })
);

router.delete(
  '/:id',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  asyncHandler(async (req, res) => {
    const { data: invoice } = await req.supabase
      .from('invoices')
      .select('id, invoice_number, status')
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .maybeSingle();

    if (!invoice) throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
    if (invoice.status !== 'draft') {
      throw new AppError(400, 'ONLY_DRAFT_DELETABLE', 'Only draft invoices can be deleted. Cancel sent invoices instead.');
    }

    const { error } = await req.supabase
      .from('invoices')
      .delete()
      .eq('id', invoice.id)
      .eq('organization_id', req.org.id);

    if (error) throw new AppError(400, 'INVOICE_DELETE_FAILED', error.message);

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'invoice.deleted',
      entityType: 'invoice',
      entityId: invoice.id,
      metadata: { invoice_number: invoice.invoice_number },
      ipAddress: req.ip,
    });

    res.json({ message: 'Draft invoice deleted.' });
  })
);

export default router;
