begin;

create or replace function public.education_accounting_post_source_event(
  p_org_id uuid,
  p_branch_id uuid,
  p_source_type text,
  p_source_record_id uuid,
  p_entry_date date,
  p_amount numeric,
  p_description text,
  p_reference text,
  p_payment_method text,
  p_expense_category text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  debit_account_id uuid;
  credit_account_id uuid;
  receivable_account_id uuid;
  income_account_id uuid;
  payable_account_id uuid;
  period_row public.education_accounting_periods%rowtype;
  fiscal_row public.education_accounting_fiscal_years%rowtype;
  journal_number_value bigint;
  journal_id uuid;
  permission_module text;
  permission_action text;
  debit_description text;
  credit_description text;
begin
  if auth.uid() is null or p_org_id is null or p_branch_id is null
    or p_source_type is null or p_source_record_id is null or p_entry_date is null
    or p_amount is null or p_amount <= 0 or p_amount > 999999999999.99
    or p_amount <> round(p_amount, 2)
    or p_source_type not in (
      'fee_charge', 'fee_payment', 'fee_charge_void', 'expense_approved', 'expense_paid'
    ) then
    raise exception 'Automated journal source details are invalid.'
      using errcode = '22023';
  end if;

  permission_module := case when p_source_type like 'expense_%' then 'education_expenses' else 'education_finance' end;
  permission_action := case
    when p_source_type in ('fee_charge', 'fee_payment') then 'create'
    when p_source_type in ('fee_charge_void', 'expense_paid') then 'edit'
    else 'approve'
  end;
  if not public.education_can_access_branch(p_org_id, p_branch_id, permission_module, permission_action) then
    raise exception 'The source transaction is not authorized for accounting posting.'
      using errcode = '42501';
  end if;

  select id into journal_id
  from public.education_accounting_journals
  where org_id = p_org_id
    and source_module = p_source_type
    and source_record_id = p_source_record_id;
  if found then return journal_id; end if;

  select fiscal.* into fiscal_row
  from public.education_accounting_fiscal_years fiscal
  join public.education_accounting_periods period
    on period.org_id = fiscal.org_id and period.fiscal_year_id = fiscal.id
  where fiscal.org_id = p_org_id
    and fiscal.status = 'open'
    and period.status = 'open'
    and p_entry_date between fiscal.starts_on and fiscal.ends_on
    and p_entry_date between period.starts_on and period.ends_on
  for share of fiscal, period;
  if not found then
    raise exception 'Automated journal posting requires an open fiscal period for the transaction date.'
      using errcode = '22023';
  end if;
  select * into period_row
  from public.education_accounting_periods
  where org_id = p_org_id and fiscal_year_id = fiscal_row.id
    and p_entry_date between starts_on and ends_on
    and status = 'open';
  if not found then
    raise exception 'No open accounting period covers the transaction date.'
      using errcode = '22023';
  end if;

  if p_source_type in ('fee_charge', 'fee_payment', 'fee_charge_void') then
    select account_id into receivable_account_id
    from public.education_accounting_source_mappings
    where org_id = p_org_id and branch_id = p_branch_id
      and source_type = 'fee_receivable' and source_key = '';
    if not found then
      raise exception 'Configure a student receivable account in Education Accounting Settings before recording fees.'
        using errcode = '23514';
    end if;
  end if;

  if p_source_type in ('fee_charge', 'fee_charge_void') then
    select coalesce(item.income_account_id, category.income_account_id)
    into income_account_id
    from public.education_fee_charges charge
    left join public.education_fee_structure_items item
      on item.org_id = charge.org_id and item.id = charge.structure_item_id
    left join public.education_fee_categories category
      on category.org_id = charge.org_id and category.id = charge.fee_category_id
    where charge.org_id = p_org_id
      and charge.id = p_source_record_id
      and charge.branch_id = p_branch_id;

    if income_account_id is null then
      select account_id into income_account_id
      from public.education_accounting_source_mappings
      where org_id = p_org_id and branch_id = p_branch_id
        and source_type = 'fee_income' and source_key = '';
    end if;
    if income_account_id is null then
      raise exception 'Configure an income account on the fee item or in Education Accounting Settings before recording fees.'
        using errcode = '23514';
    end if;
  end if;

  if p_source_type in ('expense_approved', 'expense_paid') then
    select account_id into payable_account_id
    from public.education_accounting_source_mappings
    where org_id = p_org_id and branch_id = p_branch_id
      and source_type = 'expense_payable' and source_key = '';
    if not found then
      raise exception 'Configure an expense payable account in Education Accounting Settings before approving expenses.'
        using errcode = '23514';
    end if;
  end if;

  if p_source_type = 'fee_charge' then
    debit_account_id := receivable_account_id;
    credit_account_id := income_account_id;
    debit_description := 'Student fee receivable';
    credit_description := 'Student fee income';
  elsif p_source_type = 'fee_charge_void' then
    debit_account_id := income_account_id;
    credit_account_id := receivable_account_id;
    debit_description := 'Reversal of voided student fee income';
    credit_description := 'Reversal of voided student fee receivable';
  elsif p_source_type = 'fee_payment' then
    select account_id into debit_account_id
    from public.education_accounting_source_mappings
    where org_id = p_org_id and branch_id = p_branch_id
      and source_type = 'payment_account' and source_key = p_payment_method;
    if not found then
      raise exception 'Configure an account for this payment method in Education Accounting Settings before recording the payment.'
        using errcode = '23514';
    end if;
    credit_account_id := receivable_account_id;
    debit_description := 'Fee payment received';
    credit_description := 'Student receivable settled';
  elsif p_source_type = 'expense_approved' then
    select account_id into debit_account_id
    from public.education_accounting_source_mappings
    where org_id = p_org_id and branch_id = p_branch_id
      and source_type = 'expense_category'
      and source_key = lower(btrim(coalesce(p_expense_category, '')));
    if not found then
      raise exception 'Map this expense category in Education Accounting Settings before approving the expense.'
        using errcode = '23514';
    end if;
    credit_account_id := payable_account_id;
    debit_description := 'Approved education expense';
    credit_description := 'Expense payable recognized';
  else
    select account_id into credit_account_id
    from public.education_accounting_source_mappings
    where org_id = p_org_id and branch_id = p_branch_id
      and source_type = 'payment_account' and source_key = p_payment_method;
    if not found then
      raise exception 'Configure an account for this payment method in Education Accounting Settings before paying the expense.'
        using errcode = '23514';
    end if;
    debit_account_id := payable_account_id;
    debit_description := 'Expense payable settled';
    credit_description := 'Expense payment';
  end if;

  if not exists (
    select 1
    from public.education_accounting_accounts account
    where account.org_id = p_org_id
      and account.id = debit_account_id
      and account.is_active
      and (account.branch_id is null or account.branch_id = p_branch_id)
  ) or not exists (
    select 1
    from public.education_accounting_accounts account
    where account.org_id = p_org_id
      and account.id = credit_account_id
      and account.is_active
      and (account.branch_id is null or account.branch_id = p_branch_id)
  ) then
    raise exception 'An automated journal mapping points to an inactive or unavailable account.'
      using errcode = '23514';
  end if;
  if p_source_type in ('fee_payment', 'expense_paid')
    and not exists (
      select 1
      from public.education_accounting_accounts account
      where account.org_id = p_org_id
        and account.id = case when p_source_type = 'fee_payment' then debit_account_id else credit_account_id end
        and account.is_cash_account
    ) then
    raise exception 'Mapped payment accounts must remain marked as cash or bank accounts.'
      using errcode = '23514';
  end if;

  insert into public.education_accounting_journal_sequences as seq (org_id, last_number)
  values (p_org_id, 1)
  on conflict (org_id) do update
    set last_number = seq.last_number + 1,
        updated_at = now()
  returning last_number into journal_number_value;

  insert into public.education_accounting_journals (
    org_id, journal_number, branch_id, fiscal_year_id, period_id, entry_date,
    reference, description, source_module, source_record_id, status,
    total_debit, total_credit, created_by
  ) values (
    p_org_id, journal_number_value, p_branch_id, fiscal_row.id, period_row.id, p_entry_date,
    nullif(btrim(p_reference), ''), left(btrim(p_description), 300),
    p_source_type, p_source_record_id, 'draft', p_amount, p_amount, auth.uid()
  ) returning id into journal_id;

  insert into public.education_accounting_journal_lines (
    org_id, journal_id, line_number, account_id, description, debit, credit
  ) values
    (p_org_id, journal_id, 1, debit_account_id, debit_description, p_amount, 0),
    (p_org_id, journal_id, 2, credit_account_id, credit_description, 0, p_amount);

  update public.education_accounting_journals
  set status = 'posted', posted_by = auth.uid(), posted_at = now(), updated_at = now()
  where org_id = p_org_id and id = journal_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_source_journal_posted',
    'education_accounting_journal', journal_id,
    jsonb_build_object(
      'source_type', p_source_type,
      'source_record_id', p_source_record_id,
      'branch_id', p_branch_id,
      'entry_date', p_entry_date,
      'amount', p_amount,
      'journal_number', journal_number_value,
      'income_account_id', case when p_source_type in ('fee_charge', 'fee_charge_void') then income_account_id else null end
    )
  );
  return journal_id;
end;
$$;

revoke all on function public.education_accounting_post_source_event(uuid, uuid, text, uuid, date, numeric, text, text, text, text)
  from public, anon, authenticated;

commit;
