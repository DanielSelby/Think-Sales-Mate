begin;

create table if not exists public.education_fee_categories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid,
  code text not null check (char_length(btrim(code)) between 1 and 32),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text check (description is null or char_length(description) <= 500),
  classification text not null default 'other' check (char_length(btrim(classification)) between 1 and 64),
  default_amount numeric(12, 2) check (default_amount is null or default_amount > 0),
  currency_code text not null default 'GHS' check (currency_code ~ '^[A-Z]{3}$'),
  billing_frequency text not null default 'per_academic_year'
    check (billing_frequency in ('once_off', 'per_term', 'per_semester', 'per_academic_year', 'monthly', 'weekly', 'custom')),
  fee_type text not null default 'compulsory'
    check (fee_type in ('compulsory', 'optional', 'conditional')),
  refundable boolean not null default false,
  tax_treatment text not null default 'none'
    check (tax_treatment in ('none', 'exclusive', 'inclusive', 'exempt')),
  tax_rate numeric(5, 2) check (tax_rate is null or tax_rate between 0 and 100),
  income_account_id uuid,
  default_due_days smallint check (default_due_days is null or default_due_days between 0 and 3650),
  proration_method text not null default 'none'
    check (proration_method in ('none', 'days', 'weeks', 'months')),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict,
  foreign key (org_id, income_account_id)
    references public.education_accounting_accounts(org_id, id) on delete restrict
);

create unique index if not exists education_fee_categories_org_code_unique_idx
  on public.education_fee_categories (org_id, lower(btrim(code)))
  where branch_id is null;
create unique index if not exists education_fee_categories_branch_code_unique_idx
  on public.education_fee_categories (org_id, branch_id, lower(btrim(code)))
  where branch_id is not null;
create index if not exists education_fee_categories_scope_idx
  on public.education_fee_categories (org_id, branch_id, is_active, name);

create table if not exists public.education_fee_structures (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  class_id uuid not null,
  academic_year_id uuid not null,
  term_id uuid,
  version integer not null check (version > 0),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  effective_start date not null,
  effective_end date,
  status text not null default 'draft'
    check (status in ('draft', 'pending_approval', 'approved', 'rejected', 'published', 'archived')),
  supersedes_structure_id uuid,
  approval_note text check (approval_note is null or char_length(approval_note) <= 500),
  archive_reason text check (archive_reason is null or char_length(archive_reason) between 3 and 500),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  published_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  archived_by uuid references auth.users(id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, branch_id, class_id)
    references public.education_classes(org_id, branch_id, id) on delete restrict,
  foreign key (org_id, academic_year_id)
    references public.education_academic_years(org_id, id) on delete restrict,
  foreign key (org_id, term_id)
    references public.education_academic_terms(org_id, id) on delete restrict,
  foreign key (org_id, supersedes_structure_id)
    references public.education_fee_structures(org_id, id) on delete restrict,
  check (effective_end is null or effective_end >= effective_start),
  check (
    (status in ('draft', 'pending_approval', 'rejected') and approved_by is null and approved_at is null and published_by is null and published_at is null)
    or (status = 'approved' and approved_by is not null and approved_at is not null and published_by is null and published_at is null)
    or (status in ('published', 'archived') and approved_by is not null and approved_at is not null and published_by is not null and published_at is not null)
  ),
  check (
    (status = 'archived' and archived_by is not null and archived_at is not null)
    or (status <> 'archived' and archived_by is null and archived_at is null)
  ),
  check (
    (status = 'archived' and archive_reason is not null)
    or (status <> 'archived' and archive_reason is null)
  )
);

create unique index if not exists education_fee_structures_version_unique_idx
  on public.education_fee_structures (
    org_id, branch_id, class_id, academic_year_id, coalesce(term_id, '00000000-0000-0000-0000-000000000000'::uuid), version
  );
create index if not exists education_fee_structures_scope_status_idx
  on public.education_fee_structures (org_id, branch_id, academic_year_id, status, created_at desc);

create table if not exists public.education_fee_structure_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  structure_id uuid not null,
  item_number smallint not null check (item_number between 1 and 100),
  fee_category_id uuid not null,
  category_code_snapshot text not null,
  category_name_snapshot text not null,
  description text not null check (char_length(btrim(description)) between 1 and 160),
  amount numeric(12, 2) not null check (amount > 0),
  billing_frequency text not null
    check (billing_frequency in ('once_off', 'per_term', 'per_semester', 'per_academic_year', 'monthly', 'weekly', 'custom')),
  fee_type text not null check (fee_type in ('compulsory', 'optional', 'conditional')),
  due_on date,
  payment_deadline date,
  proration_method text not null default 'none'
    check (proration_method in ('none', 'days', 'weeks', 'months')),
  refundable boolean not null default false,
  income_account_id uuid,
  eligibility_rule jsonb not null default '{}'::jsonb
    check (jsonb_typeof(eligibility_rule) = 'object'),
  custom_schedule jsonb not null default '[]'::jsonb
    check (jsonb_typeof(custom_schedule) = 'array'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, structure_id, item_number),
  foreign key (org_id, structure_id)
    references public.education_fee_structures(org_id, id) on delete restrict,
  foreign key (org_id, fee_category_id)
    references public.education_fee_categories(org_id, id) on delete restrict,
  foreign key (org_id, income_account_id)
    references public.education_accounting_accounts(org_id, id) on delete restrict,
  check (payment_deadline is null or due_on is null or payment_deadline >= due_on),
  check (billing_frequency <> 'custom' or jsonb_array_length(custom_schedule) > 0),
  check (fee_type <> 'conditional' or eligibility_rule <> '{}'::jsonb)
);

create index if not exists education_fee_structure_items_structure_idx
  on public.education_fee_structure_items (org_id, structure_id, is_active, item_number);
create index if not exists education_fee_structure_items_category_idx
  on public.education_fee_structure_items (org_id, fee_category_id);

alter table public.education_fee_charges
  add column if not exists structure_id uuid,
  add column if not exists structure_item_id uuid,
  add column if not exists fee_category_id uuid,
  add column if not exists term_id uuid,
  add column if not exists billing_period_key text not null default 'legacy',
  add column if not exists gross_amount numeric(12, 2) check (gross_amount is null or gross_amount > 0),
  add column if not exists discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  add column if not exists proration_method text not null default 'none'
    check (proration_method in ('none', 'days', 'weeks', 'months')),
  add column if not exists invoice_snapshot jsonb not null default '{}'::jsonb
    check (jsonb_typeof(invoice_snapshot) = 'object');

alter table public.education_fee_charges
  add constraint education_fee_charges_org_structure_fk
  foreign key (org_id, structure_id)
  references public.education_fee_structures(org_id, id) on delete restrict;
alter table public.education_fee_charges
  add constraint education_fee_charges_org_structure_item_fk
  foreign key (org_id, structure_item_id)
  references public.education_fee_structure_items(org_id, id) on delete restrict;
alter table public.education_fee_charges
  add constraint education_fee_charges_org_category_fk
  foreign key (org_id, fee_category_id)
  references public.education_fee_categories(org_id, id) on delete restrict;
alter table public.education_fee_charges
  add constraint education_fee_charges_org_term_fk
  foreign key (org_id, term_id)
  references public.education_academic_terms(org_id, id) on delete restrict;
alter table public.education_fee_charges
  add constraint education_fee_charges_discount_not_greater_than_gross_amount
  check (gross_amount is null or (gross_amount >= amount and discount_amount <= gross_amount));

create unique index if not exists education_fee_charges_structure_period_unique_idx
  on public.education_fee_charges (org_id, structure_item_id, student_id, billing_period_key)
  where structure_item_id is not null;
create index if not exists education_fee_charges_structure_idx
  on public.education_fee_charges (org_id, structure_id, billing_period_key)
  where structure_id is not null;

alter table public.education_fee_categories enable row level security;
alter table public.education_fee_structures enable row level security;
alter table public.education_fee_structure_items enable row level security;

create policy "education fee categories read"
  on public.education_fee_categories for select
  using (
    (branch_id is null and public.has_org_permission(org_id, 'education_finance', 'view'))
    or (branch_id is not null and public.education_can_access_branch(org_id, branch_id, 'education_finance', 'view'))
  );
create policy "education fee categories create"
  on public.education_fee_categories for insert
  with check (
    (branch_id is null and public.has_org_permission(org_id, 'education_finance', 'create'))
    or (branch_id is not null and public.education_can_access_branch(org_id, branch_id, 'education_finance', 'create'))
  );
create policy "education fee categories update"
  on public.education_fee_categories for update
  using (
    (branch_id is null and public.has_org_permission(org_id, 'education_finance', 'edit'))
    or (branch_id is not null and public.education_can_access_branch(org_id, branch_id, 'education_finance', 'edit'))
  )
  with check (
    (branch_id is null and public.has_org_permission(org_id, 'education_finance', 'edit'))
    or (branch_id is not null and public.education_can_access_branch(org_id, branch_id, 'education_finance', 'edit'))
  );
create policy "education fee structures read"
  on public.education_fee_structures for select
  using (public.education_can_access_branch(org_id, branch_id, 'education_finance', 'view'));
create policy "education fee structure items read"
  on public.education_fee_structure_items for select
  using (
    exists (
      select 1 from public.education_fee_structures structure
      where structure.org_id = education_fee_structure_items.org_id
        and structure.id = education_fee_structure_items.structure_id
        and public.education_can_access_branch(
          structure.org_id, structure.branch_id, 'education_finance', 'view'
        )
    )
  );

grant select on public.education_fee_categories to authenticated;
grant select on public.education_fee_structures, public.education_fee_structure_items to authenticated;
revoke insert, update, delete on public.education_fee_categories from authenticated;
revoke insert, update, delete on public.education_fee_structures from authenticated;
revoke insert, update, delete on public.education_fee_structure_items from authenticated;
revoke all on public.education_fee_categories, public.education_fee_structures, public.education_fee_structure_items from anon;

create or replace function public.education_validate_fee_category_account()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  account_row public.education_accounting_accounts%rowtype;
begin
  new.code := lower(btrim(new.code));
  new.name := btrim(new.name);
  if new.description is not null then new.description := nullif(btrim(new.description), ''); end if;
  if new.code !~ '^[a-z0-9][a-z0-9_-]{0,31}$' then
    raise exception 'Fee category codes may contain lowercase letters, digits, underscores, and hyphens.'
      using errcode = '22023';
  end if;
  if new.income_account_id is not null then
    select * into account_row
    from public.education_accounting_accounts
    where org_id = new.org_id and id = new.income_account_id;
    if not found or not account_row.is_active or account_row.account_type <> 'income'
      or (new.branch_id is null and account_row.branch_id is not null)
      or (new.branch_id is not null and account_row.branch_id is not null and account_row.branch_id <> new.branch_id) then
      raise exception 'Fee categories require an active income account with matching campus scope.'
        using errcode = '22023';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger education_fee_category_account_validate
  before insert or update on public.education_fee_categories
  for each row execute function public.education_validate_fee_category_account();
revoke all on function public.education_validate_fee_category_account() from public, anon, authenticated;

create or replace function public.education_validate_fee_structure_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  class_row public.education_classes%rowtype;
  year_row public.education_academic_years%rowtype;
begin
  select * into class_row
  from public.education_classes
  where org_id = new.org_id and branch_id = new.branch_id and id = new.class_id;
  select * into year_row
  from public.education_academic_years
  where org_id = new.org_id and id = new.academic_year_id;
  if not found or class_row.id is null or class_row.academic_year_id <> new.academic_year_id then
    raise exception 'Fee structures require a class in the selected campus and academic year.'
      using errcode = '22023';
  end if;
  if class_row.status <> 'active' or year_row.status not in ('planned', 'active') then
    raise exception 'Fee structures require an active class and a planned or active academic year.'
      using errcode = '22023';
  end if;
  if new.effective_start < year_row.starts_on
    or new.effective_start > year_row.ends_on
    or coalesce(new.effective_end, year_row.ends_on) > year_row.ends_on then
    raise exception 'Fee structure effective dates must fall within the selected academic year.'
      using errcode = '22023';
  end if;
  if new.term_id is not null and not exists (
    select 1 from public.education_academic_terms term
    where term.org_id = new.org_id
      and term.id = new.term_id
      and term.academic_year_id = new.academic_year_id
      and term.status in ('planned', 'active')
  ) then
    raise exception 'The selected term must belong to the fee structure academic year and be planned or active.'
      using errcode = '22023';
  end if;
  if new.supersedes_structure_id is not null and not exists (
    select 1 from public.education_fee_structures previous
    where previous.org_id = new.org_id
      and previous.id = new.supersedes_structure_id
      and previous.branch_id = new.branch_id
      and previous.class_id = new.class_id
      and previous.academic_year_id = new.academic_year_id
      and previous.term_id is not distinct from new.term_id
      and previous.status in ('published', 'archived')
  ) then
    raise exception 'A fee structure version can only supersede a published or archived version for the same class and period.'
      using errcode = '22023';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger education_fee_structure_scope_validate
  before insert or update of org_id, branch_id, class_id, academic_year_id, term_id,
    supersedes_structure_id, effective_start, effective_end
  on public.education_fee_structures
  for each row execute function public.education_validate_fee_structure_scope();
revoke all on function public.education_validate_fee_structure_scope() from public, anon, authenticated;

create or replace function public.education_guard_published_fee_structure()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then
      raise exception 'Only draft fee structures can be removed.'
        using errcode = '55000';
    end if;
    return old;
  end if;
  if old.status in ('published', 'archived')
    and (
      new.org_id is distinct from old.org_id
      or new.branch_id is distinct from old.branch_id
      or new.class_id is distinct from old.class_id
      or new.academic_year_id is distinct from old.academic_year_id
      or new.term_id is distinct from old.term_id
      or new.version is distinct from old.version
      or new.name is distinct from old.name
      or new.currency_code is distinct from old.currency_code
      or new.effective_start is distinct from old.effective_start
      or new.effective_end is distinct from old.effective_end
      or new.supersedes_structure_id is distinct from old.supersedes_structure_id
    ) then
    raise exception 'Published fee structure versions are immutable. Create a new version for changes.'
      using errcode = '55000';
  end if;
  return new;
end;
$$;

create trigger education_fee_structure_immutable
  before update or delete on public.education_fee_structures
  for each row execute function public.education_guard_published_fee_structure();
revoke all on function public.education_guard_published_fee_structure() from public, anon, authenticated;

create or replace function public.education_guard_fee_structure_item()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  structure_status text;
  structure_branch_id uuid;
  category_row public.education_fee_categories%rowtype;
  account_row public.education_accounting_accounts%rowtype;
begin
  select structure.status, structure.branch_id
    into structure_status, structure_branch_id
    from public.education_fee_structures structure
    where structure.org_id = coalesce(new.org_id, old.org_id)
      and structure.id = coalesce(new.structure_id, old.structure_id);
  if structure_status is distinct from 'draft' and structure_status is distinct from 'rejected' then
    raise exception 'Fee items can only be changed while the structure is a draft or rejected.'
      using errcode = '55000';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  select * into category_row
  from public.education_fee_categories category
  where category.org_id = new.org_id
    and category.id = new.fee_category_id
    and category.is_active
    and (category.branch_id is null or category.branch_id = structure_branch_id);
  if not found then
    raise exception 'Choose an active fee category available to the structure campus.'
      using errcode = '22023';
  end if;
  if new.income_account_id is not null then
    select * into account_row
    from public.education_accounting_accounts
    where org_id = new.org_id and id = new.income_account_id;
    if not found or not account_row.is_active or account_row.account_type <> 'income'
      or (account_row.branch_id is not null and account_row.branch_id <> structure_branch_id) then
      raise exception 'Choose an active income account available to the structure campus.'
        using errcode = '22023';
    end if;
  end if;
  new.category_code_snapshot := category_row.code;
  new.category_name_snapshot := category_row.name;
  new.updated_at := now();
  return new;
end;
$$;

create trigger education_fee_structure_item_guard
  before insert or update or delete on public.education_fee_structure_items
  for each row execute function public.education_guard_fee_structure_item();
revoke all on function public.education_guard_fee_structure_item() from public, anon, authenticated;

create or replace function public.education_fee_category_save(
  p_org_id uuid,
  p_category_id uuid,
  p_branch_id uuid,
  p_code text,
  p_name text,
  p_description text,
  p_classification text,
  p_default_amount numeric,
  p_currency_code text,
  p_billing_frequency text,
  p_fee_type text,
  p_refundable boolean,
  p_tax_treatment text,
  p_tax_rate numeric,
  p_income_account_id uuid,
  p_default_due_days smallint,
  p_proration_method text,
  p_is_active boolean
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  category_id uuid;
  permission_action text;
begin
  if auth.uid() is null or p_org_id is null
    or p_code is null or char_length(btrim(p_code)) not between 1 and 32
    or p_name is null or char_length(btrim(p_name)) not between 1 and 120
    or char_length(coalesce(p_description, '')) > 500
    or p_classification is null or char_length(btrim(p_classification)) not between 1 and 64
    or (p_default_amount is not null and (p_default_amount <= 0 or p_default_amount > 9999999999.99 or p_default_amount <> round(p_default_amount, 2)))
    or p_currency_code is null or p_currency_code !~ '^[A-Z]{3}$'
    or p_billing_frequency is null
    or p_billing_frequency not in ('once_off', 'per_term', 'per_semester', 'per_academic_year', 'monthly', 'weekly', 'custom')
    or p_fee_type is null
    or p_fee_type not in ('compulsory', 'optional', 'conditional')
    or p_refundable is null
    or p_tax_treatment is null
    or p_tax_treatment not in ('none', 'exclusive', 'inclusive', 'exempt')
    or (p_tax_rate is not null and p_tax_rate not between 0 and 100)
    or (p_default_due_days is not null and p_default_due_days not between 0 and 3650)
    or p_proration_method is null
    or p_proration_method not in ('none', 'days', 'weeks', 'months')
    or p_is_active is null then
    raise exception 'Fee category details are invalid.'
      using errcode = '22023';
  end if;
  permission_action := case when p_category_id is null then 'create' else 'edit' end;
  if p_branch_id is null then
    if not public.has_org_permission(p_org_id, 'education_finance', permission_action) then
      raise exception 'Organization-wide finance access is required to manage shared fee categories.'
        using errcode = '42501';
    end if;
  elsif not public.education_can_access_branch(p_org_id, p_branch_id, 'education_finance', permission_action) then
    raise exception 'You are not authorized to manage fee categories at this campus.'
      using errcode = '42501';
  end if;
  if p_category_id is not null then
    perform 1 from public.education_fee_categories
    where org_id = p_org_id and id = p_category_id and branch_id is not distinct from p_branch_id
    for update;
    if not found then
      raise exception 'The fee category was not found in the selected scope.'
        using errcode = 'P0002';
    end if;
    update public.education_fee_categories
    set code = lower(btrim(p_code)),
        name = btrim(p_name),
        description = nullif(btrim(p_description), ''),
        classification = lower(btrim(p_classification)),
        default_amount = p_default_amount,
        currency_code = p_currency_code,
        billing_frequency = p_billing_frequency,
        fee_type = p_fee_type,
        refundable = p_refundable,
        tax_treatment = p_tax_treatment,
        tax_rate = p_tax_rate,
        income_account_id = p_income_account_id,
        default_due_days = p_default_due_days,
        proration_method = p_proration_method,
        is_active = p_is_active
    where org_id = p_org_id and id = p_category_id
    returning id into category_id;
  else
    insert into public.education_fee_categories (
      org_id, branch_id, code, name, description, classification, default_amount,
      currency_code, billing_frequency, fee_type, refundable, tax_treatment, tax_rate,
      income_account_id, default_due_days, proration_method, is_active, created_by
    ) values (
      p_org_id, p_branch_id, lower(btrim(p_code)), btrim(p_name), nullif(btrim(p_description), ''),
      lower(btrim(p_classification)), p_default_amount, p_currency_code, p_billing_frequency,
      p_fee_type, p_refundable, p_tax_treatment, p_tax_rate, p_income_account_id,
      p_default_due_days, p_proration_method, p_is_active, auth.uid()
    ) returning id into category_id;
  end if;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(),
    case when p_category_id is null then 'fee_category_created' else 'fee_category_updated' end,
    'education_fee_category', category_id,
    jsonb_build_object('branch_id', p_branch_id, 'code', lower(btrim(p_code)), 'name', btrim(p_name), 'is_active', p_is_active)
  );
  return category_id;
end;
$$;

create or replace function public.education_fee_structure_save(
  p_org_id uuid,
  p_structure_id uuid,
  p_branch_id uuid,
  p_class_id uuid,
  p_academic_year_id uuid,
  p_term_id uuid,
  p_name text,
  p_currency_code text,
  p_effective_start date,
  p_effective_end date,
  p_supersedes_structure_id uuid,
  p_items jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_structure_id uuid;
  structure_row public.education_fee_structures%rowtype;
  item_row record;
  next_version integer;
  item_number smallint := 0;
  permission_action text;
begin
  if auth.uid() is null or p_org_id is null or p_branch_id is null or p_class_id is null
    or p_academic_year_id is null or p_name is null or char_length(btrim(p_name)) not between 1 and 160
    or p_currency_code is null or p_currency_code !~ '^[A-Z]{3}$'
    or p_effective_start is null or (p_effective_end is not null and p_effective_end < p_effective_start)
    or p_items is null or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'Fee structure details and at least one fee item are required.'
      using errcode = '22023';
  end if;

  permission_action := case when p_structure_id is null then 'create' else 'edit' end;
  if not public.education_can_access_branch(p_org_id, p_branch_id, 'education_finance', permission_action) then
    raise exception 'You are not authorized to manage fee structures at this campus.'
      using errcode = '42501';
  end if;

  if p_structure_id is not null then
    select * into structure_row
    from public.education_fee_structures
    where org_id = p_org_id and id = p_structure_id
    for update;
    if not found then
      raise exception 'The fee structure was not found.'
        using errcode = 'P0002';
    end if;
    if structure_row.status not in ('draft', 'rejected')
      or structure_row.branch_id <> p_branch_id
      or structure_row.class_id <> p_class_id
      or structure_row.academic_year_id <> p_academic_year_id
      or structure_row.term_id is distinct from p_term_id then
      raise exception 'Only a draft or rejected structure can be edited without changing its scope.'
        using errcode = '22023';
    end if;
    v_structure_id := p_structure_id;
    update public.education_fee_structures
    set name = btrim(p_name),
        currency_code = p_currency_code,
        effective_start = p_effective_start,
        effective_end = p_effective_end,
        status = 'draft',
        approval_note = null,
        updated_at = now()
    where org_id = p_org_id and id = v_structure_id;
    delete from public.education_fee_structure_items
    where org_id = p_org_id and education_fee_structure_items.structure_id = v_structure_id;
  else
    perform pg_advisory_xact_lock(
      hashtext(p_org_id::text),
      hashtext(concat_ws(':', p_branch_id::text, p_class_id::text, p_academic_year_id::text, coalesce(p_term_id::text, '')))
    );
    select coalesce(max(version), 0) + 1 into next_version
    from public.education_fee_structures
    where org_id = p_org_id and branch_id = p_branch_id
      and class_id = p_class_id and academic_year_id = p_academic_year_id
      and term_id is not distinct from p_term_id;
    insert into public.education_fee_structures (
      org_id, branch_id, class_id, academic_year_id, term_id, version, name,
      currency_code, effective_start, effective_end, supersedes_structure_id, created_by
    ) values (
      p_org_id, p_branch_id, p_class_id, p_academic_year_id, p_term_id, next_version,
      btrim(p_name), p_currency_code, p_effective_start, p_effective_end,
      p_supersedes_structure_id, auth.uid()
    ) returning id into v_structure_id;
  end if;

  for item_row in
    select * from jsonb_to_recordset(p_items) as item(
      fee_category_id uuid,
      description text,
      amount numeric,
      billing_frequency text,
      fee_type text,
      due_on date,
      payment_deadline date,
      proration_method text,
      refundable boolean,
      income_account_id uuid,
      eligibility_rule jsonb,
      custom_schedule jsonb,
      is_active boolean
    )
  loop
    item_number := item_number + 1;
    if item_row.fee_category_id is null or item_row.description is null
      or char_length(btrim(item_row.description)) not between 1 and 160
      or item_row.amount is null or item_row.amount <= 0
      or item_row.amount > 9999999999.99 or item_row.amount <> round(item_row.amount, 2)
      or item_row.billing_frequency is null
      or item_row.billing_frequency not in ('once_off', 'per_term', 'per_semester', 'per_academic_year', 'monthly', 'weekly', 'custom')
      or item_row.fee_type is null
      or item_row.fee_type not in ('compulsory', 'optional', 'conditional')
      or item_row.proration_method is null
      or item_row.proration_method not in ('none', 'days', 'weeks', 'months')
      or item_row.is_active is null
      or (item_row.fee_type = 'conditional' and coalesce(item_row.eligibility_rule, '{}'::jsonb) = '{}'::jsonb)
      or (item_row.billing_frequency = 'custom' and coalesce(item_row.custom_schedule, '[]'::jsonb) = '[]'::jsonb)
      or (item_row.billing_frequency in ('per_term', 'per_semester') and p_term_id is null)
      or (item_row.payment_deadline is not null and item_row.due_on is not null and item_row.payment_deadline < item_row.due_on) then
      raise exception 'Fee item % has invalid category, amount, frequency, eligibility, or due-date details.', item_number
        using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.education_fee_categories category
      where category.org_id = p_org_id and category.id = item_row.fee_category_id
        and category.currency_code = p_currency_code
        and category.is_active and (category.branch_id is null or category.branch_id = p_branch_id)
    ) then
      raise exception 'Fee item % uses an inactive, unavailable, or differently denominated category.', item_number
        using errcode = '22023';
    end if;
    insert into public.education_fee_structure_items (
      org_id, structure_id, item_number, fee_category_id, category_code_snapshot,
      category_name_snapshot, description, amount, billing_frequency, fee_type, due_on,
      payment_deadline, proration_method, refundable, income_account_id, eligibility_rule,
      custom_schedule, is_active
    )
    select
      p_org_id, v_structure_id, item_number, category.id, category.code, category.name,
      btrim(item_row.description), item_row.amount, item_row.billing_frequency,
      item_row.fee_type, item_row.due_on, item_row.payment_deadline,
      item_row.proration_method, coalesce(item_row.refundable, category.refundable),
      coalesce(item_row.income_account_id, category.income_account_id),
      coalesce(item_row.eligibility_rule, '{}'::jsonb),
      coalesce(item_row.custom_schedule, '[]'::jsonb),
      item_row.is_active
    from public.education_fee_categories category
    where category.org_id = p_org_id and category.id = item_row.fee_category_id;
  end loop;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'fee_structure_saved', 'education_fee_structure', v_structure_id,
    jsonb_build_object(
      'branch_id', p_branch_id,
      'class_id', p_class_id,
      'academic_year_id', p_academic_year_id,
      'term_id', p_term_id,
      'item_count', item_number
    )
  );
  return v_structure_id;
end;
$$;

create or replace function public.education_fee_structure_submit(
  p_org_id uuid,
  p_structure_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  structure_row public.education_fee_structures%rowtype;
begin
  select * into structure_row
  from public.education_fee_structures
  where org_id = p_org_id and id = p_structure_id
  for update;
  if not found then
    raise exception 'The fee structure was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, structure_row.branch_id, 'education_finance', 'edit') then
    raise exception 'You are not authorized to submit fee structures at this campus.' using errcode = '42501';
  end if;
  if structure_row.status not in ('draft', 'rejected')
    or not exists (
      select 1 from public.education_fee_structure_items item
      where item.org_id = p_org_id and item.structure_id = p_structure_id and item.is_active
    ) then
    raise exception 'Only a draft fee structure with active fee items can be submitted.'
      using errcode = '22023';
  end if;
  update public.education_fee_structures
  set status = 'pending_approval', approval_note = null, updated_at = now()
  where org_id = p_org_id and id = p_structure_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id)
  values (p_org_id, auth.uid(), 'fee_structure_submitted', 'education_fee_structure', p_structure_id);
  return true;
end;
$$;

create or replace function public.education_fee_structure_review(
  p_org_id uuid,
  p_structure_id uuid,
  p_decision text,
  p_note text default null
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  structure_row public.education_fee_structures%rowtype;
begin
  select * into structure_row
  from public.education_fee_structures
  where org_id = p_org_id and id = p_structure_id
  for update;
  if not found then
    raise exception 'The fee structure was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, structure_row.branch_id, 'education_finance', 'approve') then
    raise exception 'Finance approval access at this campus is required.' using errcode = '42501';
  end if;
  if structure_row.status <> 'pending_approval'
    or p_decision is null
    or p_decision not in ('approved', 'rejected')
    or char_length(coalesce(p_note, '')) > 500
    or (p_decision = 'rejected' and char_length(btrim(coalesce(p_note, ''))) < 3) then
    raise exception 'The structure review decision or note is invalid.'
      using errcode = '22023';
  end if;
  update public.education_fee_structures
  set status = p_decision,
      approved_by = case when p_decision = 'approved' then auth.uid() else null end,
      approved_at = case when p_decision = 'approved' then now() else null end,
      approval_note = nullif(btrim(p_note), ''),
      updated_at = now()
  where org_id = p_org_id and id = p_structure_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_org_id, auth.uid(), 'fee_structure_' || p_decision, 'education_fee_structure', p_structure_id,
    jsonb_build_object('note', nullif(btrim(p_note), '')));
  return true;
end;
$$;

create or replace function public.education_fee_structure_publish(
  p_org_id uuid,
  p_structure_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  structure_row public.education_fee_structures%rowtype;
begin
  select * into structure_row
  from public.education_fee_structures
  where org_id = p_org_id and id = p_structure_id
  for update;
  if not found then
    raise exception 'The fee structure was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, structure_row.branch_id, 'education_finance', 'approve') then
    raise exception 'Finance approval access at this campus is required to publish fee structures.' using errcode = '42501';
  end if;
  if structure_row.status <> 'approved' then
    raise exception 'Only an approved fee structure can be published.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.education_fee_structures existing
    where existing.org_id = p_org_id
      and existing.branch_id = structure_row.branch_id
      and existing.class_id = structure_row.class_id
      and existing.academic_year_id = structure_row.academic_year_id
      and existing.term_id is not distinct from structure_row.term_id
      and existing.status = 'published'
      and existing.effective_start <= coalesce(structure_row.effective_end, 'infinity'::date)
      and coalesce(existing.effective_end, 'infinity'::date) >= structure_row.effective_start
  ) then
    raise exception 'Another published fee structure covers the same class and effective period.'
      using errcode = '23505';
  end if;
  update public.education_fee_structures
  set status = 'published', published_by = auth.uid(), published_at = now(), updated_at = now()
  where org_id = p_org_id and id = p_structure_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_org_id, auth.uid(), 'fee_structure_published', 'education_fee_structure', p_structure_id,
    jsonb_build_object('version', structure_row.version, 'effective_start', structure_row.effective_start, 'effective_end', structure_row.effective_end));
  return true;
end;
$$;

create or replace function public.education_fee_structure_archive(
  p_org_id uuid,
  p_structure_id uuid,
  p_reason text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  structure_row public.education_fee_structures%rowtype;
begin
  select * into structure_row
  from public.education_fee_structures
  where org_id = p_org_id and id = p_structure_id
  for update;
  if not found then
    raise exception 'The fee structure was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, structure_row.branch_id, 'education_finance', 'edit') then
    raise exception 'You are not authorized to archive fee structures at this campus.' using errcode = '42501';
  end if;
  if structure_row.status <> 'published'
    or char_length(btrim(coalesce(p_reason, ''))) not between 3 and 500 then
    raise exception 'Only published fee structures can be archived, and a reason is required.'
      using errcode = '22023';
  end if;
  update public.education_fee_structures
  set status = 'archived', archived_by = auth.uid(), archived_at = now(),
      archive_reason = btrim(p_reason), updated_at = now()
  where org_id = p_org_id and id = p_structure_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_org_id, auth.uid(), 'fee_structure_archived', 'education_fee_structure', p_structure_id,
    jsonb_build_object('reason', btrim(p_reason), 'version', structure_row.version));
  return true;
end;
$$;

revoke all on function public.education_fee_category_save(uuid, uuid, uuid, text, text, text, text, numeric, text, text, text, boolean, text, numeric, uuid, smallint, text, boolean)
  from public, anon;
grant execute on function public.education_fee_category_save(uuid, uuid, uuid, text, text, text, text, numeric, text, text, text, boolean, text, numeric, uuid, smallint, text, boolean)
  to authenticated;
revoke all on function public.education_fee_structure_save(uuid, uuid, uuid, uuid, uuid, uuid, text, text, date, date, uuid, jsonb)
  from public, anon;
grant execute on function public.education_fee_structure_save(uuid, uuid, uuid, uuid, uuid, uuid, text, text, date, date, uuid, jsonb)
  to authenticated;
revoke all on function public.education_fee_structure_submit(uuid, uuid) from public, anon;
grant execute on function public.education_fee_structure_submit(uuid, uuid) to authenticated;
revoke all on function public.education_fee_structure_review(uuid, uuid, text, text) from public, anon;
grant execute on function public.education_fee_structure_review(uuid, uuid, text, text) to authenticated;
revoke all on function public.education_fee_structure_publish(uuid, uuid) from public, anon;
grant execute on function public.education_fee_structure_publish(uuid, uuid) to authenticated;
revoke all on function public.education_fee_structure_archive(uuid, uuid, text) from public, anon;
grant execute on function public.education_fee_structure_archive(uuid, uuid, text) to authenticated;

commit;
