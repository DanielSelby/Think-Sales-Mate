begin;

create or replace function public.education_security_search_visits(
  p_org_id uuid,
  p_branch_ids uuid[],
  p_search text,
  p_limit integer,
  p_offset integer
) returns table (
  id uuid,
  branch_id uuid,
  visitor_id uuid,
  visitor_category text,
  visit_purpose text,
  host_name text,
  destination text,
  expected_arrival_at timestamptz,
  expected_departure_at timestamptz,
  status text,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  work_description text,
  work_area text,
  contractor_company text,
  visitor_first_name text,
  visitor_last_name text,
  visitor_reference text,
  total_count bigint
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_search text := nullif(btrim(p_search), '');
begin
  if v_actor_id is null
    or p_branch_ids is null
    or cardinality(p_branch_ids) = 0
    or p_limit is null
    or p_limit not between 1 and 100
    or p_offset is null
    or p_offset < 0
    or p_offset > 100000
    or char_length(coalesce(p_search, '')) > 100 then
    raise exception 'Visitor-history search parameters are invalid.' using errcode = '22023';
  end if;
  if exists (
    select 1
    from unnest(p_branch_ids) as requested(branch_id)
    where not coalesce(
      public.education_can_access_branch(p_org_id, requested.branch_id, 'education_security', 'view')
      or public.education_can_access_branch(p_org_id, requested.branch_id, 'education_security', 'edit')
      or public.education_can_access_branch(p_org_id, requested.branch_id, 'education_security', 'approve'),
      false
    )
  ) then
    raise exception 'Visitor-history access at every selected campus is required.' using errcode = '42501';
  end if;

  return query
  select
    visit.id,
    visit.branch_id,
    visit.visitor_id,
    visit.visitor_category,
    visit.visit_purpose,
    visit.host_name,
    visit.destination,
    visit.expected_arrival_at,
    visit.expected_departure_at,
    visit.status,
    visit.checked_in_at,
    visit.checked_out_at,
    visit.work_description,
    visit.work_area,
    visit.contractor_company,
    visitor.first_name,
    visitor.last_name,
    visitor.visitor_reference,
    count(*) over ()::bigint
  from public.education_security_visits visit
  join public.education_security_visitors visitor
    on visitor.org_id = visit.org_id and visitor.id = visit.visitor_id
  where visit.org_id = p_org_id
    and visit.branch_id = any(p_branch_ids)
    and (
      v_search is null
      or strpos(lower(visitor.first_name), lower(v_search)) > 0
      or strpos(lower(visitor.last_name), lower(v_search)) > 0
      or strpos(lower(visitor.visitor_reference), lower(v_search)) > 0
      or strpos(lower(visit.visit_purpose), lower(v_search)) > 0
      or strpos(lower(coalesce(visit.host_name, '')), lower(v_search)) > 0
      or strpos(lower(coalesce(visit.destination, '')), lower(v_search)) > 0
      or strpos(lower(coalesce(visit.contractor_company, '')), lower(v_search)) > 0
    )
  order by visit.expected_arrival_at desc, visit.id desc
  limit p_limit
  offset p_offset;
end;
$$;

revoke all on function public.education_security_search_visits(uuid, uuid[], text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.education_security_search_visits(uuid, uuid[], text, integer, integer)
  to authenticated;

commit;
