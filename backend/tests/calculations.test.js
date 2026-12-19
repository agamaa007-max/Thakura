import { describe, expect, it } from 'vitest';
import { calculateDocumentTotals, computePaymentStatus, isOverdueDate, round2 } from '../src/utils/calculations.js';
import { toCsv } from '../src/utils/csv.js';

describe('Financial calculations', () => {
  it('rounds deterministically to 2 decimals', () => {
    expect(round2(10.005)).toBe(10.01);
    expect(round2(19.994)).toBe(19.99);
  });

  it('calculates subtotal, tax, discount, and grand total accurately', () => {
    const result = calculateDocumentTotals(
      [
        { description: 'Consulting', quantity: 2, unit_price: 500, tax_rate: 10 },
        { description: 'Support', quantity: 1, unit_price: 250, tax_rate: 0 },
      ],
      50
    );
    expect(result.subtotal).toBe(1250);
    expect(result.tax_amount).toBe(100);
    expect(result.discount_amount).toBe(50);
    expect(result.total_amount).toBe(1300);
    expect(result.items[0].line_total).toBe(1100);
    expect(result.items[1].line_total).toBe(250);
  });

  it('supports payment status transitions', () => {
    expect(computePaymentStatus(1000, 1000, 'sent', '2099-01-01')).toBe('paid');
    expect(computePaymentStatus(1000, 400, 'sent', '2099-01-01')).toBe('partially_paid');
    expect(computePaymentStatus(1000, 0, 'sent', '2099-01-01')).toBe('sent');
  });

  it('identifies overdue dates properly', () => {
    expect(isOverdueDate('2020-01-01', 'sent')).toBe(true);
    expect(isOverdueDate('2020-01-01', 'paid')).toBe(false);
    expect(isOverdueDate('2020-01-01', 'draft')).toBe(false);
    expect(isOverdueDate('2099-01-01', 'sent')).toBe(false);
  });
});

describe('CSV sanitization', () => {
  it('neutralizes formula injection characters', () => {
    const csv = toCsv(
      [{ key: 'name', label: 'Name' }, { key: 'amount', label: 'Amount' }],
      [{ name: '=CMD|calc', amount: 120 }]
    );
    expect(csv).toContain("'=CMD|calc");
    expect(csv).toContain('120');
  });
});
