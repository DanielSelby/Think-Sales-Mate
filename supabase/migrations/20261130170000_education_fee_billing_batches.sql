begin;

create table if not exists public.education_fee_service_selections (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  student_id uuid not null,
  structure_item_id uuid not null,
  is_selected boolean not null default true,
  selected_by uuid references auth.users(id) on delete set null default auth.uid(),
  selected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, student_id, structure_item_id),
  foreign key (org_id, student_id)
    references public.education_students(org_id, id) on delete restrict,
  foreign key (org_id, structure_item_id)
    references public.education_fee_structure_items(org_id, id) on delete restrict
);

create table if not exists public.education_fee_concessions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  student_id uuid not null,
  fee_category_id uuid,
  structure_item_id uuid,
  discount_type text not null check (discount_type in ('fixed', 'percentage')),
  discount_value numeric(12, 2) not null check (discount_value > 0),
  effective_start date not null,
  effective_end date,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  status text not null default 'pending_approval'
    check (status in ('pending_approval', 'approved', 'rejected', 'cancelled')),
  review_note text check (review_note is null or char_length(review_note) <= 500),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  approved_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict,
  foreign key (org_id, branch_id, student_id)
    references public.education_students(org_id, branch_id, id) on delete restrict,
  foreign key (org_id, fee_category_id)
    references public.education_fee_categories(org_id, id) on delete restrict,
  foreign key (org_id, structure_item_id)
    references public.education_fee_structure_items(org_id, id) on delete restrict,
  check (effective_end is null or effective_end >= effective_start),
  check (discount_type <> 'percentage' or discount_value <= 100),
  check (
    (status = 'pending_approval' and approved_by is null and reviewed_at is null)
    or (status = 'rejected' and approved_by is null and reviewed_at is not null)
    or (status in ('approved', 'cancelled') and approved_by is not null and reviewed_at is not null)
  )
);

create index if not exists education_fee_concessions_student_idx
  on public.education_fee_concessions (org_id, branch_id, student_id, status, effective_start, effective_end);

create table if not exists public.education_fee_enrollment_billing_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  enrollment_id uuid not null,
  branch_id uuid not null,
  student_id uuid not null,
  class_id uuid not null,
  academic_year_id uuid not null,
  structure_id uuid not null,
  status text not null default 'pending'
    check (status in ('pending', 'previewed', 'completed')),
  preview_batch_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, enrollment_id, structure_id),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict,
  foreign key (org_id, branch_id, student_id)
    references public.education_students(org_id, branch_id, id) on delete restrict,
  foreign key (org_id, branch_id, class_id)
    references public.education_classes(org_id, branch_id, id) on delete restrict,
  foreign key (org_id, academic_year_id)
    references public.education_academic_years(org_id, id) on delete restrict,
  foreign key (org_id, structure_id)
    references public.education_fee_structures(org_id, id) on delete restrict,
  foreign key (org_id, enrollment_id)
    references public.education_student_enrollments(org_id, id) on delete restrict
);

create table if not exists public.education_fee_billing_batches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  request_key uuid not null,
  branch_id uuid not null,
  class_id uuid not null,
  academic_year_id uuid not null,
  term_id uuid,
  structure_id uuid not null,
  student_id uuid,
  source_enrollment_request_id uuid,
  billing_frequency text not null
    check (billing_frequency in ('once_off', 'per_term', 'per_semester', 'per_academic_year', 'monthly', 'weekly', 'custom')),
  billing_period_key text not null check (char_length(billing_period_key) between 1 and 100),
  period_starts_on date not null,
  period_ends_on date not null,
  status text not null default 'previewed'
    check (status in ('previewed', 'approved', 'rejected', 'posted', 'cancelled')),
  ready_count integer not null default 0 check (ready_count >= 0),
  excluded_count integer not null default 0 check (excluded_count >= 0),
  gross_total numeric(14, 2) not null default 0 check (gross_total >= 0),
  discount_total numeric(14, 2) not null default 0 check (discount_total >= 0),
  net_total numeric(14, 2) not null default 0 check (net_total >= 0),
  review_note text check (review_note is null or char_length(review_note) <= 500),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  posted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, request_key),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict,
  foreign key (org_id, branch_id, class_id)
    references public.education_classes(org_id, branch_id, id) on delete restrict,
  foreign key (org_id, academic_year_id)
    references public.education_academic_years(org_id, id) on delete restrict,
  foreign key (org_id, term_id)
    references public.education_academic_terms(org_id, id) on delete restrict,
  foreign key (org_id, structure_id)
    references public.education_fee_structures(org_id, id) on delete restrict,
  foreign key (org_id, student_id)
    references public.education_students(org_id, id) on delete restrict,
  foreign key (org_id, source_enrollment_request_id)
    references public.education_fee_enrollment_billing_requests(org_id, id) on delete restrict,
  check (period_ends_on >= period_starts_on),
  check (
    (status in ('previewed', 'rejected') and approved_by is null and approved_at is null and posted_at is null)
    or (status = 'approved' and approved_by is not null and approved_at is not null and posted_at is null)
    or (status in ('posted', 'cancelled') and approved_by is not null and approved_at is not null)
  )
);

create index if not exists education_fee_billing_batches_branch_idx
  on public.education_fee_billing_batches (org_id, branch_id, created_at desc);
create index if not exists education_fee_billing_batches_structure_period_idx
  on public.education_fee_billing_batches (org_id, structure_id, billing_period_key, status);

alter table public.education_fee_enrollment_billing_requests
  add constraint education_fee_enrollment_billing_requests_batch_fk
  foreign key (org_id, preview_batch_id)
  references public.education_fee_billing_batches(org_id, id) on delete restrict;

create table if not exists public.education_fee_billing_batch_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  batch_id uuid not null,
  student_id uuid not null,
  structure_item_id uuid not null,
  concession_id uuid,
  charge_id uuid,
  item_status text not null check (item_status in ('ready', 'excluded', 'already_billed', 'posted')),
  exclusion_reason text check (exclusion_reason is null or char_length(exclusion_reason) <= 120),
  original_amount numeric(12, 2) not null check (original_amount >= 0),
  proration_factor numeric(9, 6) not null check (proration_factor between 0 and 1),
  gross_amount numeric(12, 2) not null check (gross_amount >= 0),
  discount_amount numeric(12, 2) not null check (discount_amount >= 0 and discount_amount <= gross_amount),
  net_amount numeric(12, 2) not null check (net_amount >= 0 and net_amount = gross_amount - discount_amount),
  due_on date,
  invoice_snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(invoice_snapshot) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, batch_id, student_id, structure_item_id),
  foreign key (org_id, batch_id)
    references public.education_fee_billing_batches(org_id, id) on delete cascade,
  foreign key (org_id, student_id)
    references public.education_students(org_id, id) on delete restrict,
  foreign key (org_id, structure_item_id)
    references public.education_fee_structure_items(org_id, id) on delete restrict,
  foreign key (org_id, concession_id)
    references public.education_fee_concessions(org_id, id) on delete restrict,
  foreign key (org_id, charge_id)
    references public.education_fee_charges(org_id, id) on delete restrict
);

create index if not exists education_fee_billing_batch_items_batch_idx
  on public.education_fee_billing_batch_items (org_id, batch_id, item_status);

alter table public.education_fee_service_selections enable row level security;
alter table public.education_fee_concessions enable row level security;
alter table public.education_fee_enrollment_billing_requests enable row level security;
alter table public.education_fee_billing_batches enable row level security;
alter table public.education_fee_billing_batch_items enable row level security;

create policy "education fee service selections read"
  on public.education_fee_service_selections for select
  using (
    exists (
      select 1
      from public.education_fee_structure_items item
      join public.education_fee_structures structure
        on structure.org_id = item.org_id and structure.id = item.structure_id
      where item.org_id = education_fee_service_selections.org_id
        and item.id = education_fee_service_selections.structure_item_id
        and public.education_can_access_branch(structure.org_id, structure.branch_id, 'education_finance', 'view')
    )
  );
create policy "education fee concessions read"
  on public.education_fee_concessions for select
  using (public.education_can_access_branch(org_id, branch_id, 'education_finance', 'view'));
create policy "education fee enrollment billing requests read"
  on public.education_fee_enrollment_billing_requests for select
  using (public.education_can_access_branch(org_id, branch_id, 'education_finance', 'view'));
create policy "education fee billing batches read"
  on public.education_fee_billing_batches for select
  using (public.education_can_access_branch(org_id, branch_id, 'education_finance', 'view'));
create policy "education fee billing batch items read"
  on public.education_fee_billing_batch_items for select
  using (
    exists (
      select 1 from public.education_fee_billing_batches batch
      where batch.org_id = education_fee_billing_batch_items.org_id
        and batch.id = education_fee_billing_batch_items.batch_id
        and public.education_can_access_branch(batch.org_id, batch.branch_id, 'education_finance', 'view')
    )
  );

grant select on public.education_fee_service_selections, public.education_fee_concessions,
  public.education_fee_enrollment_billing_requests, public.education_fee_billing_batches,
  public.education_fee_billing_batch_items to authenticated;
revoke insert, update, delete on public.education_fee_service_selections,
  public.education_fee_concessions, public.education_fee_enrollment_billing_requests,
  public.education_fee_billing_batches,
  public.education_fee_billing_batch_items from authenticated;
revoke all on public.education_fee_service_selections, public.education_fee_concessions,
  public.education_fee_enrollment_billing_requests, public.education_fee_billing_batches,
  public.education_fee_billing_batch_items from anon;

create or replace function public.education_queue_enrollment_fee_billing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status <> 'active' then return new; end if;
  insert into public.education_fee_enrollment_billing_requests (
    org_id, enrollment_id, branch_id, student_id, class_id, academic_year_id, structure_id
  )
  select new.org_id, new.id, new.branch_id, new.student_id, new.class_id,
    new.academic_year_id, structure.id
  from public.education_fee_structures structure
  join public.education_academic_years academic_year
    on academic_year.org_id = structure.org_id and academic_year.id = structure.academic_year_id
  where structure.org_id = new.org_id
    and structure.branch_id = new.branch_id
    and structure.class_id = new.class_id
    and structure.academic_year_id = new.academic_year_id
    and structure.status = 'published'
    and structure.effective_start <= academic_year.ends_on
    and coalesce(structure.effective_end, academic_year.ends_on) >= academic_year.starts_on
  on conflict (org_id, enrollment_id, structure_id) do nothing;
  return new;
end;
$$;

drop trigger if exists education_student_enrollment_fee_billing_queue on public.education_student_enrollments;
create trigger education_student_enrollment_fee_billing_queue
  after insert or update of status, branch_id, class_id, academic_year_id
  on public.education_student_enrollments
  for each row execute function public.education_queue_enrollment_fee_billing();
revoke all on function public.education_queue_enrollment_fee_billing() from public, anon, authenticated;

create or replace function public.education_queue_published_structure_billing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status <> 'published' or old.status = 'published' then return new; end if;
  insert into public.education_fee_enrollment_billing_requests (
    org_id, enrollment_id, branch_id, student_id, class_id, academic_year_id, structure_id
  )
  select enrollment.org_id, enrollment.id, enrollment.branch_id, enrollment.student_id,
    enrollment.class_id, enrollment.academic_year_id, new.id
  from public.education_student_enrollments enrollment
  join public.education_students student
    on student.org_id = enrollment.org_id and student.id = enrollment.student_id
  where enrollment.org_id = new.org_id
    and enrollment.branch_id = new.branch_id
    and enrollment.class_id = new.class_id
    and enrollment.academic_year_id = new.academic_year_id
    and enrollment.status = 'active'
    and student.status = 'active'
  on conflict (org_id, enrollment_id, structure_id) do nothing;
  return new;
end;
$$;

drop trigger if exists education_fee_structure_enrollment_billing_queue on public.education_fee_structures;
create trigger education_fee_structure_enrollment_billing_queue
  after update of status on public.education_fee_structures
  for each row execute function public.education_queue_published_structure_billing();
revoke all on function public.education_queue_published_structure_billing() from public, anon, authenticated;

create or replace function public.education_fee_student_matches_rule(
  p_rule jsonb,
  p_student_id uuid,
  p_student_gender text,
  p_class_id uuid
) returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  rule_key text;
  allowed_gender jsonb;
  allowed_students jsonb;
  allowed_classes jsonb;
begin
  if jsonb_typeof(p_rule) <> 'object' then return false; end if;
  for rule_key in select jsonb_object_keys(p_rule)
  loop
    if rule_key not in ('student_ids', 'gender', 'class_ids') then
      return false;
    end if;
  end loop;
  if p_rule ? 'student_ids' then
    allowed_students := p_rule -> 'student_ids';
    if jsonb_typeof(allowed_students) <> 'array'
      or not allowed_students ? p_student_id::text then
      return false;
    end if;
  end if;
  if p_rule ? 'class_ids' then
    allowed_classes := p_rule -> 'class_ids';
    if jsonb_typeof(allowed_classes) <> 'array'
      or not allowed_classes ? p_class_id::text then
      return false;
    end if;
  end if;
  if p_rule ? 'gender' then
    allowed_gender := p_rule -> 'gender';
    if jsonb_typeof(allowed_gender) = 'string' then
      if lower(allowed_gender #>> '{}') <> lower(coalesce(p_student_gender, '')) then
        return false;
      end if;
    elsif jsonb_typeof(allowed_gender) = 'array' then
      if not exists (
        select 1 from jsonb_array_elements_text(allowed_gender) as genders(value)
        where lower(genders.value) = lower(coalesce(p_student_gender, ''))
      ) then
        return false;
      end if;
    else
      return false;
    end if;
  end if;
  return true;
end;
$$;

revoke all on function public.education_fee_student_matches_rule(jsonb, uuid, text, uuid)
  from public, anon, authenticated;

create or replace function public.education_fee_service_selection_save(
  p_org_id uuid,
  p_structure_item_id uuid,
  p_student_id uuid,
  p_is_selected boolean
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  item_row public.education_fee_structure_items%rowtype;
  structure_row public.education_fee_structures%rowtype;
  student_row public.education_students%rowtype;
begin
  if auth.uid() is null or p_org_id is null or p_structure_item_id is null
    or p_student_id is null or p_is_selected is null then
    raise exception 'Optional fee selection details are invalid.' using errcode = '22023';
  end if;
  select item.* into item_row
  from public.education_fee_structure_items
  where org_id = p_org_id and id = p_structure_item_id;
  if not found or item_row.fee_type <> 'optional' or not item_row.is_active then
    raise exception 'The selected fee item is not an active optional service.' using errcode = '22023';
  end if;
  select * into structure_row
  from public.education_fee_structures
  where org_id = p_org_id and id = item_row.structure_id;
  select * into student_row
  from public.education_students
  where org_id = p_org_id and id = p_student_id;
  if not found or student_row.branch_id <> structure_row.branch_id or student_row.status <> 'active'
    or not exists (
      select 1 from public.education_student_enrollments enrollment
      where enrollment.org_id = p_org_id and enrollment.student_id = p_student_id
        and enrollment.class_id = structure_row.class_id
        and enrollment.academic_year_id = structure_row.academic_year_id
        and enrollment.status = 'active'
    ) then
    raise exception 'Optional fee selections require an active student enrolled in the fee structure class.'
      using errcode = '22023';
  end if;
  if not public.education_can_access_branch(p_org_id, structure_row.branch_id, 'education_finance', 'edit') then
    raise exception 'You are not authorized to change optional fee selections at this campus.'
      using errcode = '42501';
  end if;
  if structure_row.status <> 'published' then
    raise exception 'Optional services can only be selected for a published fee structure.'
      using errcode = '22023';
  end if;

  insert into public.education_fee_service_selections (
    org_id, student_id, structure_item_id, is_selected, selected_by, selected_at, updated_at
  ) values (
    p_org_id, p_student_id, p_structure_item_id, p_is_selected, auth.uid(), now(), now()
  )
  on conflict (org_id, student_id, structure_item_id)
  do update set is_selected = excluded.is_selected,
    selected_by = excluded.selected_by, selected_at = now(), updated_at = now();
  return true;
end;
$$;

revoke all on function public.education_fee_service_selection_save(uuid, uuid, uuid, boolean)
  from public, anon;
grant execute on function public.education_fee_service_selection_save(uuid, uuid, uuid, boolean)
  to authenticated;

create or replace function public.education_fee_concession_save(
  p_org_id uuid,
  p_branch_id uuid,
  p_student_id uuid,
  p_fee_category_id uuid,
  p_structure_item_id uuid,
  p_discount_type text,
  p_discount_value numeric,
  p_effective_start date,
  p_effective_end date,
  p_reason text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  student_row public.education_students%rowtype;
  item_row public.education_fee_structure_items%rowtype;
  concession_id uuid;
begin
  if auth.uid() is null or p_org_id is null or p_branch_id is null or p_student_id is null
    or (p_fee_category_id is null and p_structure_item_id is null)
    or p_discount_type is null or p_discount_type not in ('fixed', 'percentage')
    or p_discount_value is null or p_discount_value <= 0
    or (p_discount_type = 'percentage' and p_discount_value > 100)
    or (p_discount_type = 'fixed' and p_discount_value > 9999999999.99)
    or p_effective_start is null
    or (p_effective_end is not null and p_effective_end < p_effective_start)
    or p_reason is null or char_length(btrim(p_reason)) not between 3 and 500 then
    raise exception 'Scholarship or discount details are invalid.' using errcode = '22023';
  end if;
  if not public.education_can_access_branch(p_org_id, p_branch_id, 'education_finance', 'create') then
    raise exception 'You are not authorized to request concessions at this campus.' using errcode = '42501';
  end if;
  select * into student_row
  from public.education_students
  where org_id = p_org_id and id = p_student_id and branch_id = p_branch_id;
  if not found then
    raise exception 'The student was not found at the selected campus.' using errcode = 'P0002';
  end if;
  if student_row.status <> 'active' then
    raise exception 'Scholarships and discounts can only be requested for active students.' using errcode = '22023';
  end if;
  if p_fee_category_id is not null and not exists (
    select 1 from public.education_fee_categories category
    where category.org_id = p_org_id and category.id = p_fee_category_id
      and (category.branch_id is null or category.branch_id = p_branch_id)
  ) then
    raise exception 'The selected fee category is unavailable at this campus.' using errcode = '22023';
  end if;
  if p_structure_item_id is not null then
    select item.* into item_row
    from public.education_fee_structure_items item
    join public.education_fee_structures structure
      on structure.org_id = item.org_id and structure.id = item.structure_id
    where item.org_id = p_org_id and item.id = p_structure_item_id
      and structure.branch_id = p_branch_id and structure.status = 'published';
    if not found or (p_fee_category_id is not null and item_row.fee_category_id <> p_fee_category_id) then
      raise exception 'The selected fee item is unavailable or does not match the category.' using errcode = '22023';
    end if;
    if not exists (
      select 1
      from public.education_fee_structures structure
      join public.education_student_enrollments enrollment
        on enrollment.org_id = structure.org_id
        and enrollment.class_id = structure.class_id
        and enrollment.academic_year_id = structure.academic_year_id
      where structure.org_id = p_org_id
        and structure.id = item_row.structure_id
        and enrollment.student_id = p_student_id
        and enrollment.status = 'active'
    ) then
      raise exception 'The student must be actively enrolled in the selected fee structure class.'
        using errcode = '22023';
    end if;
  end if;

  insert into public.education_fee_concessions (
    org_id, branch_id, student_id, fee_category_id, structure_item_id,
    discount_type, discount_value, effective_start, effective_end, reason, created_by
  ) values (
    p_org_id, p_branch_id, p_student_id, p_fee_category_id, p_structure_item_id,
    p_discount_type, p_discount_value, p_effective_start, p_effective_end, btrim(p_reason), auth.uid()
  ) returning id into concession_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_fee_concession_requested',
    'education_fee_concession', concession_id,
    jsonb_build_object(
      'branch_id', p_branch_id,
      'student_id', p_student_id,
      'fee_category_id', p_fee_category_id,
      'structure_item_id', p_structure_item_id,
      'discount_type', p_discount_type,
      'discount_value', p_discount_value
    )
  );
  return concession_id;
end;
$$;

revoke all on function public.education_fee_concession_save(uuid, uuid, uuid, uuid, uuid, text, numeric, date, date, text)
  from public, anon;
grant execute on function public.education_fee_concession_save(uuid, uuid, uuid, uuid, uuid, text, numeric, date, date, text)
  to authenticated;

create or replace function public.education_fee_concession_review(
  p_org_id uuid,
  p_concession_id uuid,
  p_decision text,
  p_note text default null
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  concession_row public.education_fee_concessions%rowtype;
begin
  if auth.uid() is null or p_org_id is null or p_concession_id is null
    or p_decision is null or p_decision not in ('approved', 'rejected')
    or char_length(coalesce(p_note, '')) > 500 then
    raise exception 'Concession review details are invalid.' using errcode = '22023';
  end if;
  select * into concession_row
  from public.education_fee_concessions
  where org_id = p_org_id and id = p_concession_id
  for update;
  if not found then
    raise exception 'The concession was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, concession_row.branch_id, 'education_finance', 'approve') then
    raise exception 'You are not authorized to review concessions at this campus.' using errcode = '42501';
  end if;
  if concession_row.status <> 'pending_approval' then
    raise exception 'Only pending concessions can be reviewed.' using errcode = '22023';
  end if;
  update public.education_fee_concessions
  set status = p_decision,
      review_note = nullif(btrim(p_note), ''),
      approved_by = case when p_decision = 'approved' then auth.uid() else null end,
      reviewed_at = now(),
      updated_at = now()
  where org_id = p_org_id and id = p_concession_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_fee_concession_' || p_decision,
    'education_fee_concession', p_concession_id,
    jsonb_build_object('branch_id', concession_row.branch_id, 'review_note', nullif(btrim(p_note), ''))
  );
  return true;
end;
$$;

revoke all on function public.education_fee_concession_review(uuid, uuid, text, text)
  from public, anon;
grant execute on function public.education_fee_concession_review(uuid, uuid, text, text)
  to authenticated;

create or replace function public.education_fee_billing_preview(
  p_org_id uuid,
  p_structure_id uuid,
  p_billing_frequency text,
  p_billing_period_key text,
  p_period_starts_on date,
  p_period_ends_on date,
  p_request_key uuid,
  p_student_id uuid default null,
  p_enrollment_request_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  structure_row public.education_fee_structures%rowtype;
  year_row public.education_academic_years%rowtype;
  term_row public.education_academic_terms%rowtype;
  enrollment_request_row public.education_fee_enrollment_billing_requests%rowtype;
  item_row record;
  student_row record;
  existing_batch public.education_fee_billing_batches%rowtype;
  concession_row public.education_fee_concessions%rowtype;
  v_batch_id uuid;
  batch_item_status text;
  exclusion_reason_value text;
  period_days integer;
  remaining_days integer;
  total_months integer;
  remaining_months integer;
  active_start_on date;
  active_end_on date;
  proration_value numeric(9, 6);
  gross_value numeric(12, 2);
  discount_value numeric(12, 2);
  net_value numeric(12, 2);
  due_on_value date;
  already_billed boolean;
  optional_selected boolean;
begin
  if auth.uid() is null or p_org_id is null or p_structure_id is null
    or p_billing_frequency is null
    or p_billing_frequency not in ('once_off', 'per_term', 'per_semester', 'per_academic_year', 'monthly', 'weekly', 'custom')
    or p_billing_period_key is null or char_length(p_billing_period_key) not between 1 and 100
    or p_period_starts_on is null or p_period_ends_on is null
    or p_period_ends_on < p_period_starts_on or p_request_key is null
    or (p_enrollment_request_id is not null and p_student_id is null) then
    raise exception 'Billing preview details are invalid.' using errcode = '22023';
  end if;

  select * into structure_row
  from public.education_fee_structures
  where org_id = p_org_id and id = p_structure_id
  for share;
  if not found then
    raise exception 'The fee structure was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, structure_row.branch_id, 'education_finance', 'create') then
    raise exception 'You are not authorized to preview billing at this campus.' using errcode = '42501';
  end if;
  if structure_row.status <> 'published' then
    raise exception 'Only a published fee structure can be previewed for billing.' using errcode = '22023';
  end if;
  select * into year_row
  from public.education_academic_years
  where org_id = p_org_id and id = structure_row.academic_year_id;
  if not found or p_period_starts_on < year_row.starts_on or p_period_ends_on > year_row.ends_on then
    raise exception 'The billing period must fall within the structure academic year.' using errcode = '22023';
  end if;
  if structure_row.effective_start > p_period_starts_on
    or coalesce(structure_row.effective_end, year_row.ends_on) < p_period_ends_on then
    raise exception 'The fee structure is not effective during the selected billing period.' using errcode = '22023';
  end if;
  if p_student_id is not null and not exists (
    select 1
    from public.education_student_enrollments enrollment
    join public.education_students student
      on student.org_id = enrollment.org_id and student.id = enrollment.student_id
    where enrollment.org_id = p_org_id
      and enrollment.student_id = p_student_id
      and enrollment.branch_id = structure_row.branch_id
      and enrollment.class_id = structure_row.class_id
      and enrollment.academic_year_id = structure_row.academic_year_id
      and enrollment.status = 'active'
      and student.status = 'active'
  ) then
    raise exception 'The selected student is not actively enrolled in this fee structure class.'
      using errcode = '22023';
  end if;
  if p_enrollment_request_id is not null then
    select * into enrollment_request_row
    from public.education_fee_enrollment_billing_requests
    where org_id = p_org_id and id = p_enrollment_request_id
    for update;
    if not found
      or enrollment_request_row.structure_id <> structure_row.id
      or enrollment_request_row.student_id <> p_student_id
      or enrollment_request_row.status = 'completed' then
      raise exception 'The enrollment billing request is unavailable for this structure or student.'
        using errcode = '22023';
    end if;
    if enrollment_request_row.status = 'previewed'
      and not exists (
        select 1 from public.education_fee_billing_batches batch
        where batch.org_id = p_org_id
          and batch.id = enrollment_request_row.preview_batch_id
          and batch.request_key = p_request_key
      ) then
      raise exception 'This enrollment billing request already has a preview. Reject it before retrying.'
        using errcode = '22023';
    end if;
  end if;

  if p_billing_frequency in ('per_term', 'per_semester') then
    if structure_row.term_id is null
      or p_billing_period_key <> 'term:' || structure_row.term_id::text then
      raise exception 'Term-based billing requires a term-specific structure and its canonical period key.'
        using errcode = '22023';
    end if;
    select * into term_row
    from public.education_academic_terms
    where org_id = p_org_id and id = structure_row.term_id
      and academic_year_id = structure_row.academic_year_id
      and status in ('planned', 'active');
    if not found or p_period_starts_on <> term_row.starts_on or p_period_ends_on <> term_row.ends_on then
      raise exception 'Term billing dates must match the selected academic term.' using errcode = '22023';
    end if;
  elsif p_billing_frequency = 'per_academic_year' then
    if p_billing_period_key <> 'year:' || structure_row.academic_year_id::text
      or p_period_starts_on <> year_row.starts_on or p_period_ends_on <> year_row.ends_on then
      raise exception 'Annual billing must use the academic-year date range and canonical period key.'
        using errcode = '22023';
    end if;
  elsif p_billing_frequency = 'once_off' then
    if p_billing_period_key <> 'once:' || structure_row.id::text
      or p_period_starts_on <> year_row.starts_on or p_period_ends_on <> year_row.ends_on then
      raise exception 'Once-off billing must use the academic-year date range and canonical period key.'
        using errcode = '22023';
    end if;
  elsif p_billing_frequency = 'monthly' then
    if p_billing_period_key <> to_char(p_period_starts_on, 'YYYY-MM')
      or p_period_starts_on <> date_trunc('month', p_period_starts_on)::date
      or p_period_ends_on <> (date_trunc('month', p_period_starts_on) + interval '1 month - 1 day')::date then
      raise exception 'Monthly billing requires a complete calendar month and its YYYY-MM key.'
        using errcode = '22023';
    end if;
  elsif p_billing_frequency = 'weekly' then
    if p_billing_period_key <> to_char(p_period_starts_on, 'IYYY-"W"IW')
      or p_period_starts_on <> date_trunc('week', p_period_starts_on)::date
      or p_period_ends_on <> p_period_starts_on + 6 then
      raise exception 'Weekly billing requires a Monday-to-Sunday period and its ISO week key.'
        using errcode = '22023';
    end if;
  elsif p_billing_frequency = 'custom' then
    if p_period_starts_on <> p_period_ends_on
      or p_billing_period_key <> 'custom:' || p_period_starts_on::text then
      raise exception 'Custom billing requires one scheduled date and its canonical period key.'
        using errcode = '22023';
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtext(p_org_id::text), hashtext(p_request_key::text));
  select * into existing_batch
  from public.education_fee_billing_batches
  where org_id = p_org_id and request_key = p_request_key;
  if found then
    if existing_batch.structure_id <> structure_row.id
      or existing_batch.billing_frequency <> p_billing_frequency
      or existing_batch.billing_period_key <> p_billing_period_key
      or existing_batch.period_starts_on <> p_period_starts_on
      or existing_batch.period_ends_on <> p_period_ends_on
      or existing_batch.student_id is distinct from p_student_id
      or existing_batch.source_enrollment_request_id is distinct from p_enrollment_request_id then
      raise exception 'The request key was already used for a different billing preview.'
        using errcode = '22023';
    end if;
    return existing_batch.id;
  end if;

  insert into public.education_fee_billing_batches (
    org_id, request_key, branch_id, class_id, academic_year_id, term_id,
    structure_id, student_id, source_enrollment_request_id, billing_frequency,
    billing_period_key, period_starts_on, period_ends_on, created_by
  ) values (
    p_org_id, p_request_key, structure_row.branch_id, structure_row.class_id,
    structure_row.academic_year_id, structure_row.term_id, structure_row.id, p_student_id,
    p_enrollment_request_id,
    p_billing_frequency, p_billing_period_key, p_period_starts_on, p_period_ends_on, auth.uid()
  ) returning id into v_batch_id;
  if p_enrollment_request_id is not null then
    update public.education_fee_enrollment_billing_requests
    set status = 'previewed', preview_batch_id = v_batch_id, updated_at = now()
    where org_id = p_org_id and id = p_enrollment_request_id;
  end if;

  period_days := p_period_ends_on - p_period_starts_on + 1;
  for item_row in
    select item.*
    from public.education_fee_structure_items item
    where item.org_id = p_org_id and item.structure_id = structure_row.id
      and item.is_active and item.billing_frequency = p_billing_frequency
      and (
        p_billing_frequency <> 'custom'
        or item.custom_schedule ? p_period_starts_on::text
      )
    order by item.item_number
  loop
    for student_row in
      select distinct enrollment.student_id, enrollment.enrolled_on, enrollment.ended_on, student.gender
      from public.education_student_enrollments enrollment
      join public.education_students student
        on student.org_id = enrollment.org_id and student.id = enrollment.student_id
      where enrollment.org_id = p_org_id
        and enrollment.branch_id = structure_row.branch_id
        and enrollment.class_id = structure_row.class_id
        and enrollment.academic_year_id = structure_row.academic_year_id
        and enrollment.status = 'active'
        and enrollment.enrolled_on <= p_period_ends_on
        and (enrollment.ended_on is null or enrollment.ended_on >= p_period_starts_on)
        and student.status = 'active'
        and (p_student_id is null or enrollment.student_id = p_student_id)
      order by enrollment.student_id
    loop
      batch_item_status := 'ready';
      exclusion_reason_value := null;
      proration_value := 1;
      discount_value := 0;
      gross_value := 0;
      net_value := 0;
      due_on_value := coalesce(item_row.payment_deadline, item_row.due_on, p_period_starts_on);

      select exists (
        select 1 from public.education_fee_charges charge
        where charge.org_id = p_org_id
          and charge.structure_item_id = item_row.id
          and charge.student_id = student_row.student_id
          and charge.billing_period_key = p_billing_period_key
      ) into already_billed;
      if already_billed then
        batch_item_status := 'already_billed';
        exclusion_reason_value := 'already_billed';
      elsif item_row.fee_type = 'optional' then
        select exists (
          select 1 from public.education_fee_service_selections selection
          where selection.org_id = p_org_id
            and selection.student_id = student_row.student_id
            and selection.structure_item_id = item_row.id
            and selection.is_selected
        ) into optional_selected;
        if not optional_selected then
          batch_item_status := 'excluded';
          exclusion_reason_value := 'optional_service_not_selected';
        end if;
      elsif item_row.fee_type = 'conditional'
        and not public.education_fee_student_matches_rule(
          item_row.eligibility_rule, student_row.student_id, student_row.gender, structure_row.class_id
        ) then
        batch_item_status := 'excluded';
        exclusion_reason_value := 'eligibility_not_met_or_unsupported_rule';
      end if;

      if batch_item_status = 'ready' and item_row.proration_method <> 'none'
        and (student_row.enrolled_on > p_period_starts_on
          or student_row.ended_on < p_period_ends_on) then
        active_start_on := greatest(student_row.enrolled_on, p_period_starts_on);
        active_end_on := least(coalesce(student_row.ended_on, p_period_ends_on), p_period_ends_on);
        remaining_days := active_end_on - active_start_on + 1;
        if item_row.proration_method = 'days' then
          proration_value := greatest(0, least(1, remaining_days::numeric / period_days));
        elsif item_row.proration_method = 'weeks' then
          proration_value := greatest(
            0,
            least(1, ceil(remaining_days::numeric / 7) / ceil(period_days::numeric / 7))
          );
        else
          total_months :=
            (extract(year from p_period_ends_on)::integer - extract(year from p_period_starts_on)::integer) * 12
            + extract(month from p_period_ends_on)::integer - extract(month from p_period_starts_on)::integer + 1;
          remaining_months :=
            (extract(year from active_end_on)::integer - extract(year from active_start_on)::integer) * 12
            + extract(month from active_end_on)::integer - extract(month from active_start_on)::integer + 1;
          proration_value := greatest(0, least(1, remaining_months::numeric / greatest(total_months, 1)));
        end if;
      end if;

      if batch_item_status = 'ready' then
        gross_value := round(item_row.amount * proration_value, 2);
        select concession.* into concession_row
        from public.education_fee_concessions concession
        where concession.org_id = p_org_id
          and concession.branch_id = structure_row.branch_id
          and concession.student_id = student_row.student_id
          and concession.status = 'approved'
          and concession.effective_start <= p_period_starts_on
          and coalesce(concession.effective_end, 'infinity'::date) >= p_period_ends_on
          and (concession.fee_category_id is null or concession.fee_category_id = item_row.fee_category_id)
          and (concession.structure_item_id is null or concession.structure_item_id = item_row.id)
        order by
          case when concession.discount_type = 'fixed'
            then least(gross_value, concession.discount_value)
            else round(gross_value * concession.discount_value / 100, 2)
          end desc,
          concession.created_at,
          concession.id
        limit 1;
        if found then
          discount_value := case
            when concession_row.discount_type = 'fixed'
              then least(gross_value, concession_row.discount_value)
            else round(gross_value * concession_row.discount_value / 100, 2)
          end;
        end if;
        net_value := gross_value - discount_value;
        if net_value <= 0 then
          batch_item_status := 'excluded';
          exclusion_reason_value := 'fully_covered_by_concession';
        end if;
      end if;

      insert into public.education_fee_billing_batch_items (
        org_id, batch_id, student_id, structure_item_id, concession_id,
        item_status, exclusion_reason, original_amount, proration_factor,
        gross_amount, discount_amount, net_amount, due_on, invoice_snapshot
      ) values (
        p_org_id, v_batch_id, student_row.student_id, item_row.id,
        case when discount_value > 0 then concession_row.id else null end,
        batch_item_status, exclusion_reason_value, item_row.amount, proration_value,
        gross_value, discount_value, net_value, due_on_value,
        jsonb_build_object(
          'description', item_row.description,
          'category_id', item_row.fee_category_id,
          'category_code', item_row.category_code_snapshot,
          'category_name', item_row.category_name_snapshot,
          'billing_frequency', item_row.billing_frequency,
          'billing_period_key', p_billing_period_key,
          'proration_method', item_row.proration_method,
          'proration_factor', proration_value,
          'original_amount', item_row.amount,
          'gross_amount', gross_value,
          'discount_amount', discount_value,
          'concession_id', case when discount_value > 0 then concession_row.id else null end,
          'net_amount', net_value
        )
      );
    end loop;
  end loop;

  update public.education_fee_billing_batches batch
  set ready_count = (
        select count(*) from public.education_fee_billing_batch_items item
        where item.org_id = p_org_id and item.batch_id = v_batch_id and item.item_status = 'ready'
      ),
      excluded_count = (
        select count(*) from public.education_fee_billing_batch_items item
        where item.org_id = p_org_id and item.batch_id = v_batch_id and item.item_status <> 'ready'
      ),
      gross_total = coalesce((
        select sum(item.gross_amount) from public.education_fee_billing_batch_items item
        where item.org_id = p_org_id and item.batch_id = v_batch_id and item.item_status = 'ready'
      ), 0),
      discount_total = coalesce((
        select sum(item.discount_amount) from public.education_fee_billing_batch_items item
        where item.org_id = p_org_id and item.batch_id = v_batch_id and item.item_status = 'ready'
      ), 0),
      net_total = coalesce((
        select sum(item.net_amount) from public.education_fee_billing_batch_items item
        where item.org_id = p_org_id and item.batch_id = v_batch_id and item.item_status = 'ready'
      ), 0),
      updated_at = now()
  where batch.org_id = p_org_id and batch.id = v_batch_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_fee_billing_previewed',
    'education_fee_billing_batch', v_batch_id,
    jsonb_build_object(
      'structure_id', structure_row.id,
      'billing_frequency', p_billing_frequency,
      'billing_period_key', p_billing_period_key,
      'period_starts_on', p_period_starts_on,
      'period_ends_on', p_period_ends_on
    )
  );
  return v_batch_id;
end;
$$;

revoke all on function public.education_fee_billing_preview(uuid, uuid, text, text, date, date, uuid, uuid, uuid)
  from public, anon;
grant execute on function public.education_fee_billing_preview(uuid, uuid, text, text, date, date, uuid, uuid, uuid)
  to authenticated;

create or replace function public.education_fee_billing_batch_review(
  p_org_id uuid,
  p_batch_id uuid,
  p_decision text,
  p_note text default null
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  batch_row public.education_fee_billing_batches%rowtype;
begin
  if auth.uid() is null or p_org_id is null or p_batch_id is null
    or p_decision is null or p_decision not in ('approved', 'rejected')
    or char_length(coalesce(p_note, '')) > 500 then
    raise exception 'Billing batch review details are invalid.' using errcode = '22023';
  end if;
  select * into batch_row
  from public.education_fee_billing_batches
  where org_id = p_org_id and id = p_batch_id
  for update;
  if not found then
    raise exception 'The billing batch was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, batch_row.branch_id, 'education_finance', 'approve') then
    raise exception 'You are not authorized to review billing batches at this campus.' using errcode = '42501';
  end if;
  if batch_row.status <> 'previewed' then
    raise exception 'Only a previewed billing batch can be reviewed.' using errcode = '22023';
  end if;
  if p_decision = 'approved' and batch_row.ready_count = 0 then
    raise exception 'A batch with no billable students cannot be approved.' using errcode = '22023';
  end if;
  update public.education_fee_billing_batches
  set status = p_decision,
      review_note = nullif(btrim(p_note), ''),
      approved_by = case when p_decision = 'approved' then auth.uid() else null end,
      approved_at = case when p_decision = 'approved' then now() else null end,
      updated_at = now()
  where org_id = p_org_id and id = p_batch_id;
  if p_decision = 'rejected' and batch_row.source_enrollment_request_id is not null then
    update public.education_fee_enrollment_billing_requests
    set status = 'pending', preview_batch_id = null, updated_at = now()
    where org_id = p_org_id and id = batch_row.source_enrollment_request_id;
  end if;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_fee_billing_batch_' || p_decision,
    'education_fee_billing_batch', p_batch_id,
    jsonb_build_object('branch_id', batch_row.branch_id, 'review_note', nullif(btrim(p_note), ''))
  );
  return true;
end;
$$;

revoke all on function public.education_fee_billing_batch_review(uuid, uuid, text, text)
  from public, anon;
grant execute on function public.education_fee_billing_batch_review(uuid, uuid, text, text)
  to authenticated;

create or replace function public.education_fee_billing_batch_post(
  p_org_id uuid,
  p_batch_id uuid
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  batch_row public.education_fee_billing_batches%rowtype;
  item_row public.education_fee_billing_batch_items%rowtype;
  fee_item public.education_fee_structure_items%rowtype;
  v_charge_id uuid;
  posted_count integer := 0;
begin
  if auth.uid() is null or p_org_id is null or p_batch_id is null then
    raise exception 'Billing batch details are invalid.' using errcode = '22023';
  end if;
  select * into batch_row
  from public.education_fee_billing_batches
  where org_id = p_org_id and id = p_batch_id
  for update;
  if not found then
    raise exception 'The billing batch was not found.' using errcode = 'P0002';
  end if;
  if batch_row.status = 'posted' then
    return batch_row.ready_count;
  end if;
  if not public.education_can_access_branch(p_org_id, batch_row.branch_id, 'education_finance', 'create') then
    raise exception 'You are not authorized to post billing batches at this campus.' using errcode = '42501';
  end if;
  if batch_row.status <> 'approved' then
    raise exception 'Only an approved billing batch can be posted.' using errcode = '22023';
  end if;

  for item_row in
    select * from public.education_fee_billing_batch_items item
    where item.org_id = p_org_id and item.batch_id = p_batch_id and item.item_status = 'ready'
    order by item.id
    for update
  loop
    select * into fee_item
    from public.education_fee_structure_items item
    where item.org_id = p_org_id and item.id = item_row.structure_item_id;
    if not found then
      raise exception 'A fee item in this approved batch is no longer available.' using errcode = 'P0002';
    end if;

    insert into public.education_fee_charges (
      org_id, branch_id, student_id, academic_year_id, description, amount, due_on,
      created_by, structure_id, structure_item_id, fee_category_id, term_id,
      billing_period_key, gross_amount, discount_amount, proration_method, invoice_snapshot
    ) values (
      p_org_id, batch_row.branch_id, item_row.student_id, batch_row.academic_year_id,
      fee_item.description, item_row.net_amount, item_row.due_on, auth.uid(),
      batch_row.structure_id, item_row.structure_item_id, fee_item.fee_category_id,
      batch_row.term_id, batch_row.billing_period_key, item_row.gross_amount,
      item_row.discount_amount, fee_item.proration_method, item_row.invoice_snapshot
    )
    on conflict (org_id, structure_item_id, student_id, billing_period_key)
      where structure_item_id is not null
    do nothing
    returning id into v_charge_id;

    if v_charge_id is null then
      select charge.id into v_charge_id
      from public.education_fee_charges charge
      where charge.org_id = p_org_id
        and charge.structure_item_id = item_row.structure_item_id
        and charge.student_id = item_row.student_id
        and charge.billing_period_key = batch_row.billing_period_key;
      update public.education_fee_billing_batch_items
      set item_status = 'already_billed', charge_id = v_charge_id,
          exclusion_reason = 'already_billed', updated_at = now()
      where org_id = p_org_id and id = item_row.id;
    else
      update public.education_fee_billing_batch_items
      set item_status = 'posted', charge_id = v_charge_id, updated_at = now()
      where org_id = p_org_id and id = item_row.id;
      posted_count := posted_count + 1;
    end if;
  end loop;

  update public.education_fee_billing_batches
  set status = 'posted', posted_at = now(), updated_at = now()
  where org_id = p_org_id and id = p_batch_id;
  if batch_row.source_enrollment_request_id is not null then
    update public.education_fee_enrollment_billing_requests
    set status = 'completed', updated_at = now()
    where org_id = p_org_id and id = batch_row.source_enrollment_request_id;
  end if;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_fee_billing_batch_posted',
    'education_fee_billing_batch', p_batch_id,
    jsonb_build_object(
      'branch_id', batch_row.branch_id,
      'posted_count', posted_count,
      'billing_period_key', batch_row.billing_period_key,
      'net_total', batch_row.net_total
    )
  );
  return posted_count;
end;
$$;

revoke all on function public.education_fee_billing_batch_post(uuid, uuid)
  from public, anon;
grant execute on function public.education_fee_billing_batch_post(uuid, uuid)
  to authenticated;

commit;
