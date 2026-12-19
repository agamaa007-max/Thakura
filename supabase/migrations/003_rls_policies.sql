-- Thakura — Row Level Security Policies (003_rls_policies.sql)
-- Strict multi-tenant isolation enforced in PostgreSQL.

-- Enable RLS on every table
alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_settings enable row level security;
alter table public.organization_members enable row level security;
alter table public.invitations enable row level security;
alter table public.subscriptions enable row level security;
alter table public.vendors enable row level security;
alter table public.customers enable row level security;
alter table public.expense_categories enable row level security;
alter table public.bills enable row level security;
alter table public.bill_items enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.expenses enable row level security;
alter table public.payments enable row level security;
alter table public.approvals enable row level security;
alter table public.approval_history enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.contact_inquiries enable row level security;
alter table public.ai_usage_logs enable row level security;

-- ROLES: readable by authenticated users
create policy "roles_select_authenticated" on public.roles
  for select to authenticated using (true);

-- PROFILES: users manage their own profile; org members can view teammates
create policy "profiles_select_own_or_teammate" on public.profiles
  for select to authenticated using (
    id = (select auth.uid())
    or exists (
      select 1
      from public.organization_members om1
      join public.organization_members om2 on om1.organization_id = om2.organization_id
      where om1.user_id = (select auth.uid()) and om2.user_id = profiles.id
        and om1.status = 'active' and om2.status = 'active'
    )
  );

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ORGANIZATIONS
create policy "orgs_select_member" on public.organizations
  for select to authenticated using (public.is_org_member(id));

create policy "orgs_insert_authenticated" on public.organizations
  for insert to authenticated with check (created_by = (select auth.uid()));

create policy "orgs_update_admin" on public.organizations
  for update to authenticated
  using (public.has_org_role(id, array['super_admin','owner','admin']))
  with check (public.has_org_role(id, array['super_admin','owner','admin']));

-- ORGANIZATION SETTINGS
create policy "org_settings_select_member" on public.organization_settings
  for select to authenticated using (public.is_org_member(organization_id));

create policy "org_settings_update_admin" on public.organization_settings
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin']));

-- ORGANIZATION MEMBERS
create policy "org_members_select_member" on public.organization_members
  for select to authenticated using (public.is_org_member(organization_id));

create policy "org_members_insert_owner_admin_or_creator" on public.organization_members
  for insert to authenticated with check (
    public.has_org_role(organization_id, array['super_admin','owner','admin'])
    or (
      user_id = (select auth.uid())
      and role_key = 'owner'
      and exists (
        select 1 from public.organizations o
        where o.id = organization_id and o.created_by = (select auth.uid())
      )
    )
  );

create policy "org_members_update_admin" on public.organization_members
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin']));

create policy "org_members_delete_owner" on public.organization_members
  for delete to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin']));

-- INVITATIONS
create policy "invitations_select_admin" on public.invitations
  for select to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin']));

create policy "invitations_manage_admin" on public.invitations
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin']));

create policy "invitations_update_admin" on public.invitations
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin']));

create policy "invitations_delete_admin" on public.invitations
  for delete to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin']));

-- SUBSCRIPTIONS
create policy "subscriptions_select_member" on public.subscriptions
  for select to authenticated using (public.is_org_member(organization_id));

create policy "subscriptions_update_owner" on public.subscriptions
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner']))
  with check (public.has_org_role(organization_id, array['super_admin','owner']));

-- VENDORS & CUSTOMERS
create policy "vendors_select_member" on public.vendors
  for select to authenticated using (public.is_org_member(organization_id));
create policy "vendors_insert_finance" on public.vendors
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "vendors_update_finance" on public.vendors
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "vendors_delete_finance" on public.vendors
  for delete to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager']));

create policy "customers_select_member" on public.customers
  for select to authenticated using (public.is_org_member(organization_id));
create policy "customers_insert_finance" on public.customers
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "customers_update_finance" on public.customers
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "customers_delete_finance" on public.customers
  for delete to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager']));

-- EXPENSE CATEGORIES
create policy "exp_cat_select_member" on public.expense_categories
  for select to authenticated using (public.is_org_member(organization_id));
create policy "exp_cat_insert_finance" on public.expense_categories
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "exp_cat_update_finance" on public.expense_categories
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "exp_cat_delete_admin" on public.expense_categories
  for delete to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin']));

-- BILLS & BILL ITEMS
create policy "bills_select_member" on public.bills
  for select to authenticated using (public.is_org_member(organization_id));
create policy "bills_insert_finance" on public.bills
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "bills_update_finance" on public.bills
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "bills_delete_admin" on public.bills
  for delete to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager']));

create policy "bill_items_select_member" on public.bill_items
  for select to authenticated using (public.is_org_member(organization_id));
create policy "bill_items_insert_finance" on public.bill_items
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "bill_items_update_finance" on public.bill_items
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "bill_items_delete_finance" on public.bill_items
  for delete to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));

-- INVOICES & INVOICE ITEMS
create policy "invoices_select_member" on public.invoices
  for select to authenticated using (public.is_org_member(organization_id));
create policy "invoices_insert_finance" on public.invoices
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "invoices_update_finance" on public.invoices
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "invoices_delete_draft_finance" on public.invoices
  for delete to authenticated
  using (
    status = 'draft'
    and public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant'])
  );

create policy "invoice_items_select_member" on public.invoice_items
  for select to authenticated using (public.is_org_member(organization_id));
create policy "invoice_items_insert_finance" on public.invoice_items
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "invoice_items_update_finance" on public.invoice_items
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "invoice_items_delete_finance" on public.invoice_items
  for delete to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));

-- EXPENSES (Employees can create & view own; finance+ can view/manage all)
create policy "expenses_select_scoped" on public.expenses
  for select to authenticated using (
    public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant','viewer'])
    or (public.is_org_member(organization_id) and (employee_id = (select auth.uid()) or created_by = (select auth.uid())))
  );
create policy "expenses_insert_member" on public.expenses
  for insert to authenticated
  with check (
    public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant','employee'])
  );
create policy "expenses_update_scoped" on public.expenses
  for update to authenticated
  using (
    public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant'])
    or (created_by = (select auth.uid()) and status in ('draft', 'rejected'))
  )
  with check (
    public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant'])
    or (created_by = (select auth.uid()) and status in ('draft', 'pending_approval'))
  );
create policy "expenses_delete_scoped" on public.expenses
  for delete to authenticated
  using (
    public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager'])
    or (created_by = (select auth.uid()) and status = 'draft')
  );

-- PAYMENTS
create policy "payments_select_member" on public.payments
  for select to authenticated using (public.is_org_member(organization_id));
create policy "payments_insert_finance" on public.payments
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "payments_update_finance_mgr" on public.payments
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager']));

-- APPROVALS & HISTORY
create policy "approvals_select_member" on public.approvals
  for select to authenticated using (public.is_org_member(organization_id));
create policy "approvals_insert_member" on public.approvals
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant','employee']));
create policy "approvals_update_approver" on public.approvals
  for update to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager']))
  with check (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager']));

create policy "approval_history_select_member" on public.approval_history
  for select to authenticated using (public.is_org_member(organization_id));
create policy "approval_history_insert_member" on public.approval_history
  for insert to authenticated with check (public.is_org_member(organization_id));

-- NOTIFICATIONS
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (public.is_org_member(organization_id) and (user_id is null or user_id = (select auth.uid())));
create policy "notifications_insert_member" on public.notifications
  for insert to authenticated
  with check (public.is_org_member(organization_id));
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (public.is_org_member(organization_id) and (user_id is null or user_id = (select auth.uid())))
  with check (public.is_org_member(organization_id) and (user_id is null or user_id = (select auth.uid())));

-- ACTIVITY LOGS
create policy "activity_logs_select_admin_finance" on public.activity_logs
  for select to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager','accountant']));
create policy "activity_logs_insert_member" on public.activity_logs
  for insert to authenticated with check (public.is_org_member(organization_id));

-- AI USAGE LOGS
create policy "ai_usage_select_admin" on public.ai_usage_logs
  for select to authenticated
  using (public.has_org_role(organization_id, array['super_admin','owner','admin','finance_manager']));

-- CONTACT INQUIRIES (Public form inserts validated; NO public read access)
create policy "contact_inquiries_insert_public" on public.contact_inquiries
  for insert to anon, authenticated
  with check (
    length(trim(name)) >= 2
    and length(trim(email)) >= 5
    and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    and length(trim(subject)) >= 2
    and length(trim(message)) >= 10
    and status = 'new'
  );

-- Explicit Grants for Data API access (RLS remains enforced on every table)
grant usage on schema public to anon, authenticated;
grant insert on table public.contact_inquiries to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke select, update, delete on table public.contact_inquiries from anon, authenticated;
revoke all on table public.roles, public.profiles, public.organizations, public.organization_settings,
  public.organization_members, public.invitations, public.subscriptions, public.vendors, public.customers,
  public.expense_categories, public.bills, public.bill_items, public.invoices, public.invoice_items,
  public.expenses, public.payments, public.approvals, public.approval_history, public.notifications,
  public.activity_logs, public.ai_usage_logs from anon;

-- STORAGE BUCKET SETUP (Private 'documents' bucket)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  10485760,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

-- Storage objects scoped by path prefix: <organization_id>/<folder>/<filename>
create policy "documents_select_org_member" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and public.is_org_member((storage.foldername(name))[1]::uuid)
  );

create policy "documents_insert_org_member" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and public.has_org_role(
      (storage.foldername(name))[1]::uuid,
      array['super_admin','owner','admin','finance_manager','accountant','employee']
    )
  );

create policy "documents_delete_org_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and public.has_org_role(
      (storage.foldername(name))[1]::uuid,
      array['super_admin','owner','admin','finance_manager']
    )
  );
