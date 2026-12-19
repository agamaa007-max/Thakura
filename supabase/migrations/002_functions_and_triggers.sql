-- Thakura — Functions & Triggers (002_functions_and_triggers.sql)

-- Automatically update updated_at timestamps
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'organizations', 'organization_settings', 'organization_members',
    'subscriptions', 'vendors', 'customers', 'bills', 'invoices',
    'expenses', 'payments', 'approvals'
  ] loop
    execute format('drop trigger if exists set_updated_at_%I on public.%I', tbl, tbl);
    execute format(
      'create trigger set_updated_at_%I before update on public.%I for each row execute function public.handle_updated_at()',
      tbl, tbl
    );
  end loop;
end;
$$;

-- Helper: Check if current user is an active member of an organization
create or replace function public.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = (select auth.uid())
      and om.status = 'active'
  );
$$;

-- Helper: Check if current user has one of the allowed roles in an organization
create or replace function public.has_org_role(p_org_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = (select auth.uid())
      and om.status = 'active'
      and om.role_key = any(p_roles)
  );
$$;

-- Automatically create profile row on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Seed default expense categories, settings, and free subscription for new organizations
create or replace function public.handle_new_organization()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.organization_settings (organization_id)
  values (new.id)
  on conflict (organization_id) do nothing;

  insert into public.subscriptions (
    organization_id, plan_key, status, billing_interval, provider,
    invoice_limit_monthly, member_limit, ai_requests_limit_monthly
  )
  values (new.id, 'free', 'active', 'monthly', 'none', 10, 3, 25)
  on conflict (organization_id) do nothing;

  insert into public.expense_categories (organization_id, name, description, is_system)
  values
    (new.id, 'Office Supplies', 'Stationery, equipment, and workplace supplies', true),
    (new.id, 'Travel', 'Flights, lodging, and business travel costs', true),
    (new.id, 'Marketing', 'Advertising, campaigns, and promotional spend', true),
    (new.id, 'Software', 'SaaS tools, cloud hosting, and software licenses', true),
    (new.id, 'Salaries', 'Payroll, contractor compensation, and benefits', true),
    (new.id, 'Rent', 'Office leases, coworking, and facility costs', true),
    (new.id, 'Utilities', 'Electricity, internet, water, and telecom', true),
    (new.id, 'Transportation', 'Rideshare, fuel, mileage, and commuting', true),
    (new.id, 'Meals', 'Client dinners and team meals', true),
    (new.id, 'Other', 'Miscellaneous operating expenses', true)
  on conflict (organization_id, name) do nothing;

  return new;
end;
$$;

drop trigger if exists on_organization_created on public.organizations;
create trigger on_organization_created
  after insert on public.organizations
  for each row execute function public.handle_new_organization();

-- Atomic invoice number generator (member-checked)
create or replace function public.next_invoice_number(p_org_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_num integer;
begin
  if not public.has_org_role(p_org_id, array['super_admin','owner','admin','finance_manager','accountant']) then
    raise exception 'Insufficient permissions to generate invoice number';
  end if;

  update public.organization_settings
  set next_invoice_number = next_invoice_number + 1
  where organization_id = p_org_id
  returning invoice_prefix, next_invoice_number - 1 into v_prefix, v_num;

  if v_prefix is null then
    return 'INV-' || to_char(now(), 'YYYYMMDDHH24MISS');
  end if;

  return v_prefix || lpad(v_num::text, 4, '0');
end;
$$;

-- Restrict helper function execution to authenticated users only
revoke execute on function public.is_org_member(uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated;

revoke execute on function public.has_org_role(uuid, text[]) from public, anon;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;

revoke execute on function public.next_invoice_number(uuid) from public, anon;
grant execute on function public.next_invoice_number(uuid) to authenticated;
