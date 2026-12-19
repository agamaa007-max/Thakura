export function formatCurrency(value, currency = 'USD') {
  const num = Number(value || 0);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(num) ? num : 0);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

export function formatDate(dateStr, format = 'YYYY-MM-DD') {
  if (!dateStr) return '—';
  const raw = String(dateStr).slice(0, 10);
  const parts = raw.split('-');
  if (parts.length !== 3) return raw;
  const [y, m, d] = parts;
  if (format === 'MM/DD/YYYY') return `${m}/${d}/${y}`;
  if (format === 'DD/MM/YYYY') return `${d}/${m}/${y}`;
  if (format === 'MMM D, YYYY') {
    const dt = new Date(`${raw}T00:00:00Z`);
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  }
  return raw;
}

export function formatStatusLabel(status) {
  if (!status) return '—';
  return String(status)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(days = 30) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function calcLineTotals(items = [], discountAmount = 0) {
  let subtotal = 0;
  let taxAmount = 0;
  for (const item of items) {
    const q = Number(item.quantity || 0);
    const p = Number(item.unit_price || 0);
    const t = Number(item.tax_rate || 0);
    const base = q * p;
    subtotal += base;
    taxAmount += base * (t / 100);
  }
  const discount = Math.max(0, Number(discountAmount || 0));
  const total = Math.max(0, subtotal + taxAmount - discount);
  return { subtotal, taxAmount, discount, total };
}
