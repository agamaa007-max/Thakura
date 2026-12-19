import { round2, isOverdueDate } from '../utils/calculations.js';

function getMonthKey(dateStr) {
  if (!dateStr) return '';
  return String(dateStr).slice(0, 7);
}

function buildMonthBuckets(months = 6) {
  const buckets = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    buckets.push({ key, label, revenue: 0, expenses: 0, cashIn: 0, cashOut: 0, payments: 0 });
  }
  return buckets;
}

export async function buildFinancialSnapshot(supabase, organizationId, months = 6) {
  const [invoicesRes, billsRes, expensesRes, paymentsRes, approvalsRes, activityRes] = await Promise.all([
    supabase
      .from('invoices')
      .select('id, invoice_number, customer_id, issue_date, due_date, total_amount, amount_paid, balance_due, status, currency, customers(name)')
      .eq('organization_id', organizationId)
      .order('issue_date', { ascending: false }),
    supabase
      .from('bills')
      .select('id, bill_number, vendor_id, issue_date, due_date, total_amount, amount_paid, balance_due, status, currency, vendors(name)')
      .eq('organization_id', organizationId)
      .order('due_date', { ascending: true }),
    supabase
      .from('expenses')
      .select('id, description, category_name, expense_date, total_amount, status, currency, vendor_name')
      .eq('organization_id', organizationId)
      .order('expense_date', { ascending: false }),
    supabase
      .from('payments')
      .select('id, direction, amount, payment_date, method, status, reference, currency, invoice_id, bill_id')
      .eq('organization_id', organizationId)
      .neq('status', 'voided')
      .order('payment_date', { ascending: false }),
    supabase
      .from('approvals')
      .select('id, entity_type, entity_id, amount, currency, summary, status, created_at')
      .eq('organization_id', organizationId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('activity_logs')
      .select('id, action, entity_type, entity_id, metadata, created_at')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .limit(12),
  ]);

  const invoices = invoicesRes.data || [];
  const bills = billsRes.data || [];
  const expenses = expensesRes.data || [];
  const payments = paymentsRes.data || [];
  const pendingApprovals = approvalsRes.data || [];
  const recentActivity = activityRes.data || [];

  const totalRevenue = round2(
    invoices
      .filter((i) => i.status !== 'cancelled' && i.status !== 'draft')
      .reduce((sum, i) => sum + Number(i.total_amount || 0), 0)
  );

  const accountsReceivable = round2(
    invoices
      .filter((i) => !['cancelled', 'draft', 'paid'].includes(i.status))
      .reduce((sum, i) => sum + Number(i.balance_due || 0), 0)
  );

  const outstandingInvoicesCount = invoices.filter(
    (i) => !['cancelled', 'draft', 'paid'].includes(i.status)
  ).length;

  const overdueInvoices = invoices.filter(
    (i) => i.status === 'overdue' || isOverdueDate(i.due_date, i.status)
  );

  const totalBillExpenses = bills
    .filter((b) => !['cancelled', 'rejected', 'draft'].includes(b.status))
    .reduce((sum, b) => sum + Number(b.total_amount || 0), 0);

  const totalDirectExpenses = expenses
    .filter((e) => e.status !== 'rejected')
    .reduce((sum, e) => sum + Number(e.total_amount || 0), 0);

  const totalExpenses = round2(totalBillExpenses + totalDirectExpenses);

  const accountsPayable = round2(
    bills
      .filter((b) => !['cancelled', 'rejected', 'draft', 'paid'].includes(b.status))
      .reduce((sum, b) => sum + Number(b.balance_due || 0), 0)
  );

  const pendingBillsCount = bills.filter((b) =>
    ['pending_approval', 'approved', 'scheduled', 'partially_paid', 'overdue'].includes(b.status)
  ).length;

  const paidBillsCount = bills.filter((b) => b.status === 'paid').length;

  const cashInTotal = round2(
    payments.filter((p) => p.direction === 'incoming').reduce((sum, p) => sum + Number(p.amount || 0), 0)
  );
  const cashOutTotal = round2(
    payments.filter((p) => p.direction === 'outgoing').reduce((sum, p) => sum + Number(p.amount || 0), 0)
  );

  const buckets = buildMonthBuckets(months);
  const bucketMap = new Map(buckets.map((b) => [b.key, b]));

  for (const inv of invoices) {
    if (['cancelled', 'draft'].includes(inv.status)) continue;
    const b = bucketMap.get(getMonthKey(inv.issue_date));
    if (b) b.revenue = round2(b.revenue + Number(inv.total_amount || 0));
  }

  for (const bill of bills) {
    if (['cancelled', 'rejected', 'draft'].includes(bill.status)) continue;
    const b = bucketMap.get(getMonthKey(bill.issue_date));
    if (b) b.expenses = round2(b.expenses + Number(bill.total_amount || 0));
  }

  for (const exp of expenses) {
    if (exp.status === 'rejected') continue;
    const b = bucketMap.get(getMonthKey(exp.expense_date));
    if (b) b.expenses = round2(b.expenses + Number(exp.total_amount || 0));
  }

  for (const pay of payments) {
    const b = bucketMap.get(getMonthKey(pay.payment_date));
    if (b) {
      if (pay.direction === 'incoming') b.cashIn = round2(b.cashIn + Number(pay.amount || 0));
      if (pay.direction === 'outgoing') b.cashOut = round2(b.cashOut + Number(pay.amount || 0));
      b.payments = round2(b.payments + Number(pay.amount || 0));
    }
  }

  const invoiceStatusCounts = {};
  for (const inv of invoices) {
    const effective = isOverdueDate(inv.due_date, inv.status) ? 'overdue' : inv.status;
    invoiceStatusCounts[effective] = (invoiceStatusCounts[effective] || 0) + 1;
  }

  const categoryTotals = {};
  for (const exp of expenses) {
    if (exp.status === 'rejected') continue;
    const key = exp.category_name || 'Other';
    categoryTotals[key] = round2((categoryTotals[key] || 0) + Number(exp.total_amount || 0));
  }

  const upcomingBills = bills
    .filter((b) => !['paid', 'cancelled', 'rejected', 'draft'].includes(b.status))
    .slice(0, 6);

  return {
    kpis: {
      totalRevenue,
      totalExpenses,
      outstandingInvoicesCount,
      overdueInvoicesCount: overdueInvoices.length,
      pendingBillsCount,
      paidBillsCount,
      accountsReceivable,
      accountsPayable,
      netRecordedCashFlow: round2(cashInTotal - cashOutTotal),
      cashInTotal,
      cashOutTotal,
      hasReliableCashData: payments.length > 0,
    },
    charts: {
      revenueVsExpenses: buckets.map(({ label, revenue, expenses: exp }) => ({ label, revenue, expenses: exp })),
      monthlyCashFlow: buckets.map(({ label, cashIn, cashOut }) => ({
        label,
        cashIn,
        cashOut,
        net: round2(cashIn - cashOut),
      })),
      invoiceStatus: Object.entries(invoiceStatusCounts).map(([status, count]) => ({ status, count })),
      expenseCategories: Object.entries(categoryTotals)
        .map(([category, amount]) => ({ category, amount }))
        .sort((a, b) => b.amount - a.amount),
      paymentTrends: buckets.map(({ label, cashIn, cashOut, payments: total }) => ({
        label,
        incoming: cashIn,
        outgoing: cashOut,
        total,
      })),
    },
    pendingApprovals,
    overdueInvoices: overdueInvoices.slice(0, 6),
    upcomingBills,
    recentTransactions: payments.slice(0, 8),
    recentActivity,
    counts: {
      invoices: invoices.length,
      bills: bills.length,
      expenses: expenses.length,
      payments: payments.length,
    },
  };
}
