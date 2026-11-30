begin;

create table if not exists public.education_fee_payment_plans (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  charge_id uuid not null,
  student_id uuid not null,
  planned_amount numeric(12, 2) not null check (planned_amount > 0),
  installment_count smallint not null check (installment_count between 2 and 36),
  interval_months smallint not null check (interval_months between 1 and 12),
  first_due_on date not null,
  status text not null default 'active' check (status in ('active', 'cancelled')),
  cancellation_reason text check (cancellation_reason is null or char_length(cancellation_reason) between 3 and 500),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  cancelled_by uuid references auth.users(id) on delete set null,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, branch_id, student_id)
    references public.education_students(org_id, branch_id, id) on delete restrict,
  foreign key (org_id, charge_id)
    references public.education_fee_charges(org_id, id) on delete restrict,
  check (
    (status = 'active' and cancellation_reason is null and cancelled_by is null and cancelled_at is null)
    or (status = 'cancelled' and cancellation_reason is not null and cancelled_by is not null and cancelled_at is not null)
  )
);

create unique index if not exists education_fee_payment_plans_active_charge_idx
  on public.education_fee_payment_plans (org_id, charge_id)
  where status = 'active';
create index if not exists education_fee_payment_plans_branch_created_idx
  on public.education_fee_payment_plans (org_id, branch_id, created_at desc);

create table if not exists public.education_fee_payment_plan_installments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  plan_id uuid not null,
  installment_number smallint not null check (installment_number between 1 and 36),
  due_on date not null,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, plan_id, installment_number),
  foreign key (org_id, plan_id)
    references public.education_fee_payment_plans(org_id, id) on delete cascade
);

create index if not exists education_fee_payment_plan_installments_plan_due_idx
  on public.education_fee_payment_plan_installments (org_id, plan_id, due_on, installment_number);

alter table public.education_fee_payment_plans enable row level security;
alter table public.education_fee_payment_plan_installments enable row level security;

create policy "education fee payment plans read"
  on public.education_fee_payment_plans for select
  using (public.education_can_access_branch(org_id, branch_id, 'education_finance', 'view'));

create policy "education fee payment plan installments read"
  on public.education_fee_payment_plan_installments for select
  using (
    exists (
      select 1
      from public.education_fee_payment_plans plan
      where plan.org_id = education_fee_payment_plan_installments.org_id
        and plan.id = education_fee_payment_plan_installments.plan_id
        and public.education_can_access_branch(plan.org_id, plan.branch_id, 'education_finance', 'view')
    )
  );

grant select on public.education_fee_payment_plans, public.education_fee_payment_plan_installments to authenticated;
revoke insert, update, delete on public.education_fee_payment_plans, public.education_fee_payment_plan_installments from authenticated;
revoke all on public.education_fee_payment_plans, public.education_fee_payment_plan_installments from anon;

create or replace function public.education_fee_payment_plan_create(
  p_org_id uuid,
  p_charge_id uuid,
  p_installment_count integer,
  p_first_due_on date,
  p_interval_months integer
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  charge_row public.education_fee_charges%rowtype;
  outstanding_amount numeric(12, 2);
  regular_installment_amount numeric(12, 2);
  installment_amount numeric(12, 2);
  plan_id uuid;
  installment_number integer;
begin
  if auth.uid() is null or p_org_id is null or p_charge_id is null
    or p_installment_count is null or p_installment_count not between 2 and 36
    or p_first_due_on is null or p_first_due_on < current_date
    or p_interval_months is null or p_interval_months not between 1 and 12 then
    raise exception 'Payment plan details are invalid.' using errcode = '22023';
  end if;

  select * into charge_row
  from public.education_fee_charges
  where org_id = p_org_id and id = p_charge_id
  for update;
  if not found then
    raise exception 'The fee charge was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, charge_row.branch_id, 'education_finance', 'create') then
    raise exception 'You are not authorized to create payment plans at this campus.' using errcode = '42501';
  end if;

  select balances.balance into outstanding_amount
  from public.education_get_open_fee_charge_balances(p_org_id, array[charge_row.branch_id], 1000) balances
  where balances.id = p_charge_id;
  if outstanding_amount is null or outstanding_amount <= 0 then
    raise exception 'A payment plan requires an outstanding fee balance.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.education_fee_payment_plans plan
    where plan.org_id = p_org_id and plan.charge_id = p_charge_id and plan.status = 'active'
  ) then
    raise exception 'An active payment plan already exists for this fee charge.' using errcode = '23505';
  end if;

  insert into public.education_fee_payment_plans (
    org_id, branch_id, charge_id, student_id, planned_amount,
    installment_count, interval_months, first_due_on, created_by
  ) values (
    p_org_id, charge_row.branch_id, charge_row.id, charge_row.student_id, outstanding_amount,
    p_installment_count, p_interval_months, p_first_due_on, auth.uid()
  ) returning id into plan_id;

  regular_installment_amount := round(outstanding_amount / p_installment_count, 2);
  for installment_number in 1..p_installment_count loop
    installment_amount := case
      when installment_number = p_installment_count
        then outstanding_amount - regular_installment_amount * (p_installment_count - 1)
      else regular_installment_amount
    end;
    insert into public.education_fee_payment_plan_installments (
      org_id, plan_id, installment_number, due_on, amount
    ) values (
      p_org_id, plan_id, installment_number,
      (p_first_due_on + make_interval(months => (installment_number - 1) * p_interval_months))::date,
      installment_amount
    );
  end loop;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_fee_payment_plan_created',
    'education_fee_payment_plan', plan_id,
    jsonb_build_object(
      'branch_id', charge_row.branch_id,
      'charge_id', charge_row.id,
      'planned_amount', outstanding_amount,
      'installment_count', p_installment_count,
      'interval_months', p_interval_months,
      'first_due_on', p_first_due_on
    )
  );
  return plan_id;
end;
$$;

revoke all on function public.education_fee_payment_plan_create(uuid, uuid, integer, date, integer)
  from public, anon;
grant execute on function public.education_fee_payment_plan_create(uuid, uuid, integer, date, integer)
  to authenticated;

create or replace function public.education_fee_payment_plan_cancel(
  p_org_id uuid,
  p_plan_id uuid,
  p_reason text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  plan_row public.education_fee_payment_plans%rowtype;
begin
  if auth.uid() is null or p_org_id is null or p_plan_id is null
    or p_reason is null or char_length(btrim(p_reason)) not between 3 and 500 then
    raise exception 'Payment plan cancellation details are invalid.' using errcode = '22023';
  end if;
  select * into plan_row
  from public.education_fee_payment_plans
  where org_id = p_org_id and id = p_plan_id
  for update;
  if not found then
    raise exception 'The payment plan was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, plan_row.branch_id, 'education_finance', 'edit') then
    raise exception 'You are not authorized to cancel payment plans at this campus.' using errcode = '42501';
  end if;
  if plan_row.status <> 'active' then
    raise exception 'Only active payment plans can be cancelled.' using errcode = '22023';
  end if;

  update public.education_fee_payment_plans
  set status = 'cancelled',
      cancellation_reason = btrim(p_reason),
      cancelled_by = auth.uid(),
      cancelled_at = now(),
      updated_at = now()
  where org_id = p_org_id and id = p_plan_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_fee_payment_plan_cancelled',
    'education_fee_payment_plan', p_plan_id,
    jsonb_build_object('branch_id', plan_row.branch_id, 'charge_id', plan_row.charge_id, 'reason', btrim(p_reason))
  );
  return true;
end;
$$;

revoke all on function public.education_fee_payment_plan_cancel(uuid, uuid, text)
  from public, anon;
grant execute on function public.education_fee_payment_plan_cancel(uuid, uuid, text)
  to authenticated;

commit;
