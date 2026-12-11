begin;

create or replace function public.education_security_cancel_visit(
  p_org_id uuid,
  p_visit_id uuid,
  p_reason text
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
    raise exception 'Visitor cancellation access at this campus is required.' using errcode = '42501';
  end if;
  if visit_row.status not in ('expected', 'pending_approval', 'approved')
    or char_length(btrim(coalesce(p_reason, ''))) not between 3 and 1000 then
    raise exception 'Only a not-yet-started visit can be cancelled, and a reason is required.' using errcode = '22023';
  end if;

  update public.education_security_visits
  set status = 'cancelled', updated_at = now()
  where org_id = p_org_id and id = p_visit_id;

  insert into public.education_security_visit_events (
    org_id, branch_id, visit_id, event_type, previous_status, new_status, details, actor_id
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, 'cancelled', visit_row.status, 'cancelled',
    jsonb_build_object('reason', btrim(p_reason)), v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_visitor_cancelled',
    'education_security_visit', p_visit_id,
    jsonb_build_object('branch_id', visit_row.branch_id, 'previous_status', visit_row.status)
  );
  return true;
end;
$$;

revoke all on function public.education_security_cancel_visit(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.education_security_cancel_visit(uuid, uuid, text)
  to authenticated;

commit;
