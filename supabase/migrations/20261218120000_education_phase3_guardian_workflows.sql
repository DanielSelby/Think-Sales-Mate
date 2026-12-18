begin;

grant select on public.education_support_requests to authenticated;
grant select on public.education_support_responses to authenticated;

create policy "education support requests guardian reads"
  on public.education_support_requests for select to authenticated
  using (
    requester_user_id = auth.uid()
    or public.education_can_access_branch(org_id, branch_id, 'education_support', 'view')
  );

create policy "education support responses guardian reads"
  on public.education_support_responses for select to authenticated
  using (
    not is_internal
    and exists (
      select 1
      from public.education_support_requests request
      where request.org_id = education_support_responses.org_id
        and request.id = education_support_responses.request_id
        and (
          request.requester_user_id = auth.uid()
          or public.education_can_access_branch(request.org_id, request.branch_id, 'education_support', 'view')
        )
    )
  );

create or replace function public.education_get_guardian_support_requests()
returns table (
  id uuid,
  org_id uuid,
  branch_id uuid,
  student_id uuid,
  request_kind text,
  category text,
  priority text,
  subject text,
  description text,
  status text,
  resolution_note text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select request.id, request.org_id, request.branch_id, request.student_id,
         request.request_kind, request.category, request.priority, request.subject,
         request.description, request.status, request.resolution_note,
         request.created_at, request.updated_at
  from public.education_support_requests request
  where request.requester_user_id = auth.uid()
    and exists (
      select 1
      from public.education_guardians guardian
      where guardian.org_id = request.org_id
        and guardian.user_id = auth.uid()
        and guardian.status = 'active'
    )
  order by request.created_at desc;
$$;

revoke all on function public.education_get_guardian_support_requests() from public, anon;
grant execute on function public.education_get_guardian_support_requests() to authenticated;

create or replace function public.education_guardian_record_student_consent(
  p_org_id uuid,
  p_student_id uuid,
  p_consent_type text,
  p_disclosure_version text,
  p_decision text,
  p_signer_name text,
  p_signer_relationship text,
  p_evidence_note text default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  guardian_row public.education_guardians%rowtype;
  student_row public.education_students%rowtype;
  event_id uuid;
begin
  if auth.uid() is null
    or p_consent_type is null or p_consent_type !~ '^[a-z0-9][a-z0-9._-]{0,79}$'
    or p_disclosure_version is null or char_length(btrim(p_disclosure_version)) not between 1 and 120
    or p_decision not in ('granted', 'denied', 'withdrawn')
    or p_signer_name is null or char_length(btrim(p_signer_name)) not between 1 and 150
    or p_signer_relationship is null or char_length(btrim(p_signer_relationship)) not between 1 and 80
    or char_length(coalesce(p_evidence_note, '')) > 500 then
    raise exception 'Guardian consent details are invalid.' using errcode = '22023';
  end if;

  select guardian.* into guardian_row
  from public.education_guardians guardian
  where guardian.org_id = p_org_id
    and guardian.user_id = auth.uid()
    and guardian.status = 'active'
  limit 1;
  if not found then
    raise exception 'The guardian account was not found.' using errcode = '42501';
  end if;

  select student.* into student_row
  from public.education_students student
  join public.education_student_guardians relationship
    on relationship.org_id = student.org_id
    and relationship.branch_id = student.branch_id
    and relationship.student_id = student.id
    and relationship.guardian_id = guardian_row.id
    and relationship.status = 'verified'
  where student.org_id = p_org_id
    and student.id = p_student_id
    and student.status = 'active'
  limit 1;
  if not found then
    raise exception 'The guardian is not authorized for this student.' using errcode = '42501';
  end if;

  if p_decision = 'withdrawn' then
    if not exists (
      select 1
      from public.education_student_consent_events event
      where event.org_id = p_org_id
        and event.student_id = p_student_id
        and event.consent_type = p_consent_type
        and event.decision = 'granted'
    ) then
      raise exception 'Only active granted consent can be withdrawn.' using errcode = '22023';
    end if;
  end if;

  insert into public.education_student_consent_events (
    org_id, branch_id, student_id, consent_type, disclosure_version,
    decision, signer_name, signer_relationship, evidence_note, recorded_by
  ) values (
    p_org_id, student_row.branch_id, p_student_id, btrim(p_consent_type),
    btrim(p_disclosure_version), p_decision, btrim(p_signer_name),
    btrim(p_signer_relationship), nullif(btrim(p_evidence_note), ''), auth.uid()
  ) returning id into event_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_guardian_student_consent_' || p_decision,
    'education_student_consent_event', event_id,
    jsonb_build_object('student_id', p_student_id, 'consent_type', p_consent_type)
  );
  return event_id;
end;
$$;

revoke all on function public.education_guardian_record_student_consent(uuid, uuid, text, text, text, text, text, text) from public, anon;
grant execute on function public.education_guardian_record_student_consent(uuid, uuid, text, text, text, text, text, text) to authenticated;

create or replace function public.education_get_guardian_transport(p_student_id uuid)
returns table (
  org_id uuid,
  branch_id uuid,
  route_id uuid,
  route_name text,
  pickup_stop text,
  dropoff_stop text,
  starts_on date,
  ends_on date,
  status text,
  driver_name text,
  driver_phone text,
  vehicle_registration text,
  vehicle_make_model text
)
language sql
security definer
set search_path = public
stable
as $$
  select assignment.org_id,
         assignment.branch_id,
         route.id,
         route.name,
         assignment.pickup_stop,
         assignment.dropoff_stop,
         assignment.starts_on,
         assignment.ends_on,
         assignment.status,
         route.driver_name,
         route.driver_phone,
         vehicle.registration_number,
         vehicle.make_model
  from public.education_transport_assignments assignment
  join public.education_transport_routes route
    on route.org_id = assignment.org_id
    and route.branch_id = assignment.branch_id
    and route.id = assignment.route_id
  join public.education_transport_vehicles vehicle
    on vehicle.org_id = route.org_id
    and vehicle.branch_id = route.branch_id
    and vehicle.id = route.vehicle_id
  join public.education_student_guardians relationship
    on relationship.org_id = assignment.org_id
    and relationship.branch_id = assignment.branch_id
    and relationship.student_id = assignment.student_id
    and relationship.status = 'verified'
  join public.education_guardians guardian
    on guardian.org_id = relationship.org_id
    and guardian.id = relationship.guardian_id
    and guardian.user_id = auth.uid()
    and guardian.status = 'active'
  join public.organizations organization
    on organization.id = assignment.org_id
    and organization.registration_status = 'approved'
  where assignment.student_id = p_student_id
    and assignment.status = 'active'
    and public.has_product_access(assignment.org_id, 'think-education', false)
  limit 1;
$$;

revoke all on function public.education_get_guardian_transport(uuid) from public, anon;
grant execute on function public.education_get_guardian_transport(uuid) to authenticated;

create or replace function public.education_guardian_submit_support_request(
  p_org_id uuid,
  p_student_id uuid,
  p_category text,
  p_subject text,
  p_description text,
  p_requester_name text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  guardian_row public.education_guardians%rowtype;
  student_row public.education_students%rowtype;
  request_id uuid;
begin
  if auth.uid() is null
    or p_category is null or p_category not in (
      'absence', 'leave_request', 'excursion_consent',
      'transport_change', 'medical_update', 'consent', 'other'
    )
    or char_length(btrim(coalesce(p_subject, ''))) not between 3 and 160
    or char_length(btrim(coalesce(p_description, ''))) not between 3 and 5000
    or char_length(btrim(coalesce(p_requester_name, ''))) not between 1 and 160 then
    raise exception 'Guardian workflow request details are invalid.' using errcode = '22023';
  end if;

  select guardian.* into guardian_row
  from public.education_guardians guardian
  where guardian.org_id = p_org_id
    and guardian.user_id = auth.uid()
    and guardian.status = 'active'
  limit 1;
  if not found then
    raise exception 'The guardian account was not found.' using errcode = '42501';
  end if;

  select student.* into student_row
  from public.education_students student
  join public.education_student_guardians relationship
    on relationship.org_id = student.org_id
    and relationship.branch_id = student.branch_id
    and relationship.student_id = student.id
    and relationship.guardian_id = guardian_row.id
    and relationship.status = 'verified'
  where student.org_id = p_org_id
    and student.id = p_student_id
    and student.status = 'active'
  limit 1;
  if not found then
    raise exception 'The guardian is not authorized for this student.' using errcode = '42501';
  end if;

  insert into public.education_support_requests (
    org_id, branch_id, student_id, requester_user_id, requester_name,
    request_kind, category, priority, subject, description, status,
    created_by, updated_at
  ) values (
    p_org_id, student_row.branch_id, p_student_id, auth.uid(), btrim(p_requester_name),
    'helpdesk', btrim(p_category), 'normal', btrim(p_subject), btrim(p_description),
    'open', auth.uid(), now()
  ) returning id into request_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_guardian_workflow_request_created',
    'education_support_request', request_id,
    jsonb_build_object('student_id', p_student_id, 'category', p_category)
  );
  return request_id;
end;
$$;

revoke all on function public.education_guardian_submit_support_request(uuid, uuid, text, text, text, text) from public, anon;
grant execute on function public.education_guardian_submit_support_request(uuid, uuid, text, text, text, text) to authenticated;

commit;
