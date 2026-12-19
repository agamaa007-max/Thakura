/**
 * Financial calculation helpers (deterministic rounding to 2 decimals).
 */
export function round2(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function calculateDocumentTotals(items = [], discountAmount = 0, headerTaxAmount = null) {
  let subtotal = 0;
  let itemTaxTotal = 0;

  const normalizedItems = items.map((item, idx) => {
    const quantity = Number(item.quantity || 0);
    const unitPrice = Number(item.unit_price || 0);
    const taxRate = Number(item.tax_rate || 0);
    const base = round2(quantity * unitPrice);
    const lineTax = round2(base * (taxRate / 100));
    subtotal = round2(subtotal + base);
    itemTaxTotal = round2(itemTaxTotal + lineTax);
    return {
      description: String(item.description || '').trim(),
      quantity,
      unit_price: round2(unitPrice),
      tax_rate: taxRate,
      line_total: round2(base + lineTax),
      sort_order: idx,
    };
  });

  const discount = round2(Math.max(0, Number(discountAmount || 0)));
  const taxAmount =
    headerTaxAmount !== null && headerTaxAmount !== undefined
      ? round2(Math.max(0, Number(headerTaxAmount)))
      : itemTaxTotal;
  const totalAmount = round2(Math.max(0, subtotal + taxAmount - discount));

  return {
    items: normalizedItems,
    subtotal,
    tax_amount: taxAmount,
    discount_amount: discount,
    total_amount: totalAmount,
  };
}

export function computePaymentStatus(totalAmount, amountPaid, currentStatus, dueDate) {
  const total = round2(totalAmount);
  const paid = round2(amountPaid);
  if (total > 0 && paid >= total) return 'paid';
  if (paid > 0 && paid < total) return 'partially_paid';
  if (currentStatus === 'paid' || currentStatus === 'partially_paid') {
    if (dueDate && new Date(dueDate) < new Date(new Date().toISOString().slice(0, 10))) {
      return 'overdue';
    }
    return 'sent';
  }
  return currentStatus;
}

export function isOverdueDate(dueDate, status, closedStatuses = ['paid', 'cancelled', 'rejected', 'draft']) {
  if (!dueDate || closedStatuses.includes(status)) return false;
  const today = new Date().toISOString().slice(0, 10);
  return String(dueDate).slice(0, 10) < today;
}
