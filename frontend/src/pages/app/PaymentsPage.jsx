import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, Plus, CheckCircle2, Info } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { PAYMENT_METHODS, CURRENCIES } from '../../lib/constants.js';
import { formatCurrency, formatDate, formatStatusLabel, todayISO } from '../../lib/formatters.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  SkeletonRows,
} from '../../components/ui/index.jsx';

export default function PaymentsPage() {
  const { api, activeOrg, can } = useAuth();
  const toast = useToast();
  const currency = activeOrg?.default_currency || 'USD';

  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [bills, setBills] = useState([]);
  const [directionFilter, setDirectionFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    direction: 'incoming',
    invoice_id: '',
    bill_id: '',
    payment_date: todayISO(),
    amount: '',
    currency,
    method: 'bank_transfer',
    reference: '',
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [payRes, invRes, billRes] = await Promise.all([
        api(`/payments?direction=${directionFilter}`),
        api('/invoices?status=all'),
        api('/bills?status=all'),
      ]);
      setPayments(payRes.items || []);
      setInvoices((invRes.items || []).filter((i) => !['paid', 'cancelled'].includes(i.status)));
      setBills((billRes.items || []).filter((b) => !['paid', 'cancelled', 'rejected'].includes(b.status)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, directionFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        direction: form.direction,
        invoice_id: form.direction === 'incoming' && form.invoice_id ? form.invoice_id : null,
        bill_id: form.direction === 'outgoing' && form.bill_id ? form.bill_id : null,
        payment_date: form.payment_date,
        amount: Number(form.amount),
        currency: form.currency,
        method: form.method,
        reference: form.reference || null,
        notes: form.notes || null,
        idempotency_key: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      };
      await api('/payments', { method: 'POST', body });
      toast.success('Payment recorded and linked balance updated.');
      setModalOpen(false);
      setForm({ direction: 'incoming', invoice_id: '', bill_id: '', payment_date: todayISO(), amount: '', currency, method: 'bank_transfer', reference: '', notes: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReconcile = async (id) => {
    try {
      await api(`/payments/${id}/reconcile`, { method: 'PATCH' });
      toast.success('Payment marked reconciled.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Reconciliation"
        subtitle="Record incoming and outgoing payments against invoices and bills."
        actions={
          can.writeFinance && (
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              <Plus className="w-4 h-4" /> Record Payment
            </Button>
          )
        }
      />

      <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 flex items-start gap-2.5 text-xs text-sky-900">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-600" />
        <span>
          Manual payment recording tracks verified external transactions in your ledger. Direct bank transfers and card processing are intentionally disabled until an authorized payment provider (such as Stripe) is configured.
        </span>
      </div>

      <div className="flex gap-2">
        {[['all', 'All Payments'], ['incoming', 'Incoming (AR)'], ['outgoing', 'Outgoing (AP)']].map(([key, label]) => (
          <Button key={key} variant={directionFilter === key ? 'navy' : 'secondary'} size="sm" onClick={() => setDirectionFilter(key)}>
            {label}
          </Button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="card overflow-hidden">
          {loading ? (
            <SkeletonRows rows={5} cols={6} />
          ) : payments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No payments recorded"
              description="Record incoming invoice payments or outgoing bill payments to update balances and cash flow."
              action={can.writeFinance && <Button onClick={() => setModalOpen(true)}><Plus className="w-4 h-4" /> Record Payment</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Date</th>
                    <th className="text-left px-4 py-3 font-semibold">Direction</th>
                    <th className="text-left px-4 py-3 font-semibold">Linked Record</th>
                    <th className="text-left px-4 py-3 font-semibold">Method &amp; Ref</th>
                    <th className="text-right px-4 py-3 font-semibold">Amount</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-right px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 text-ink-muted">{formatDate(p.payment_date)}</td>
                      <td className="px-4 py-3.5 capitalize font-medium">{p.direction}</td>
                      <td className="px-4 py-3.5 text-navy font-semibold">{p.invoices?.invoice_number || p.bills?.bill_number || 'Unlinked'}</td>
                      <td className="px-4 py-3.5 text-ink-muted">
                        {formatStatusLabel(p.method)} {p.reference ? `· ${p.reference}` : ''}
                      </td>
                      <td className={`px-4 py-3.5 text-right tabular-nums font-bold ${p.direction === 'incoming' ? 'text-brand' : 'text-red-600'}`}>
                        {p.direction === 'incoming' ? '+' : '-'}{formatCurrency(p.amount, p.currency)}
                      </td>
                      <td className="px-4 py-3.5"><Badge status={p.status} /></td>
                      <td className="px-5 py-3.5 text-right">
                        {p.status === 'recorded' && can.approve && (
                          <Button variant="soft" size="sm" onClick={() => handleReconcile(p.id)}>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Reconcile
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Payment">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label-base">Direction</label>
              <select className="input-base" value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value, invoice_id: '', bill_id: '' })}>
                <option value="incoming">Incoming (Customer Payment)</option>
                <option value="outgoing">Outgoing (Vendor Payment)</option>
              </select>
            </div>
            <div>
              <label className="label-base">{form.direction === 'incoming' ? 'Invoice (Optional)' : 'Bill (Optional)'}</label>
              {form.direction === 'incoming' ? (
                <select className="input-base" value={form.invoice_id} onChange={(e) => {
                  const inv = invoices.find((i) => i.id === e.target.value);
                  setForm({ ...form, invoice_id: e.target.value, amount: inv ? String(inv.balance_due) : form.amount, currency: inv?.currency || form.currency });
                }}>
                  <option value="">Unlinked / Select invoice...</option>
                  {invoices.map((i) => <option key={i.id} value={i.id}>{i.invoice_number} (Due: {formatCurrency(i.balance_due, i.currency)})</option>)}
                </select>
              ) : (
                <select className="input-base" value={form.bill_id} onChange={(e) => {
                  const b = bills.find((x) => x.id === e.target.value);
                  setForm({ ...form, bill_id: e.target.value, amount: b ? String(b.balance_due) : form.amount, currency: b?.currency || form.currency });
                }}>
                  <option value="">Unlinked / Select bill...</option>
                  {bills.map((b) => <option key={b.id} value={b.id}>{b.bill_number} (Due: {formatCurrency(b.balance_due, b.currency)})</option>)}
                </select>
              )}
            </div>
            <div>
              <label className="label-base">Payment Date</label>
              <input type="date" required className="input-base" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Amount *</label>
              <input type="number" step="0.01" min="0.01" required className="input-base" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Currency</label>
              <select className="input-base" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Payment Method</label>
              <select className="input-base" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label-base">Reference Number</label>
              <input className="input-base" placeholder="Wire / ACH / Check reference..." value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label-base">Notes</label>
              <textarea className="input-base" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Record Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
