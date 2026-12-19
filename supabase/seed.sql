-- Thakura — Seed Data (supabase/seed.sql)
-- Note: Production environments must NOT seed fake financial records.
-- Role reference rows are inserted idempotently in 001_initial_schema.sql.
-- Default expense categories, settings, and free subscriptions are auto-created
-- via the on_organization_created trigger whenever an organization is created.

insert into public.roles (key, name, description, hierarchy_level) values
  ('super_admin', 'Super Admin', 'Platform-level administrator', 100),
  ('owner', 'Organization Owner', 'Full organization ownership including billing and members', 90),
  ('admin', 'Administrator', 'Manage organization settings, users, and financial workflows', 80),
  ('finance_manager', 'Finance Manager', 'Approve bills/expenses, manage AP, AR, payments, and reports', 70),
  ('accountant', 'Accountant', 'Manage bills, invoices, expenses, vendors, customers, and reports', 60),
  ('employee', 'Employee', 'Submit expenses and view permitted organization resources', 30),
  ('viewer', 'Viewer', 'Read-only access to dashboards, financial records, and reports', 10)
on conflict (key) do nothing;
