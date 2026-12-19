import { z } from 'zod';

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format');
const currencyCode = z.string().trim().min(3).max(3).transform((v) => v.toUpperCase());

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(40).optional().nullable(),
  job_title: z.string().trim().max(100).optional().nullable(),
  timezone: z.string().trim().min(1).max(60).optional(),
});

export const organizationCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  legal_name: z.string().trim().max(150).optional().nullable(),
  industry: z.string().trim().max(80).optional().nullable(),
  tax_id: z.string().trim().max(60).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  country: z.string().trim().min(2).max(3).default('US'),
  default_currency: currencyCode.default('USD'),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email(),
  role_key: z.enum(['admin', 'finance_manager', 'accountant', 'employee', 'viewer']),
});

export const updateMemberSchema = z.object({
  role_key: z.enum(['owner', 'admin', 'finance_manager', 'accountant', 'employee', 'viewer']).optional(),
  status: z.enum(['active', 'suspended', 'removed']).optional(),
});

export const vendorSchema = z.object({
  name: z.string().trim().min(1).max(150),
  contact_name: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  website: z.string().trim().max(200).optional().nullable(),
  tax_id: z.string().trim().max(60).optional().nullable(),
  payment_terms_days: z.coerce.number().int().min(0).max(365).default(30),
  currency: currencyCode.default('USD'),
  address_line1: z.string().trim().max(200).optional().nullable(),
  address_line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  postal_code: z.string().trim().max(30).optional().nullable(),
  country: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const customerSchema = z.object({
  name: z.string().trim().min(1).max(150),
  contact_name: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  tax_id: z.string().trim().max(60).optional().nullable(),
  payment_terms_days: z.coerce.number().int().min(0).max(365).default(30),
  currency: currencyCode.default('USD'),
  billing_address_line1: z.string().trim().max(200).optional().nullable(),
  billing_address_line2: z.string().trim().max(200).optional().nullable(),
  billing_city: z.string().trim().max(100).optional().nullable(),
  billing_state: z.string().trim().max(100).optional().nullable(),
  billing_postal_code: z.string().trim().max(30).optional().nullable(),
  billing_country: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const lineItemSchema = z.object({
  description: z.string().trim().min(1).max(300),
  quantity: z.coerce.number().positive(),
  unit_price: z.coerce.number().min(0),
  tax_rate: z.coerce.number().min(0).max(100).default(0),
});

export const billSchema = z.object({
  vendor_id: z.string().uuid(),
  bill_number: z.string().trim().min(1).max(60),
  issue_date: dateString,
  due_date: dateString,
  currency: currencyCode.default('USD'),
  description: z.string().trim().max(500).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  discount_amount: z.coerce.number().min(0).default(0),
  tax_amount: z.coerce.number().min(0).optional().nullable(),
  status: z.enum(['draft', 'pending_approval', 'cancelled']).optional(),
  items: z.array(lineItemSchema).min(1),
});

export const invoiceSchema = z.object({
  customer_id: z.string().uuid(),
  invoice_number: z.string().trim().min(1).max(60).optional(),
  issue_date: dateString,
  due_date: dateString,
  currency: currencyCode.default('USD'),
  reference: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  payment_instructions: z.string().trim().max(1000).optional().nullable(),
  discount_amount: z.coerce.number().min(0).default(0),
  tax_amount: z.coerce.number().min(0).optional().nullable(),
  status: z.enum(['draft', 'sent', 'cancelled']).optional(),
  items: z.array(lineItemSchema).min(1),
});

export const expenseSchema = z.object({
  category_id: z.string().uuid().optional().nullable(),
  category_name: z.string().trim().min(1).max(80).default('Other'),
  employee_id: z.string().uuid().optional().nullable(),
  vendor_name: z.string().trim().max(150).optional().nullable(),
  expense_date: dateString,
  description: z.string().trim().min(1).max(400),
  currency: currencyCode.default('USD'),
  amount: z.coerce.number().positive(),
  tax_amount: z.coerce.number().min(0).default(0),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const expenseCategorySchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(200).optional().nullable(),
});

export const paymentSchema = z.object({
  direction: z.enum(['incoming', 'outgoing']),
  invoice_id: z.string().uuid().optional().nullable(),
  bill_id: z.string().uuid().optional().nullable(),
  payment_date: dateString,
  amount: z.coerce.number().positive(),
  currency: currencyCode.default('USD'),
  method: z.enum(['bank_transfer', 'ach', 'wire', 'card', 'check', 'cash', 'other']).default('bank_transfer'),
  reference: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  idempotency_key: z.string().trim().max(120).optional().nullable(),
});

export const approvalDecisionSchema = z.object({
  reason: z.string().trim().max(500).optional().nullable(),
});

export const aiChatSchema = z.object({
  question: z.string().trim().min(2).max(1500),
});

export const aiCategorizeSchema = z.object({
  description: z.string().trim().min(2).max(500),
  vendor_name: z.string().trim().max(150).optional().nullable(),
  amount: z.coerce.number().positive().optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  company: z.string().trim().max(120).optional().nullable(),
  subject: z.string().trim().min(2).max(150),
  message: z.string().trim().min(10).max(3000),
});

export const settingsUpdateSchema = z.object({
  organization: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    legal_name: z.string().trim().max(150).optional().nullable(),
    industry: z.string().trim().max(80).optional().nullable(),
    tax_id: z.string().trim().max(60).optional().nullable(),
    email: z.string().trim().email().optional().or(z.literal('')).nullable(),
    phone: z.string().trim().max(40).optional().nullable(),
    website: z.string().trim().max(200).optional().nullable(),
    address_line1: z.string().trim().max(200).optional().nullable(),
    address_line2: z.string().trim().max(200).optional().nullable(),
    city: z.string().trim().max(100).optional().nullable(),
    state: z.string().trim().max(100).optional().nullable(),
    postal_code: z.string().trim().max(30).optional().nullable(),
    country: z.string().trim().min(2).max(3).optional(),
    default_currency: currencyCode.optional(),
  }).optional(),
  settings: z.object({
    date_format: z.enum(['YYYY-MM-DD', 'MM/DD/YYYY', 'DD/MM/YYYY', 'MMM D, YYYY']).optional(),
    fiscal_year_start_month: z.coerce.number().int().min(1).max(12).optional(),
    default_tax_rate: z.coerce.number().min(0).max(100).optional(),
    tax_label: z.string().trim().min(1).max(30).optional(),
    invoice_prefix: z.string().trim().min(1).max(15).optional(),
    bill_approval_threshold: z.coerce.number().min(0).optional(),
    expense_approval_threshold: z.coerce.number().min(0).optional(),
    payment_instructions: z.string().trim().max(1000).optional(),
    notify_invoice_overdue: z.boolean().optional(),
    notify_bill_approval: z.boolean().optional(),
    notify_expense_submitted: z.boolean().optional(),
    notify_payment_received: z.boolean().optional(),
  }).optional(),
});
