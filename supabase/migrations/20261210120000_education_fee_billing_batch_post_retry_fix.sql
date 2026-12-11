begin;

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
  if not public.education_can_access_branch(p_org_id, batch_row.branch_id, 'education_finance', 'create') then
    raise exception 'You are not authorized to post billing batches at this campus.' using errcode = '42501';
  end if;
  if batch_row.status = 'posted' then
    select count(*)::integer into posted_count
    from public.education_fee_billing_batch_items item
    where item.org_id = p_org_id
      and item.batch_id = p_batch_id
      and item.item_status = 'posted';
    return posted_count;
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
