import { Router } from 'express';
import { requireAuth, requireOrgContext } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { round2 } from '../utils/calculations.js';
import { toCsv } from '../utils/csv.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

const VALID_TYPES = [
  'profit_and_loss',
  'revenue',
  'expenses',
  'accounts_payable',
  'accounts_receivable',
  'vendors',
  'customers',
  'invoices',
  'payments',
  'cash_flow',
];

async function generateReport(supabase, organizationId, type, from, to) {
  if (!VALID_TYPES.includes(type)) {
    throw new AppError(400, 'INVALID_REPORT_TYPE', `Unsupported report type: ${type}`);
  }

  const applyRange = (query, col) => {
    let q = query;
    if (from) q = q.gte(col, from);
    if (to) q = q.lte(col, to);
    return q;
  };

  if (type === 'profit_and_loss' || type === 'cash_flow') {
    const [invRes, billRes, expRes, payRes] = await Promise.all([
      applyRange(
        supabase.from('invoices').select('invoice_number, issue_date, total_amount, amount_paid, status').eq('organization_id', organizationId),
        'issue_date'
      ),
      applyRange(
        supabase.from('bills').select('bill_number, issue_date, total_amount, amount_paid, status').eq('organization_id', organizationId),
        'issue_date'
      ),
      applyRange(
        supabase.from('expenses').select('description, expense_date, category_name, total_amount, status').eq('organization_id', organizationId),
        'expense_date'
      ),
      applyRange(
        supabase.from('payments').select('direction, amount, payment_date, method, status').eq('organization_id', organizationId).neq('status', 'voided'),
        'payment_date'
      ),
    ]);

    const invoicedRevenue = round2(
      (invRes.data || []).filter((i) => !['draft', 'cancelled'].includes(i.status)).reduce((s, i) => s + Number(i.total_amount || 0), 0)
    );
    const billedExpenses = round2(
      (billRes.data || []).filter((b) => !['draft', 'cancelled', 'rejected'].includes(b.status)).reduce((s, b) => s + Number(b.total_amount || 0), 0)
    );
    const directExpenses = round2(
      (expRes.data || []).filter((e) => e.status !== 'rejected').reduce((s, e) => s + Number(e.total_amount || 0), 0)
    );
    const cashIn = round2((payRes.data || []).filter((p) => p.direction === 'incoming').reduce((s, p) => s + Number(p.amount || 0), 0));
    const cashOut = round2((payRes.data || []).filter((p) => p.direction === 'outgoing').reduce((s, p) => s + Number(p.amount || 0), 0));

    const totalExp = round2(billedExpenses + directExpenses);
    return {
      type,
      basisNote:
        type === 'cash_flow'
          ? 'Cash-basis summary computed strictly from recorded incoming and outgoing payments.'
          : 'Accrual-basis figures reflect issued invoices and recorded bills/expenses; cash-basis figures reflect recorded payments.',
      summary:
        type === 'cash_flow'
          ? { cashIn, cashOut, netCashFlow: round2(cashIn - cashOut) }
          : { invoicedRevenue, billedExpenses, directExpenses, totalExpenses: totalExp, netOperatingResult: round2(invoicedRevenue - totalExp), cashIn, cashOut },
      rows:
        type === 'cash_flow'
          ? (payRes.data || []).map((p) => ({ date: p.payment_date, direction: p.direction, method: p.method, status: p.status, amount: p.amount }))
          : [
              { category: 'Revenue (Accrual - Issued Invoices)', amount: invoicedRevenue },
              { category: 'Expenses (Bills)', amount: billedExpenses },
              { category: 'Expenses (Direct Expenses)', amount: directExpenses },
              { category: 'Net Operating Result (Accrual)', amount: round2(invoicedRevenue - totalExp) },
              { category: 'Cash Received (Cash-Basis Payments)', amount: cashIn },
              { category: 'Cash Paid (Cash-Basis Payments)', amount: cashOut },
            ],
      columns:
        type === 'cash_flow'
          ? [
              { key: 'date', label: 'Date' },
              { key: 'direction', label: 'Direction' },
              { key: 'method', label: 'Method' },
              { key: 'status', label: 'Status' },
              { key: 'amount', label: 'Amount' },
            ]
          : [
              { key: 'category', label: 'Line Item' },
              { key: 'amount', label: 'Amount' },
            ],
    };
  }

  if (type === 'revenue' || type === 'invoices' || type === 'accounts_receivable') {
    let q = applyRange(
      supabase.from('invoices').select('invoice_number, issue_date, due_date, total_amount, amount_paid, balance_due, status, currency, customers(name)').eq('organization_id', organizationId),
      'issue_date'
    ).order('issue_date', { ascending: false });
    if (type === 'accounts_receivable') q = q.not('status', 'in', '(draft,cancelled,paid)');
    const { data } = await q;
    const rows = (data || []).map((i) => ({
      invoice_number: i.invoice_number,
      customer: i.customers?.name || '',
      issue_date: i.issue_date,
      due_date: i.due_date,
      total_amount: i.total_amount,
      amount_paid: i.amount_paid,
      balance_due: i.balance_due,
      status: i.status,
      currency: i.currency,
    }));
    return {
      type,
      basisNote: 'Computed from organization invoice records. Not a certified accounting statement.',
      summary: {
        count: rows.length,
        totalAmount: round2(rows.reduce((s, r) => s + Number(r.total_amount || 0), 0)),
        outstandingBalance: round2(rows.reduce((s, r) => s + Number(r.balance_due || 0), 0)),
      },
      columns: [
        { key: 'invoice_number', label: 'Invoice #' },
        { key: 'customer', label: 'Customer' },
        { key: 'issue_date', label: 'Issue Date' },
        { key: 'due_date', label: 'Due Date' },
        { key: 'total_amount', label: 'Total' },
        { key: 'balance_due', label: 'Balance Due' },
        { key: 'status', label: 'Status' },
      ],
      rows,
    };
  }

  if (type === 'accounts_payable') {
    const { data } = await applyRange(
      supabase.from('bills').select('bill_number, issue_date, due_date, total_amount, amount_paid, balance_due, status, currency, vendors(name)').eq('organization_id', organizationId).not('status', 'in', '(draft,cancelled,rejected,paid)'),
      'issue_date'
    ).order('due_date', { ascending: true });
    const rows = (data || []).map((b) => ({
      bill_number: b.bill_number,
      vendor: b.vendors?.name || '',
      issue_date: b.issue_date,
      due_date: b.due_date,
      total_amount: b.total_amount,
      balance_due: b.balance_due,
      status: b.status,
      currency: b.currency,
    }));
    return {
      type,
      basisNote: 'Outstanding Accounts Payable calculated from active unpaid bills.',
      summary: {
        count: rows.length,
        totalPayable: round2(rows.reduce((s, r) => s + Number(r.balance_due || 0), 0)),
      },
      columns: [
        { key: 'bill_number', label: 'Bill #' },
        { key: 'vendor', label: 'Vendor' },
        { key: 'issue_date', label: 'Issue Date' },
        { key: 'due_date', label: 'Due Date' },
        { key: 'total_amount', label: 'Total' },
        { key: 'balance_due', label: 'Balance Due' },
        { key: 'status', label: 'Status' },
      ],
      rows,
    };
  }

  if (type === 'expenses') {
    const { data } = await applyRange(
      supabase.from('expenses').select('expense_date, description, vendor_name, category_name, total_amount, status, currency').eq('organization_id', organizationId),
      'expense_date'
    ).order('expense_date', { ascending: false });
    const rows = data || [];
    return {
      type,
      basisNote: 'Expense summary computed from recorded organization expenses.',
      summary: {
        count: rows.length,
        totalAmount: round2(rows.filter((r) => r.status !== 'rejected').reduce((s, r) => s + Number(r.total_amount || 0), 0)),
      },
      columns: [
        { key: 'expense_date', label: 'Date' },
        { key: 'description', label: 'Description' },
        { key: 'vendor_name', label: 'Vendor' },
        { key: 'category_name', label: 'Category' },
        { key: 'total_amount', label: 'Total' },
        { key: 'status', label: 'Status' },
      ],
      rows,
    };
  }

  if (type === 'payments') {
    const { data } = await applyRange(
      supabase.from('payments').select('payment_date, direction, amount, currency, method, reference, status').eq('organization_id', organizationId),
      'payment_date'
    ).order('payment_date', { ascending: false });
    const rows = data || [];
    return {
      type,
      basisNote: 'Cash-basis report of recorded payment entries.',
      summary: {
        count: rows.length,
        incoming: round2(rows.filter((p) => p.direction === 'incoming' && p.status !== 'voided').reduce((s, p) => s + Number(p.amount || 0), 0)),
        outgoing: round2(rows.filter((p) => p.direction === 'outgoing' && p.status !== 'voided').reduce((s, p) => s + Number(p.amount || 0), 0)),
      },
      columns: [
        { key: 'payment_date', label: 'Date' },
        { key: 'direction', label: 'Direction' },
        { key: 'method', label: 'Method' },
        { key: 'reference', label: 'Reference' },
        { key: 'amount', label: 'Amount' },
        { key: 'status', label: 'Status' },
      ],
      rows,
    };
  }

  // vendors / customers reports
  const isVendors = type === 'vendors';
  const { data: parties } = await supabase
    .from(isVendors ? 'vendors' : 'customers')
    .select('id, name, email, status, currency')
    .eq('organization_id', organizationId)
    .order('name', { ascending: true });
  const { data: docs } = await supabase
    .from(isVendors ? 'bills' : 'invoices')
    .select(`${isVendors ? 'vendor_id' : 'customer_id'}, total_amount, balance_due, status`)
    .eq('organization_id', organizationId);

  const fk = isVendors ? 'vendor_id' : 'customer_id';
  const agg = new Map();
  for (const d of docs || []) {
    if (['cancelled', 'rejected'].includes(d.status)) continue;
    const prev = agg.get(d[fk]) || { total: 0, balance: 0, count: 0 };
    prev.total = round2(prev.total + Number(d.total_amount || 0));
    if (!['paid', 'draft'].includes(d.status)) prev.balance = round2(prev.balance + Number(d.balance_due || 0));
    prev.count += 1;
    agg.set(d[fk], prev);
  }

  const rows = (parties || []).map((p) => {
    const a = agg.get(p.id) || { total: 0, balance: 0, count: 0 };
    return { name: p.name, email: p.email || '', status: p.status, documents: a.count, total: a.total, balance: a.balance };
  });

  return {
    type,
    basisNote: `Aggregated ${isVendors ? 'vendor bill' : 'customer invoice'} activity.`,
    summary: {
      count: rows.length,
      totalVolume: round2(rows.reduce((s, r) => s + r.total, 0)),
      totalOutstanding: round2(rows.reduce((s, r) => s + r.balance, 0)),
    },
    columns: [
      { key: 'name', label: isVendors ? 'Vendor' : 'Customer' },
      { key: 'email', label: 'Email' },
      { key: 'documents', label: 'Documents' },
      { key: 'total', label: 'Total Volume' },
      { key: 'balance', label: 'Outstanding' },
      { key: 'status', label: 'Status' },
    ],
    rows,
  };
}

router.get(
  '/:type/export',
  asyncHandler(async (req, res) => {
    const report = await generateReport(req.supabase, req.org.id, req.params.type, req.query.from, req.query.to);
    const csv = toCsv(report.columns, report.rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="thakura-${req.params.type}.csv"`);
    res.send(csv);
  })
);

router.get(
  '/:type',
  asyncHandler(async (req, res) => {
    const report = await generateReport(req.supabase, req.org.id, req.params.type, req.query.from, req.query.to);
    res.json(report);
  })
);

export default router;
