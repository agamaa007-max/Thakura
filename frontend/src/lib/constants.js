export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  owner: 'Organization Owner',
  admin: 'Administrator',
  finance_manager: 'Finance Manager',
  accountant: 'Accountant',
  employee: 'Employee',
  viewer: 'Viewer',
};

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR', 'SGD', 'JPY'];

export const EXPENSE_CATEGORIES_DEFAULT = [
  'Office Supplies',
  'Travel',
  'Marketing',
  'Software',
  'Salaries',
  'Rent',
  'Utilities',
  'Transportation',
  'Meals',
  'Other',
];

export const PAYMENT_METHODS = [
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'ach', label: 'ACH' },
  { value: 'wire', label: 'Wire Transfer' },
  { value: 'card', label: 'Card' },
  { value: 'check', label: 'Check' },
  { value: 'cash', label: 'Cash' },
  { value: 'other', label: 'Other' },
];

export const PRICING_PLANS = [
  {
    key: 'free',
    name: 'Free',
    priceMonthly: 0,
    tagline: 'For freelancers and early exploration',
    features: [
      'Up to 10 invoices per month',
      'Core financial dashboard',
      'Basic expense tracking',
      'Up to 3 team members',
      'CSV exports & PDF invoices',
    ],
  },
  {
    key: 'starter',
    name: 'Starter',
    priceMonthly: 29,
    tagline: 'For small businesses organizing AP & AR',
    features: [
      'Up to 100 invoices per month',
      'Vendor & customer management',
      'Expense reporting & categories',
      'Basic workflow automation',
      'Up to 5 team members',
    ],
  },
  {
    key: 'growth',
    name: 'Growth',
    priceMonthly: 79,
    popular: true,
    tagline: 'For growing finance teams & startups',
    features: [
      'Unlimited invoices & bills',
      'Multi-role approval workflows',
      'Advanced financial reports',
      'Payment tracking & reconciliation',
      'Up to 15 team members',
    ],
  },
  {
    key: 'business',
    name: 'Business',
    priceMonthly: 169,
    tagline: 'For multi-department & accounting firms',
    features: [
      'Advanced RBAC permissions',
      'Higher usage & team limits',
      'Full audit trail & compliance logs',
      'Priority support',
      'Custom workflow thresholds',
    ],
  },
];

export const STATUS_VARIANTS = {
  draft: 'neutral',
  sent: 'info',
  viewed: 'info',
  pending: 'warning',
  pending_approval: 'warning',
  scheduled: 'info',
  approved: 'success',
  partially_paid: 'warning',
  paid: 'success',
  reimbursed: 'success',
  reconciled: 'success',
  recorded: 'info',
  overdue: 'danger',
  rejected: 'danger',
  cancelled: 'neutral',
  active: 'success',
  archived: 'neutral',
};
