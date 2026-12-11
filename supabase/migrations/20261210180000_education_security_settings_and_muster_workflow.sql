begin;

revoke insert on public.education_security_settings from authenticated;
revoke insert on public.education_security_muster_events from authenticated;

drop policy if exists "education security settings scoped reads" on public.education_security_settings;
create policy "education security settings scoped reads"
  on public.education_security_settings for select to authenticated
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_security', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_security', 'create')
    or public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
  );
drop policy if exists "education security muster events scoped reads" on public.education_security_muster_events;
create policy "education security muster events scoped reads"
  on public.education_security_muster_events for select to authenticated
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_security', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
  );

create or replace function public.education_security_save_approval_setting(
  p_org_id uuid,
  p_branch_id uuid,
  p_visitor_category text,
  p_destination text,
  p_approval_required boolean
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_destination text := coalesce(nullif(btrim(p_destination), ''), '*');
begin
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, p_branch_id, 'education_security', 'edit') then
    raise exception 'Visitor approval settings edit permission at this campus is required.' using errcode = '42501';
  end if;
  if coalesce(p_visitor_category, '') not in (
      'parent_guardian', 'supplier', 'contractor', 'government_official',
      'inspector', 'alumni', 'job_applicant', 'general', 'other'
    )
    or char_length(v_destination) > 200
    or p_approval_required is null then
    raise exception 'Visitor approval setting details are invalid.' using errcode = '22023';
  end if;

  insert into public.education_security_settings (
    org_id, branch_id, visitor_category, destination, approval_required, updated_by, updated_at
  ) values (
    p_org_id, p_branch_id, p_visitor_category, v_destination, p_approval_required, v_actor_id, now()
  )
  on conflict (org_id, branch_id, visitor_category, destination)
  do update set
    approval_required = excluded.approval_required,
    updated_by = excluded.updated_by,
    updated_at = excluded.updated_at;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_visitor_approval_setting_updated',
    'education_security_settings', null,
    jsonb_build_object(
      'branch_id', p_branch_id,
      'visitor_category', p_visitor_category,
      'destination', v_destination,
      'approval_required', p_approval_required
    )
  );
  return true;
end;
$$;

create or replace function public.education_security_record_muster(
  p_org_id uuid,
  p_visit_id uuid,
  p_muster_status text,
  p_muster_location text,
  p_notes text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  visit_row public.education_security_visits%rowtype;
  v_event_id uuid;
begin
  select * into visit_row
  from public.education_security_visits
  where org_id = p_org_id and id = p_visit_id
  for update;
  if not found or visit_row.status <> 'checked_in' then
    raise exception 'Muster status can only be recorded for a visitor currently checked in.' using errcode = 'P0002';
  end if;
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, visit_row.branch_id, 'education_security', 'edit') then
    raise exception 'Muster accountability edit permission at this campus is required.' using errcode = '42501';
  end if;
  if coalesce(p_muster_status, '') not in ('accounted_for', 'unaccounted_for', 'not_applicable')
    or char_length(coalesce(p_muster_location, '')) > 200
    or char_length(btrim(coalesce(p_notes, ''))) not between 1 and 1000 then
    raise exception 'Muster status, location, or note is invalid.' using errcode = '22023';
  end if;

  insert into public.education_security_muster_events (
    org_id, branch_id, visit_id, muster_status, muster_location, recorded_by, notes
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, p_muster_status,
    nullif(btrim(p_muster_location), ''), v_actor_id, btrim(p_notes)
  ) returning id into v_event_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_muster_status_recorded',
    'education_security_muster_event', v_event_id,
    jsonb_build_object('branch_id', visit_row.branch_id, 'visit_id', p_visit_id, 'muster_status', p_muster_status)
  );
  return v_event_id;
end;
$$;

revoke all on function public.education_security_save_approval_setting(uuid, uuid, text, text, boolean)
  from public, anon, authenticated;
revoke all on function public.education_security_record_muster(uuid, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.education_security_save_approval_setting(uuid, uuid, text, text, boolean)
  to authenticated;
grant execute on function public.education_security_record_muster(uuid, uuid, text, text, text)
  to authenticated;

commit;
