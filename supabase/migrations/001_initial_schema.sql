-- Thakura — Database Schema (001_initial_schema.sql)
-- Supabase PostgreSQL Migration
-- Run via Supabase SQL Editor or `supabase db push`

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- ROLES (Reference table)
-- ------------------------------------------------------------
create table if not exists public.roles (
  key text primary key,
  name text not null,
  description text not null,
  hierarchy_level integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.roles (key, name, description, hierarchy_level) values
  ('super_admin', 'Super Admin', 'Platform-level administrator', 100),
  ('owner', 'Organization Owner', 'Full organization ownership including billing and members', 90),
  ('admin', 'Administrator', 'Manage organization settings, users, and financial workflows', 80),
  ('finance_manager', 'Finance Manager', 'Approve bills/expenses, manage AP, AR, payments, and reports', 70),
  ('accountant', 'Accountant', 'Manage bills, invoices, expenses, vendors, customers, and reports', 60),
  ('employee', 'Employee', 'Submit expenses and view permitted organization resources', 30),
  ('viewer', 'Viewer', 'Read-only access to dashboards, financial records, and reports', 10)
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- PROFILES (Linked to auth.users)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  avatar_url text,
  phone text,
  job_title text,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ORGANIZATIONS
-- ------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  slug text not null unique,
  industry text,
  tax_id text,
  email text,
  phone text,
  website text,
  logo_url text,
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  postal_code text,
  country text not null default 'US',
  default_currency text not null default 'USD',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ORGANIZATION SETTINGS
-- ------------------------------------------------------------
create table if not exists public.organization_settings (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  date_format text not null default 'YYYY-MM-DD',
  fiscal_year_start_month integer not null default 1 check (fiscal_year_start_month between 1 and 12),
  default_tax_rate numeric(6,3) not null default 0 check (default_tax_rate >= 0 and default_tax_rate <= 100),
  tax_label text not null default 'Tax',
  invoice_prefix text not null default 'INV-',
  next_invoice_number integer not null default 1001 check (next_invoice_number > 0),
  bill_approval_threshold numeric(14,2) not null default 0 check (bill_approval_threshold >= 0),
  expense_approval_threshold numeric(14,2) not null default 0 check (expense_approval_threshold >= 0),
  payment_instructions text not null default '',
  supported_currencies text[] not null default array['USD','EUR','GBP','CAD','AUD','INR'],
  notify_invoice_overdue boolean not null default true,
  notify_bill_approval boolean not null default true,
  notify_expense_submitted boolean not null default true,
  notify_payment_received boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ORGANIZATION MEMBERS
-- ------------------------------------------------------------
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role_key text not null references public.roles(key),
  status text not null default 'active' check (status in ('active', 'suspended', 'removed')),
  invited_by uuid references auth.users(id) on delete set null,
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index if not exists idx_org_members_user on public.organization_members(user_id);
create index if not exists idx_org_members_org on public.organization_members(organization_id);

-- ------------------------------------------------------------
-- INVITATIONS
-- ------------------------------------------------------------
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  role_key text not null references public.roles(key),
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'expired', 'revoked')),
  invited_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_invitations_org on public.invitations(organization_id);
create index if not exists idx_invitations_email on public.invitations(lower(email));

-- ------------------------------------------------------------
-- SUBSCRIPTIONS
-- ------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  plan_key text not null default 'free' check (plan_key in ('free', 'starter', 'growth', 'business')),
  status text not null default 'active' check (status in ('active', 'trialing', 'past_due', 'cancelled', 'unconfigured')),
  billing_interval text not null default 'monthly' check (billing_interval in ('monthly', 'annual')),
  provider text not null default 'none' check (provider in ('none', 'stripe')),
  provider_customer_id text,
  provider_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  invoice_limit_monthly integer,
  member_limit integer,
  ai_requests_limit_monthly integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- VENDORS
-- ------------------------------------------------------------
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  contact_name text,
  email text,
  phone text,
  website text,
  tax_id text,
  payment_terms_days integer not null default 30 check (payment_terms_days >= 0),
  currency text not null default 'USD',
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  postal_code text,
  country text,
  notes text,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vendors_org on public.vendors(organization_id, status);

-- ------------------------------------------------------------
-- CUSTOMERS
-- ------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  contact_name text,
  email text,
  phone text,
  tax_id text,
  payment_terms_days integer not null default 30 check (payment_terms_days >= 0),
  currency text not null default 'USD',
  billing_address_line1 text,
  billing_address_line2 text,
  billing_city text,
  billing_state text,
  billing_postal_code text,
  billing_country text,
  notes text,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customers_org on public.customers(organization_id, status);

-- ------------------------------------------------------------
-- EXPENSE CATEGORIES
-- ------------------------------------------------------------
create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

-- ------------------------------------------------------------
-- BILLS (Accounts Payable)
-- ------------------------------------------------------------
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  vendor_id uuid not null references public.vendors(id) on delete restrict,
  bill_number text not null,
  issue_date date not null default current_date,
  due_date date not null,
  currency text not null default 'USD',
  description text,
  notes text,
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(14,2) not null default 0 check (tax_amount >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  amount_paid numeric(14,2) not null default 0 check (amount_paid >= 0),
  balance_due numeric(14,2) generated always as (greatest(total_amount - amount_paid, 0)) stored,
  status text not null default 'draft' check (status in (
    'draft', 'pending_approval', 'approved', 'scheduled',
    'partially_paid', 'paid', 'overdue', 'rejected', 'cancelled'
  )),
  document_path text,
  document_name text,
  document_mime text,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  rejected_by uuid references auth.users(id) on delete set null,
  rejected_at timestamptz,
  rejection_reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, bill_number)
);

create index if not exists idx_bills_org_status on public.bills(organization_id, status);
create index if not exists idx_bills_org_due on public.bills(organization_id, due_date);
create index if not exists idx_bills_vendor on public.bills(vendor_id);

-- ------------------------------------------------------------
-- BILL ITEMS
-- ------------------------------------------------------------
create table if not exists public.bill_items (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  description text not null,
  quantity numeric(12,3) not null default 1 check (quantity > 0),
  unit_price numeric(14,2) not null default 0 check (unit_price >= 0),
  tax_rate numeric(6,3) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  line_total numeric(14,2) not null default 0 check (line_total >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_bill_items_bill on public.bill_items(bill_id);

-- ------------------------------------------------------------
-- INVOICES (Accounts Receivable)
-- ------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete restrict,
  invoice_number text not null,
  issue_date date not null default current_date,
  due_date date not null,
  currency text not null default 'USD',
  reference text,
  notes text,
  payment_instructions text,
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(14,2) not null default 0 check (tax_amount >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  amount_paid numeric(14,2) not null default 0 check (amount_paid >= 0),
  balance_due numeric(14,2) generated always as (greatest(total_amount - amount_paid, 0)) stored,
  status text not null default 'draft' check (status in (
    'draft', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue', 'cancelled'
  )),
  sent_at timestamptz,
  viewed_at timestamptz,
  last_reminder_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, invoice_number)
);

create index if not exists idx_invoices_org_status on public.invoices(organization_id, status);
create index if not exists idx_invoices_org_due on public.invoices(organization_id, due_date);
create index if not exists idx_invoices_customer on public.invoices(customer_id);

-- ------------------------------------------------------------
-- INVOICE ITEMS
-- ------------------------------------------------------------
create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  description text not null,
  quantity numeric(12,3) not null default 1 check (quantity > 0),
  unit_price numeric(14,2) not null default 0 check (unit_price >= 0),
  tax_rate numeric(6,3) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  line_total numeric(14,2) not null default 0 check (line_total >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_invoice_items_invoice on public.invoice_items(invoice_id);

-- ------------------------------------------------------------
-- EXPENSES
-- ------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  category_id uuid references public.expense_categories(id) on delete set null,
  category_name text not null default 'Other',
  employee_id uuid references auth.users(id) on delete set null,
  vendor_name text,
  expense_date date not null default current_date,
  description text not null,
  currency text not null default 'USD',
  amount numeric(14,2) not null check (amount > 0),
  tax_amount numeric(14,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(14,2) generated always as (amount + tax_amount) stored,
  notes text,
  receipt_path text,
  receipt_name text,
  receipt_mime text,
  status text not null default 'draft' check (status in ('draft', 'pending_approval', 'approved', 'rejected', 'reimbursed')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  rejected_by uuid references auth.users(id) on delete set null,
  rejected_at timestamptz,
  rejection_reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_expenses_org_date on public.expenses(organization_id, expense_date);
create index if not exists idx_expenses_org_status on public.expenses(organization_id, status);

-- ------------------------------------------------------------
-- PAYMENTS (Recorded incoming & outgoing)
-- ------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  direction text not null check (direction in ('incoming', 'outgoing')),
  invoice_id uuid references public.invoices(id) on delete set null,
  bill_id uuid references public.bills(id) on delete set null,
  payment_date date not null default current_date,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null default 'USD',
  method text not null default 'bank_transfer' check (method in ('bank_transfer', 'ach', 'wire', 'card', 'check', 'cash', 'other')),
  reference text,
  status text not null default 'recorded' check (status in ('pending', 'recorded', 'reconciled', 'voided', 'failed')),
  provider text not null default 'manual' check (provider in ('manual', 'stripe')),
  provider_payment_id text,
  idempotency_key text,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_payment_target check (
    (direction = 'incoming' and invoice_id is not null and bill_id is null) or
    (direction = 'outgoing' and bill_id is not null and invoice_id is null) or
    (invoice_id is null and bill_id is null)
  ),
  unique (organization_id, idempotency_key)
);

create index if not exists idx_payments_org_date on public.payments(organization_id, payment_date);
create index if not exists idx_payments_invoice on public.payments(invoice_id);
create index if not exists idx_payments_bill on public.payments(bill_id);

-- ------------------------------------------------------------
-- APPROVALS & APPROVAL HISTORY
-- ------------------------------------------------------------
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  entity_type text not null check (entity_type in ('bill', 'expense')),
  entity_id uuid not null,
  requested_by uuid references auth.users(id) on delete set null,
  assigned_to uuid references auth.users(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  amount numeric(14,2) not null default 0,
  currency text not null default 'USD',
  summary text not null default '',
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  decision_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_approvals_org_status on public.approvals(organization_id, status);
create index if not exists idx_approvals_entity on public.approvals(entity_type, entity_id);

create table if not exists public.approval_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  approval_id uuid references public.approvals(id) on delete cascade,
  entity_type text not null check (entity_type in ('bill', 'expense')),
  entity_id uuid not null,
  action text not null check (action in ('submitted', 'approved', 'rejected', 'reassigned', 'cancelled')),
  actor_id uuid references auth.users(id) on delete set null,
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists idx_approval_history_entity on public.approval_history(entity_type, entity_id);

-- ------------------------------------------------------------
-- NOTIFICATIONS
-- ------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  entity_type text,
  entity_id uuid,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_org_user on public.notifications(organization_id, user_id, is_read);

-- ------------------------------------------------------------
-- ACTIVITY LOGS (Audit Trail)
-- ------------------------------------------------------------
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_org on public.activity_logs(organization_id, created_at desc);

-- ------------------------------------------------------------
-- CONTACT INQUIRIES (Public website contact form)
-- ------------------------------------------------------------
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  company text,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- AI USAGE LOGS
-- ------------------------------------------------------------
create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  feature text not null check (feature in ('chat', 'extract_invoice', 'extract_receipt', 'categorize_expense', 'financial_summary')),
  model text not null,
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_org on public.ai_usage_logs(organization_id, created_at desc);
