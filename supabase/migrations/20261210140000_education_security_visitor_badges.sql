begin;

alter table public.education_security_visit_events
  drop constraint if exists education_security_visit_events_event_type_check;
alter table public.education_security_visit_events
  add constraint education_security_visit_events_event_type_check
  check (event_type in (
    'registered', 'approval_requested', 'approved', 'rejected',
    'more_information', 'checked_in', 'checked_out', 'badge_issued',
    'badge_verified', 'badge_returned', 'incomplete_visit_closed', 'cancelled'
  ));

create or replace function public.education_security_issue_badge(
  p_org_id uuid,
  p_visit_id uuid,
  p_token_hash text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  visit_row public.education_security_visits%rowtype;
begin
  select * into visit_row
  from public.education_security_visits
  where org_id = p_org_id and id = p_visit_id
  for update;
  if not found then
    raise exception 'The visitor record was not found.' using errcode = 'P0002';
  end if;
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, visit_row.branch_id, 'education_security', 'edit') then
    raise exception 'Visitor badge access at this campus is required.' using errcode = '42501';
  end if;
  if visit_row.status <> 'checked_in'
    or p_token_hash is null
    or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'A badge can only be issued to a checked-in visitor.' using errcode = '22023';
  end if;

  update public.education_security_visits
  set badge_token_hash = p_token_hash, badge_returned = false, updated_at = now()
  where org_id = p_org_id and id = p_visit_id;

  insert into public.education_security_visit_events (
    org_id, branch_id, visit_id, event_type, previous_status, new_status, actor_id
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, 'badge_issued',
    visit_row.status, visit_row.status, v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_visitor_badge_issued',
    'education_security_visit', p_visit_id,
    jsonb_build_object('branch_id', visit_row.branch_id)
  );
  return true;
end;
$$;

create or replace function public.education_security_verify_badge(
  p_org_id uuid,
  p_visit_id uuid,
  p_token_hash text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  visit_row public.education_security_visits%rowtype;
begin
  if v_actor_id is null or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  select * into visit_row
  from public.education_security_visits
  where org_id = p_org_id and id = p_visit_id
  for update;
  if not found then
    return false;
  end if;
  if not public.education_can_access_branch(p_org_id, visit_row.branch_id, 'education_security', 'edit')
    or visit_row.status <> 'checked_in'
    or visit_row.badge_returned is true
    or visit_row.badge_token_hash is distinct from p_token_hash then
    return false;
  end if;

  insert into public.education_security_visit_events (
    org_id, branch_id, visit_id, event_type, previous_status, new_status, actor_id
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, 'badge_verified',
    visit_row.status, visit_row.status, v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_visitor_badge_verified',
    'education_security_visit', p_visit_id,
    jsonb_build_object('branch_id', visit_row.branch_id)
  );
  return true;
end;
$$;

revoke all on function public.education_security_issue_badge(uuid, uuid, text)
  from public, anon, authenticated;
revoke all on function public.education_security_verify_badge(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.education_security_issue_badge(uuid, uuid, text)
  to authenticated;
grant execute on function public.education_security_verify_badge(uuid, uuid, text)
  to authenticated;

commit;
