import { Router } from 'express';
import { requireAuth, requireOrgContext, requireRole, ROLE_GROUPS } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paymentSchema } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { computePaymentStatus, round2 } from '../utils/calculations.js';
import { logActivity } from '../utils/audit.js';
import { createNotification } from '../services/notificationService.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { direction = 'all', status = 'all' } = req.query;
    let query = req.supabase
      .from('payments')
      .select('*, invoices(invoice_number), bills(bill_number)')
      .eq('organization_id', req.org.id)
      .order('payment_date', { ascending: false });

    if (direction !== 'all') query = query.eq('direction', direction);
    if (status !== 'all') query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw new AppError(500, 'PAYMENTS_LIST_FAILED', error.message);
    res.json({ items: data || [] });
  })
);

router.post(
  '/',
  requireRole(ROLE_GROUPS.FINANCE_WRITE),
  validate(paymentSchema),
  asyncHandler(async (req, res) => {
    const { direction, invoice_id, bill_id, amount, idempotency_key, ...rest } = req.body;

    if (direction === 'incoming' && bill_id) {
      throw new AppError(400, 'INVALID_TARGET', 'Incoming payments cannot be linked to a bill.');
    }
    if (direction === 'outgoing' && invoice_id) {
      throw new AppError(400, 'INVALID_TARGET', 'Outgoing payments cannot be linked to an invoice.');
    }

    if (idempotency_key) {
      const { data: existing } = await req.supabase
        .from('payments')
        .select('*')
        .eq('organization_id', req.org.id)
        .eq('idempotency_key', idempotency_key)
        .maybeSingle();
      if (existing) {
        return res.status(200).json({ item: existing, duplicatePrevented: true });
      }
    }

    let linkedDoc = null;
    if (invoice_id) {
      const { data: inv } = await req.supabase
        .from('invoices')
        .select('id, invoice_number, total_amount, amount_paid, status, due_date, created_by')
        .eq('id', invoice_id)
        .eq('organization_id', req.org.id)
        .single();
      if (!inv) throw new AppError(404, 'INVOICE_NOT_FOUND', 'Linked invoice not found.');
      if (inv.status === 'cancelled') throw new AppError(400, 'INVOICE_CANCELLED', 'Cannot record payment on a cancelled invoice.');
      linkedDoc = { type: 'invoice', row: inv };
    } else if (bill_id) {
      const { data: bill } = await req.supabase
        .from('bills')
        .select('id, bill_number, total_amount, amount_paid, status, due_date')
        .eq('id', bill_id)
        .eq('organization_id', req.org.id)
        .single();
      if (!bill) throw new AppError(404, 'BILL_NOT_FOUND', 'Linked bill not found.');
      if (['cancelled', 'rejected'].includes(bill.status)) {
        throw new AppError(400, 'BILL_CLOSED', 'Cannot record payment on a cancelled or rejected bill.');
      }
      linkedDoc = { type: 'bill', row: bill };
    }

    const paymentAmount = round2(amount);
    const { data: payment, error } = await req.supabase
      .from('payments')
      .insert({
        ...rest,
        direction,
        invoice_id: invoice_id || null,
        bill_id: bill_id || null,
        amount: paymentAmount,
        status: 'recorded',
        provider: 'manual',
        idempotency_key: idempotency_key || null,
        organization_id: req.org.id,
        created_by: req.user.id,
      })
      .select('*')
      .single();

    if (error) throw new AppError(400, 'PAYMENT_CREATE_FAILED', error.message);

    // Update linked invoice or bill paid amount and status
    if (linkedDoc?.type === 'invoice') {
      const newPaid = round2(Number(linkedDoc.row.amount_paid || 0) + paymentAmount);
      const nextStatus = computePaymentStatus(linkedDoc.row.total_amount, newPaid, linkedDoc.row.status, linkedDoc.row.due_date);
      await req.supabase
        .from('invoices')
        .update({ amount_paid: newPaid, status: nextStatus })
        .eq('id', linkedDoc.row.id)
        .eq('organization_id', req.org.id);

      await createNotification(req.supabaseAdmin || req.supabase, {
        organizationId: req.org.id,
        userId: linkedDoc.row.created_by || req.user.id,
        type: 'invoice_payment_received',
        title: `Payment recorded for ${linkedDoc.row.invoice_number}`,
        message: `Recorded ${payment.currency} ${paymentAmount} (${payment.method}).`,
        entityType: 'invoice',
        entityId: linkedDoc.row.id,
      });
    } else if (linkedDoc?.type === 'bill') {
      const newPaid = round2(Number(linkedDoc.row.amount_paid || 0) + paymentAmount);
      const nextStatus = computePaymentStatus(linkedDoc.row.total_amount, newPaid, linkedDoc.row.status, linkedDoc.row.due_date);
      await req.supabase
        .from('bills')
        .update({ amount_paid: newPaid, status: nextStatus })
        .eq('id', linkedDoc.row.id)
        .eq('organization_id', req.org.id);
    }

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'payment.recorded',
      entityType: 'payment',
      entityId: payment.id,
      metadata: { direction, amount: paymentAmount, invoice_id, bill_id, method: payment.method },
      ipAddress: req.ip,
    });

    res.status(201).json({ item: payment });
  })
);

router.patch(
  '/:id/reconcile',
  requireRole(ROLE_GROUPS.APPROVERS),
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('payments')
      .update({ status: 'reconciled' })
      .eq('id', req.params.id)
      .eq('organization_id', req.org.id)
      .select('*')
      .single();

    if (error) throw new AppError(400, 'RECONCILE_FAILED', error.message);

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'payment.reconciled',
      entityType: 'payment',
      entityId: data.id,
      ipAddress: req.ip,
    });

    res.json({ item: data });
  })
);

export default router;
