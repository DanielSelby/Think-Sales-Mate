begin;

alter table public.education_security_visits
  add column if not exists supplier_id uuid;

create unique index if not exists suppliers_org_id_id_idx
  on public.suppliers (org_id, id);
create index if not exists education_security_visits_supplier_idx
  on public.education_security_visits (org_id, supplier_id)
  where supplier_id is not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.education_security_visits'::regclass
      and conname = 'education_security_visits_supplier_org_fkey'
  ) then
    alter table public.education_security_visits
      add constraint education_security_visits_supplier_org_fkey
      foreign key (org_id, supplier_id)
      references public.suppliers (org_id, id)
      on delete restrict;
  end if;
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.education_security_visits'::regclass
      and conname = 'education_security_visits_supplier_category_check'
  ) then
    alter table public.education_security_visits
      add constraint education_security_visits_supplier_category_check
      check (supplier_id is null or visitor_category in ('supplier', 'contractor'));
  end if;
end;
$$;

alter table public.education_security_visit_events
  drop constraint if exists education_security_visit_events_event_type_check;
alter table public.education_security_visit_events
  add constraint education_security_visit_events_event_type_check
  check (event_type in (
    'registered', 'approval_requested', 'approved', 'rejected',
    'more_information', 'checked_in', 'checked_out', 'badge_issued',
    'badge_verified', 'badge_returned', 'incomplete_visit_closed', 'cancelled',
    'supplier_linked'
  ));

create or replace function public.education_security_list_suppliers(
  p_org_id uuid,
  p_branch_ids uuid[]
) returns table (
  id uuid,
  name text,
  is_active boolean
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
begin
  if v_actor_id is null or p_branch_ids is null or cardinality(p_branch_ids) = 0 then
    raise exception 'Supplier lookup parameters are invalid.' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from unnest(p_branch_ids) as requested(branch_id)
    where public.education_can_access_branch(p_org_id, requested.branch_id, 'education_security', 'view')
      or public.education_can_access_branch(p_org_id, requested.branch_id, 'education_security', 'edit')
  ) then
    raise exception 'Contractor supplier lookup permission is required at a selected campus.' using errcode = '42501';
  end if;

  return query
  select supplier.id, supplier.name, supplier.is_active
  from public.suppliers supplier
  where supplier.org_id = p_org_id
  order by supplier.name, supplier.id
  limit 1000;
end;
$$;

create or replace function public.education_security_link_contractor_supplier(
  p_org_id uuid,
  p_visit_id uuid,
  p_supplier_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  visit_row public.education_security_visits%rowtype;
  v_supplier_name text;
  v_previous_supplier_id uuid;
begin
  select * into visit_row
  from public.education_security_visits
  where org_id = p_org_id and id = p_visit_id
  for update;
  if not found then
    raise exception 'The contractor or supplier visit was not found.' using errcode = 'P0002';
  end if;
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, visit_row.branch_id, 'education_security', 'edit') then
    raise exception 'Contractor supplier-link permission at this campus is required.' using errcode = '42501';
  end if;
  if visit_row.visitor_category not in ('supplier', 'contractor')
    or visit_row.status in ('cancelled', 'rejected') then
    raise exception 'Only an active contractor or supplier visit can be linked.' using errcode = '22023';
  end if;

  if p_supplier_id is not null then
    select supplier.name into v_supplier_name
    from public.suppliers supplier
    where supplier.org_id = p_org_id
      and supplier.id = p_supplier_id
      and supplier.is_active;
    if not found then
      raise exception 'The selected supplier is unavailable for this organization.' using errcode = 'P0002';
    end if;
  end if;

  v_previous_supplier_id := visit_row.supplier_id;
  if v_previous_supplier_id is not distinct from p_supplier_id then
    return true;
  end if;
  update public.education_security_visits
  set supplier_id = p_supplier_id, updated_at = now()
  where org_id = p_org_id and id = p_visit_id;

  insert into public.education_security_visit_events (
    org_id, branch_id, visit_id, event_type, previous_status, new_status, details, actor_id
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, 'supplier_linked',
    visit_row.status, visit_row.status,
    jsonb_build_object('previous_supplier_id', v_previous_supplier_id, 'supplier_id', p_supplier_id),
    v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_contractor_supplier_linked',
    'education_security_visit', p_visit_id,
    jsonb_build_object('branch_id', visit_row.branch_id, 'supplier_id', p_supplier_id, 'supplier_name', v_supplier_name)
  );
  return true;
end;
$$;

revoke all on function public.education_security_list_suppliers(uuid, uuid[])
  from public, anon, authenticated;
revoke all on function public.education_security_link_contractor_supplier(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.education_security_list_suppliers(uuid, uuid[])
  to authenticated;
grant execute on function public.education_security_link_contractor_supplier(uuid, uuid, uuid)
  to authenticated;

commit;
