begin;

revoke insert, update on public.education_security_restrictions from authenticated;
grant select on public.education_security_restrictions to authenticated;

drop policy if exists "education security restrictions restricted reads" on public.education_security_restrictions;
create policy "education security restrictions restricted reads"
  on public.education_security_restrictions for select to authenticated
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'edit')
  );
drop policy if exists "education security restriction history restricted reads" on public.education_security_restriction_history;
create policy "education security restriction history restricted reads"
  on public.education_security_restriction_history for select to authenticated
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'edit')
  );

create or replace function public.education_security_create_restriction(
  p_org_id uuid,
  p_branch_id uuid,
  p_person_name text,
  p_identification_reference_masked text,
  p_authorized_classification text,
  p_effective_on date,
  p_review_on date,
  p_decision_note text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_restriction_id uuid;
begin
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, p_branch_id, 'education_security_restricted', 'create') then
    raise exception 'Restricted-access record creation permission at this campus is required.' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_person_name, ''))) not between 1 and 200
    or char_length(coalesce(p_identification_reference_masked, '')) > 40
    or (
      nullif(btrim(p_identification_reference_masked), '') is not null
      and (
        p_identification_reference_masked !~ '^[xX*#•●0-9 -]+$'
        or p_identification_reference_masked !~ '[xX*#•●]'
        or char_length(regexp_replace(p_identification_reference_masked, '[^0-9]', '', 'g')) > 6
      )
    )
    or char_length(btrim(coalesce(p_authorized_classification, ''))) not between 1 and 500
    or p_effective_on is null
    or p_review_on is null
    or p_effective_on > current_date
    or p_review_on < current_date
    or p_review_on < p_effective_on
    or char_length(btrim(coalesce(p_decision_note, ''))) not between 1 and 2000 then
    raise exception 'Restricted-access record details or review dates are invalid.' using errcode = '22023';
  end if;

  insert into public.education_security_restrictions (
    org_id, branch_id, person_name, identification_reference_masked,
    authorized_classification, effective_on, review_on, status,
    decision_maker_id, decision_note
  ) values (
    p_org_id, p_branch_id, btrim(p_person_name),
    nullif(btrim(p_identification_reference_masked), ''),
    btrim(p_authorized_classification), p_effective_on, p_review_on, 'active',
    v_actor_id, btrim(p_decision_note)
  ) returning id into v_restriction_id;

  insert into public.education_security_restriction_history (
    org_id, branch_id, restriction_id, event_type, note, actor_id
  ) values (
    p_org_id, p_branch_id, v_restriction_id, 'created', btrim(p_decision_note), v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_restriction_created',
    'education_security_restriction', v_restriction_id,
    jsonb_build_object('branch_id', p_branch_id, 'review_on', p_review_on)
  );
  return v_restriction_id;
end;
$$;

create or replace function public.education_security_update_restriction(
  p_org_id uuid,
  p_restriction_id uuid,
  p_event_type text,
  p_note text,
  p_review_on date
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  restriction_row public.education_security_restrictions%rowtype;
  v_new_status text;
  v_new_review_on date;
begin
  select * into restriction_row
  from public.education_security_restrictions
  where org_id = p_org_id and id = p_restriction_id
  for update;
  if not found then
    raise exception 'The restricted-access record was not found.' using errcode = 'P0002';
  end if;
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, restriction_row.branch_id, 'education_security_restricted', 'edit') then
    raise exception 'Restricted-access record management permission at this campus is required.' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_note, ''))) not between 1 and 2000 then
    raise exception 'A review note is required.' using errcode = '22023';
  end if;

  v_new_status := restriction_row.status;
  v_new_review_on := restriction_row.review_on;
  case p_event_type
    when 'reviewed' then
      if restriction_row.status <> 'active' then
        raise exception 'Only an active restriction can be moved into review.' using errcode = '22023';
      end if;
      v_new_status := 'under_review';
    when 'renewed' then
      if restriction_row.status not in ('active', 'under_review')
        or p_review_on is null
        or p_review_on <= restriction_row.review_on
        or p_review_on < current_date then
        raise exception 'The restriction can only be renewed with a later review date.' using errcode = '22023';
      end if;
      v_new_status := 'active';
      v_new_review_on := p_review_on;
    when 'revoked' then
      if restriction_row.status not in ('active', 'under_review') then
        raise exception 'Only an active restriction can be revoked.' using errcode = '22023';
      end if;
      v_new_status := 'revoked';
    when 'expired' then
      if restriction_row.status not in ('active', 'under_review')
        or restriction_row.review_on >= current_date then
        raise exception 'Only an overdue restriction can be marked expired.' using errcode = '22023';
      end if;
      v_new_status := 'expired';
    when others then
      raise exception 'The restricted-access action is invalid.' using errcode = '22023';
  end case;

  update public.education_security_restrictions
  set status = v_new_status,
      review_on = v_new_review_on,
      revoked_by = case when p_event_type = 'revoked' then v_actor_id else restriction_row.revoked_by end,
      revoked_at = case when p_event_type = 'revoked' then now() else restriction_row.revoked_at end,
      updated_at = now()
  where org_id = p_org_id and id = p_restriction_id;

  insert into public.education_security_restriction_history (
    org_id, branch_id, restriction_id, event_type, note, actor_id
  ) values (
    p_org_id, restriction_row.branch_id, p_restriction_id, p_event_type, btrim(p_note), v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_restriction_' || p_event_type,
    'education_security_restriction', p_restriction_id,
    jsonb_build_object('branch_id', restriction_row.branch_id, 'previous_status', restriction_row.status, 'new_status', v_new_status)
  );
  return true;
end;
$$;

revoke all on function public.education_security_create_restriction(
  uuid, uuid, text, text, text, date, date, text
) from public, anon, authenticated;
revoke all on function public.education_security_update_restriction(uuid, uuid, text, text, date)
  from public, anon, authenticated;
grant execute on function public.education_security_create_restriction(
  uuid, uuid, text, text, text, date, date, text
) to authenticated;
grant execute on function public.education_security_update_restriction(uuid, uuid, text, text, date)
  to authenticated;

commit;
