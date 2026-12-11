begin;

drop function if exists public.education_security_create_pickup_authorization(
  uuid, uuid, uuid, text, text, text, text, date, date, text
);

create or replace function public.education_security_create_pickup_authorization(
  p_org_id uuid,
  p_branch_id uuid,
  p_student_id uuid,
  p_authorized_person_name text,
  p_relationship_to_student text,
  p_contact_phone text,
  p_identification_reference_masked text,
  p_valid_from date,
  p_valid_until date,
  p_authorization_notes text,
  p_guardian_relationship_id uuid
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_authorization_id uuid;
  v_authorized_person_name text;
  v_relationship_to_student text;
  guardian_relationship public.education_student_guardians%rowtype;
  guardian_profile public.education_guardians%rowtype;
begin
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, p_branch_id, 'education_security', 'edit') then
    raise exception 'Pickup authorization access at this campus is required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.education_students student
    where student.org_id = p_org_id
      and student.branch_id = p_branch_id
      and student.id = p_student_id
  ) then
    raise exception 'The student was not found at this campus.' using errcode = 'P0002';
  end if;
  if char_length(coalesce(p_authorized_person_name, '')) > 200
    or char_length(coalesce(p_relationship_to_student, '')) > 80
    or (
      p_guardian_relationship_id is null
      and (
        char_length(btrim(coalesce(p_authorized_person_name, ''))) not between 1 and 200
        or char_length(btrim(coalesce(p_relationship_to_student, ''))) not between 1 and 80
      )
    )
    or char_length(coalesce(p_contact_phone, '')) > 40
    or nullif(btrim(p_identification_reference_masked), '') is null
    or p_identification_reference_masked !~ '^[xX*#•●0-9 -]+$'
    or p_identification_reference_masked !~ '[xX*#•●]'
    or char_length(regexp_replace(p_identification_reference_masked, '[^0-9]', '', 'g')) > 6
    or p_valid_from is null
    or (p_valid_until is not null and p_valid_until < p_valid_from)
    or char_length(coalesce(p_authorization_notes, '')) > 1000 then
    raise exception 'Pickup authorization details or masked ID reference are invalid.' using errcode = '22023';
  end if;

  if p_guardian_relationship_id is not null then
    select * into guardian_relationship
    from public.education_student_guardians
    where org_id = p_org_id
      and id = p_guardian_relationship_id
      and branch_id = p_branch_id
      and student_id = p_student_id
      and status = 'verified'
    for share;
    if not found then
      raise exception 'Choose a verified guardian relationship for this student.' using errcode = '22023';
    end if;

    select * into guardian_profile
    from public.education_guardians
    where org_id = p_org_id
      and id = guardian_relationship.guardian_id
      and status = 'active'
    for share;
    if not found then
      raise exception 'The selected guardian profile is unavailable.' using errcode = '22023';
    end if;
    v_authorized_person_name := concat_ws(' ', guardian_profile.first_name, guardian_profile.last_name);
    v_relationship_to_student := guardian_relationship.relationship;
  else
    v_authorized_person_name := btrim(p_authorized_person_name);
    v_relationship_to_student := btrim(p_relationship_to_student);
  end if;
  if char_length(btrim(v_authorized_person_name)) not between 1 and 200
    or char_length(btrim(v_relationship_to_student)) not between 1 and 80 then
    raise exception 'Pickup person details are invalid.' using errcode = '22023';
  end if;

  insert into public.education_security_pickup_authorizations (
    org_id, branch_id, student_id, guardian_relationship_id, authorized_person_name,
    relationship_to_student, contact_phone, identification_reference_masked,
    valid_from, valid_until, authorization_notes, authorized_by
  ) values (
    p_org_id, p_branch_id, p_student_id, p_guardian_relationship_id,
    btrim(v_authorized_person_name), btrim(v_relationship_to_student),
    nullif(btrim(p_contact_phone), ''), btrim(p_identification_reference_masked),
    p_valid_from, p_valid_until, nullif(btrim(p_authorization_notes), ''), v_actor_id
  ) returning id into v_authorization_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_pickup_authorization_created',
    'education_security_pickup_authorization', v_authorization_id,
    jsonb_build_object(
      'branch_id', p_branch_id,
      'student_id', p_student_id,
      'guardian_relationship_id', p_guardian_relationship_id
    )
  );
  return v_authorization_id;
end;
$$;

revoke all on function public.education_security_create_pickup_authorization(
  uuid, uuid, uuid, text, text, text, text, date, date, text, uuid
) from public, anon;
grant execute on function public.education_security_create_pickup_authorization(
  uuid, uuid, uuid, text, text, text, text, date, date, text, uuid
) to authenticated;

commit;
