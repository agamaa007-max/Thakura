-- Thakura — Fix organizations SELECT policy for INSERT ... RETURNING (005_fix_org_select_policy.sql)
-- Allows an authenticated creator to read back the organization row during onboarding
-- before their owner row is inserted into organization_members.

drop policy if exists "orgs_select_member" on public.organizations;

create policy "orgs_select_member" on public.organizations
  for select to authenticated
  using (
    public.is_org_member(id)
    or created_by = (select auth.uid())
  );
