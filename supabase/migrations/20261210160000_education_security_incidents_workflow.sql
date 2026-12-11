begin;

revoke insert, update on public.education_security_incidents from authenticated;
grant select on public.education_security_incidents to authenticated;

create or replace function public.education_security_report_incident(
  p_org_id uuid,
  p_branch_id uuid,
  p_category text,
  p_location text,
  p_occurred_at timestamptz,
  p_description text,
  p_immediate_action text,
  p_witness_information text,
  p_severity text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_incident_id uuid;
begin
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, p_branch_id, 'education_security', 'create') then
    raise exception 'Security incident reporting access at this campus is required.' using errcode = '42501';
  end if;
  if coalesce(p_category, '') not in (
      'unauthorized_entry', 'suspicious_activity', 'student_safety', 'missing_badge',
      'property_damage', 'theft', 'security_threat', 'unauthorized_pickup', 'vehicle', 'other'
    )
    or coalesce(p_severity, '') not in ('low', 'medium', 'high', 'critical')
    or p_occurred_at is null
    or char_length(coalesce(p_location, '')) > 200
    or char_length(btrim(coalesce(p_description, ''))) not between 1 and 5000
    or char_length(coalesce(p_immediate_action, '')) > 3000
    or char_length(coalesce(p_witness_information, '')) > 2000 then
    raise exception 'Security incident details are invalid.' using errcode = '22023';
  end if;

  insert into public.education_security_incidents (
    org_id, branch_id, category, location, occurred_at, reported_by,
    description, immediate_action, witness_information, severity, status
  ) values (
    p_org_id, p_branch_id, p_category, nullif(btrim(p_location), ''), p_occurred_at, v_actor_id,
    btrim(p_description), nullif(btrim(p_immediate_action), ''),
    nullif(btrim(p_witness_information), ''), p_severity, 'open'
  ) returning id into v_incident_id;

  insert into public.education_security_incident_history (
    org_id, branch_id, incident_id, event_type, previous_status, new_status, note, actor_id
  ) values (
    p_org_id, p_branch_id, v_incident_id, 'reported', null, 'open',
    'Incident report submitted.', v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_incident_reported',
    'education_security_incident', v_incident_id,
    jsonb_build_object('branch_id', p_branch_id, 'category', p_category, 'severity', p_severity)
  );
  return v_incident_id;
end;
$$;

create or replace function public.education_security_update_incident(
  p_org_id uuid,
  p_incident_id uuid,
  p_event_type text,
  p_note text,
  p_resolution_summary text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  incident_row public.education_security_incidents%rowtype;
  v_new_status text;
  v_assigned_investigator_id uuid;
begin
  select * into incident_row
  from public.education_security_incidents
  where org_id = p_org_id and id = p_incident_id
  for update;
  if not found then
    raise exception 'The security incident was not found.' using errcode = 'P0002';
  end if;
  if v_actor_id is null then
    raise exception 'Security incident access is required.' using errcode = '42501';
  end if;
  if p_event_type = 'closed' then
    if not public.education_can_access_branch(p_org_id, incident_row.branch_id, 'education_security', 'approve') then
      raise exception 'Incident closure approval at this campus is required.' using errcode = '42501';
    end if;
  elsif not public.education_can_access_branch(p_org_id, incident_row.branch_id, 'education_security', 'edit') then
    raise exception 'Incident investigation access at this campus is required.' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_note, ''))) not between 1 and 3000
    or char_length(coalesce(p_resolution_summary, '')) > 3000
    or (p_event_type = 'resolved' and char_length(btrim(coalesce(p_resolution_summary, ''))) < 3) then
    raise exception 'Incident investigation notes are invalid.' using errcode = '22023';
  end if;

  v_new_status := incident_row.status;
  v_assigned_investigator_id := incident_row.assigned_investigator_id;
  case p_event_type
    when 'reviewed' then
      if incident_row.status <> 'open' then
        raise exception 'Only an open incident can be moved into review.' using errcode = '22023';
      end if;
      v_new_status := 'under_review';
    when 'assigned' then
      if incident_row.status not in ('open', 'under_review', 'assigned', 'in_progress') then
        raise exception 'This incident cannot be assigned in its current state.' using errcode = '22023';
      end if;
      v_new_status := 'assigned';
      v_assigned_investigator_id := v_actor_id;
    when 'investigation_note' then
      if incident_row.status not in ('under_review', 'assigned', 'in_progress', 'escalated') then
        raise exception 'Investigation notes require an incident under active review.' using errcode = '22023';
      end if;
      if incident_row.status = 'assigned' then
        v_new_status := 'in_progress';
      end if;
    when 'escalated' then
      if incident_row.status not in ('open', 'under_review', 'assigned', 'in_progress') then
        raise exception 'This incident cannot be escalated in its current state.' using errcode = '22023';
      end if;
      v_new_status := 'escalated';
    when 'resolved' then
      if incident_row.status not in ('under_review', 'assigned', 'in_progress', 'escalated') then
        raise exception 'This incident cannot be resolved in its current state.' using errcode = '22023';
      end if;
      v_new_status := 'resolved';
    when 'closed' then
      if incident_row.status <> 'resolved' then
        raise exception 'Only a resolved incident can be closed.' using errcode = '22023';
      end if;
      v_new_status := 'closed';
    when others then
      raise exception 'The incident action is invalid.' using errcode = '22023';
  end case;

  update public.education_security_incidents
  set status = v_new_status,
      assigned_investigator_id = v_assigned_investigator_id,
      resolution_summary = case when p_event_type = 'resolved'
        then btrim(p_resolution_summary) else incident_row.resolution_summary end,
      resolved_at = case when p_event_type = 'resolved' then now() else incident_row.resolved_at end,
      closed_at = case when p_event_type = 'closed' then now() else incident_row.closed_at end,
      updated_at = now()
  where org_id = p_org_id and id = p_incident_id;

  insert into public.education_security_incident_history (
    org_id, branch_id, incident_id, event_type, previous_status, new_status, note, actor_id
  ) values (
    p_org_id, incident_row.branch_id, p_incident_id, p_event_type,
    incident_row.status, v_new_status, btrim(p_note), v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_incident_' || p_event_type,
    'education_security_incident', p_incident_id,
    jsonb_build_object('branch_id', incident_row.branch_id, 'previous_status', incident_row.status, 'new_status', v_new_status)
  );
  return true;
end;
$$;

revoke all on function public.education_security_report_incident(
  uuid, uuid, text, text, timestamptz, text, text, text, text
) from public, anon, authenticated;
revoke all on function public.education_security_update_incident(uuid, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.education_security_report_incident(
  uuid, uuid, text, text, timestamptz, text, text, text, text
) to authenticated;
grant execute on function public.education_security_update_incident(uuid, uuid, text, text, text)
  to authenticated;

commit;
