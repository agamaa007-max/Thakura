import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App.jsx';
import { calcLineTotals, formatCurrency } from '../lib/formatters.js';

describe('Thakura Frontend', () => {
  it('renders homepage hero, brand identity, and primary CTAs', () => {
    render(<App />);
    expect(screen.getAllByText(/Thakura/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { level: 1, name: /Your Business Finances\./i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Get Started/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Explore Platform/i })).toBeInTheDocument();
  });

  it('calculates invoice/bill line totals accurately', () => {
    const totals = calcLineTotals(
      [
        { description: 'Item 1', quantity: 3, unit_price: 100, tax_rate: 10 },
        { description: 'Item 2', quantity: 2, unit_price: 50, tax_rate: 0 },
      ],
      25
    );
    expect(totals.subtotal).toBe(400);
    expect(totals.taxAmount).toBe(30);
    expect(totals.discount).toBe(25);
    expect(totals.total).toBe(405);
  });

  it('formats currencies properly', () => {
    expect(formatCurrency(1250.5, 'USD')).toBe('$1,250.50');
  });
});
