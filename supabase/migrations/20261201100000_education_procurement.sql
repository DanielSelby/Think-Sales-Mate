begin;

create sequence if not exists public.education_procurement_request_number_seq;
create sequence if not exists public.education_procurement_receipt_number_seq;

create table if not exists public.education_procurement_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  request_number bigint not null default nextval('public.education_procurement_request_number_seq'),
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  justification text not null check (char_length(btrim(justification)) between 1 and 2000),
  needed_by date,
  status text not null default 'draft' check (status in (
    'draft', 'pending_approval', 'approved', 'rejected', 'converted', 'cancelled'
  )),
  requested_by uuid not null references auth.users(id) on delete restrict,
  submitted_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  purchase_id uuid references public.purchases(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, branch_id, request_number),
  unique (purchase_id),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict,
  check (review_note is null or char_length(review_note) <= 2000)
);

create table if not exists public.education_procurement_request_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  request_id uuid not null,
  product_id uuid not null references public.products(id) on delete restrict,
  description text not null check (char_length(btrim(description)) between 1 and 240),
  quantity numeric(12, 3) not null check (quantity > 0),
  unit text not null default 'pcs' check (char_length(btrim(unit)) between 1 and 32),
  estimated_unit_price numeric(12, 2) not null check (estimated_unit_price >= 0),
  created_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, request_id)
    references public.education_procurement_requests(org_id, id) on delete cascade
);

create table if not exists public.education_procurement_goods_receipts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  purchase_id uuid not null references public.purchases(id) on delete restrict,
  receipt_number bigint not null default nextval('public.education_procurement_receipt_number_seq'),
  delivery_reference text,
  notes text,
  received_by uuid not null references auth.users(id) on delete restrict,
  received_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, branch_id, receipt_number),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict
);

create table if not exists public.education_procurement_goods_receipt_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  receipt_id uuid not null,
  purchase_item_id uuid not null references public.purchase_items(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity_received numeric(12, 3) not null check (quantity_received > 0),
  notes text,
  created_at timestamptz not null default now(),
  unique (org_id, id),
  unique (receipt_id, purchase_item_id),
  foreign key (org_id, receipt_id)
    references public.education_procurement_goods_receipts(org_id, id) on delete cascade
);

create table if not exists public.education_procurement_supplier_invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  purchase_id uuid not null references public.purchases(id) on delete restrict,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  invoice_number text not null check (char_length(btrim(invoice_number)) between 1 and 120),
  invoice_date date not null,
  due_date date,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  tax_amount numeric(12, 2) not null default 0 check (tax_amount >= 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  shipping_amount numeric(12, 2) not null default 0 check (shipping_amount >= 0),
  total numeric(12, 2) not null check (total > 0),
  status text not null default 'pending_review' check (status in (
    'pending_review', 'disputed', 'approved', 'rejected', 'partially_paid', 'paid', 'voided'
  )),
  match_status text not null default 'pending' check (match_status in (
    'pending', 'matched', 'quantity_mismatch', 'price_mismatch', 'totals_mismatch', 'unreceived_goods'
  )),
  notes text,
  recorded_by uuid not null references auth.users(id) on delete restrict,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict,
  check (due_date is null or due_date >= invoice_date),
  check (notes is null or char_length(notes) <= 2000)
);

create unique index if not exists education_procurement_supplier_invoice_unique_idx
  on public.education_procurement_supplier_invoices (org_id, supplier_id, lower(btrim(invoice_number)))
  where status <> 'voided';
create index if not exists education_procurement_invoice_purchase_idx
  on public.education_procurement_supplier_invoices (org_id, purchase_id, status);

create table if not exists public.education_procurement_supplier_invoice_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null,
  purchase_item_id uuid not null references public.purchase_items(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0),
  created_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, invoice_id)
    references public.education_procurement_supplier_invoices(org_id, id) on delete cascade
);

create table if not exists public.education_procurement_supplier_invoice_payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null,
  purchase_id uuid not null references public.purchases(id) on delete restrict,
  request_key uuid not null,
  amount numeric(12, 2) not null check (amount > 0),
  bank_account_id uuid not null references public.bank_accounts(id) on delete restrict,
  bank_transaction_id uuid not null references public.bank_transactions(id) on delete restrict,
  journal_id uuid references public.journal_entries(id) on delete set null,
  recorded_by uuid not null references auth.users(id) on delete restrict,
  paid_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, request_key),
  foreign key (org_id, invoice_id)
    references public.education_procurement_supplier_invoices(org_id, id) on delete restrict
);

create index if not exists education_procurement_requests_branch_status_idx
  on public.education_procurement_requests (org_id, branch_id, status, created_at desc);
create index if not exists education_procurement_request_items_request_idx
  on public.education_procurement_request_items (org_id, request_id);
create index if not exists education_procurement_goods_receipts_purchase_idx
  on public.education_procurement_goods_receipts (org_id, purchase_id, received_at desc);
create index if not exists education_procurement_invoice_payments_invoice_idx
  on public.education_procurement_supplier_invoice_payments (org_id, invoice_id, paid_at desc);

create or replace function public.education_procurement_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger education_procurement_requests_touch_updated_at
  before update on public.education_procurement_requests
  for each row execute function public.education_procurement_touch_updated_at();
create trigger education_procurement_invoices_touch_updated_at
  before update on public.education_procurement_supplier_invoices
  for each row execute function public.education_procurement_touch_updated_at();

alter table public.education_procurement_requests enable row level security;
alter table public.education_procurement_request_items enable row level security;
alter table public.education_procurement_goods_receipts enable row level security;
alter table public.education_procurement_goods_receipt_items enable row level security;
alter table public.education_procurement_supplier_invoices enable row level security;
alter table public.education_procurement_supplier_invoice_items enable row level security;
alter table public.education_procurement_supplier_invoice_payments enable row level security;

create policy "education procurement requests read"
  on public.education_procurement_requests for select
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'approve')
    or (
      requested_by = auth.uid()
      and (
        public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'create')
        or public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'edit')
      )
    )
  );
create policy "education procurement request items read"
  on public.education_procurement_request_items for select
  using (exists (
    select 1 from public.education_procurement_requests request
    where request.org_id = education_procurement_request_items.org_id
      and request.id = education_procurement_request_items.request_id
      and (
        public.education_can_access_branch(request.org_id, request.branch_id, 'education_procurement', 'view')
        or public.education_can_access_branch(request.org_id, request.branch_id, 'education_procurement', 'approve')
        or (
          request.requested_by = auth.uid()
          and (
            public.education_can_access_branch(request.org_id, request.branch_id, 'education_procurement', 'create')
            or public.education_can_access_branch(request.org_id, request.branch_id, 'education_procurement', 'edit')
          )
        )
      )
  ));
create policy "education procurement receipts read"
  on public.education_procurement_goods_receipts for select
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'view')
    or (
      received_by = auth.uid()
      and public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'create')
    )
  );
create policy "education procurement receipt items read"
  on public.education_procurement_goods_receipt_items for select
  using (exists (
    select 1 from public.education_procurement_goods_receipts receipt
    where receipt.org_id = education_procurement_goods_receipt_items.org_id
      and receipt.id = education_procurement_goods_receipt_items.receipt_id
      and (
        public.education_can_access_branch(receipt.org_id, receipt.branch_id, 'education_procurement', 'view')
        or (
          receipt.received_by = auth.uid()
          and public.education_can_access_branch(receipt.org_id, receipt.branch_id, 'education_procurement', 'create')
        )
      )
  ));
create policy "education procurement invoices read"
  on public.education_procurement_supplier_invoices for select
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'edit')
    or public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'approve')
    or (
      recorded_by = auth.uid()
      and public.education_can_access_branch(org_id, branch_id, 'education_procurement', 'create')
    )
  );
create policy "education procurement invoice items read"
  on public.education_procurement_supplier_invoice_items for select
  using (exists (
    select 1 from public.education_procurement_supplier_invoices invoice
    where invoice.org_id = education_procurement_supplier_invoice_items.org_id
      and invoice.id = education_procurement_supplier_invoice_items.invoice_id
      and (
        public.education_can_access_branch(invoice.org_id, invoice.branch_id, 'education_procurement', 'view')
        or public.education_can_access_branch(invoice.org_id, invoice.branch_id, 'education_procurement', 'edit')
        or public.education_can_access_branch(invoice.org_id, invoice.branch_id, 'education_procurement', 'approve')
        or (
          invoice.recorded_by = auth.uid()
          and public.education_can_access_branch(invoice.org_id, invoice.branch_id, 'education_procurement', 'create')
        )
      )
  ));
create policy "education procurement invoice payments read"
  on public.education_procurement_supplier_invoice_payments for select
  using (exists (
    select 1 from public.education_procurement_supplier_invoices invoice
    where invoice.org_id = education_procurement_supplier_invoice_payments.org_id
      and invoice.id = education_procurement_supplier_invoice_payments.invoice_id
      and (
        public.education_can_access_branch(invoice.org_id, invoice.branch_id, 'education_procurement', 'view')
        or public.education_can_access_branch(invoice.org_id, invoice.branch_id, 'education_procurement', 'edit')
        or public.education_can_access_branch(invoice.org_id, invoice.branch_id, 'education_procurement', 'approve')
        or (
          invoice.recorded_by = auth.uid()
          and public.education_can_access_branch(invoice.org_id, invoice.branch_id, 'education_procurement', 'create')
        )
      )
  ));

revoke insert, update, delete, truncate on
  public.education_procurement_requests,
  public.education_procurement_request_items,
  public.education_procurement_goods_receipts,
  public.education_procurement_goods_receipt_items,
  public.education_procurement_supplier_invoices,
  public.education_procurement_supplier_invoice_items,
  public.education_procurement_supplier_invoice_payments
from anon, authenticated;
grant select on
  public.education_procurement_requests,
  public.education_procurement_request_items,
  public.education_procurement_goods_receipts,
  public.education_procurement_goods_receipt_items,
  public.education_procurement_supplier_invoices,
  public.education_procurement_supplier_invoice_items,
  public.education_procurement_supplier_invoice_payments
to authenticated;

create or replace function public.education_procurement_create_request(
  p_org_id uuid,
  p_branch_id uuid,
  p_supplier_id uuid,
  p_title text,
  p_justification text,
  p_needed_by date,
  p_items jsonb
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  request_id uuid;
  request_number bigint;
  item jsonb;
  product_row public.products%rowtype;
  item_count integer := 0;
begin
  if auth.uid() is null
    or not public.education_can_access_branch(p_org_id, p_branch_id, 'education_procurement', 'create') then
    raise exception 'You are not authorized to create a procurement request for this campus.'
      using errcode = '42501';
  end if;
  if nullif(btrim(p_title), '') is null or char_length(btrim(p_title)) > 160
    or nullif(btrim(p_justification), '') is null or char_length(btrim(p_justification)) > 2000 then
    raise exception 'Enter a valid title and justification.'
      using errcode = '22023';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Request items must be provided as an array.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'Add between 1 and 100 request items.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.suppliers supplier
    where supplier.org_id = p_org_id and supplier.id = p_supplier_id and supplier.status = 'active'
  ) then
    raise exception 'Select an active supplier belonging to this organization.'
      using errcode = '22023';
  end if;

  insert into public.education_procurement_requests (
    org_id, branch_id, supplier_id, request_number, title, justification, needed_by, requested_by
  ) values (
    p_org_id, p_branch_id, p_supplier_id,
    nextval('public.education_procurement_request_number_seq'),
    btrim(p_title), btrim(p_justification), p_needed_by, auth.uid()
  ) returning id, education_procurement_requests.request_number
    into request_id, request_number;

  for item in select value from jsonb_array_elements(p_items)
  loop
    if coalesce(item->>'quantity', '') !~ '^[0-9]+([.][0-9]{1,3})?$'
      or coalesce(item->>'estimated_unit_price', '') !~ '^[0-9]+([.][0-9]{1,2})?$'
      or nullif(btrim(item->>'unit'), '') is null
      or char_length(btrim(item->>'unit')) > 32 then
      raise exception 'One or more request lines have invalid quantity, unit, or estimated price.'
        using errcode = '22023';
    end if;
    select * into product_row
    from public.products
    where id = (item->>'product_id')::uuid
      and org_id = p_org_id
      and (location_id is null or location_id = p_branch_id)
      and is_active
      and status = 'active'
      and allow_purchase;
    if not found then
      raise exception 'Each requested product must be active, purchasable, and belong to this organization.'
        using errcode = '22023';
    end if;
    insert into public.education_procurement_request_items (
      org_id, request_id, product_id, description, quantity, unit, estimated_unit_price
    ) values (
      p_org_id, request_id, product_row.id,
      coalesce(nullif(btrim(item->>'description'), ''), product_row.name),
      (item->>'quantity')::numeric,
      btrim(item->>'unit'),
      (item->>'estimated_unit_price')::numeric
    );
    item_count := item_count + 1;
  end loop;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_procurement_request_created',
    'education_procurement_request', request_id,
    jsonb_build_object('branch_id', p_branch_id, 'request_number', request_number, 'item_count', item_count)
  );
  return request_id;
end;
$$;

create or replace function public.education_procurement_submit_request(p_org_id uuid, p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  request_row public.education_procurement_requests%rowtype;
begin
  select * into request_row
  from public.education_procurement_requests
  where org_id = p_org_id and id = p_request_id
  for update;
  if not found then
    raise exception 'The procurement request was not found.' using errcode = 'P0002';
  end if;
  if auth.uid() is null or request_row.requested_by <> auth.uid()
    or not public.education_can_access_branch(p_org_id, request_row.branch_id, 'education_procurement', 'edit') then
    raise exception 'You are not authorized to submit this request.'
      using errcode = '42501';
  end if;
  if request_row.status <> 'draft' then
    raise exception 'Only draft procurement requests can be submitted.'
      using errcode = '22023';
  end if;
  update public.education_procurement_requests
  set status = 'pending_approval', submitted_at = now()
  where org_id = p_org_id and id = p_request_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_org_id, auth.uid(), 'education_procurement_request_submitted',
    'education_procurement_request', p_request_id,
    jsonb_build_object('branch_id', request_row.branch_id, 'request_number', request_row.request_number));
  return p_request_id;
end;
$$;

create or replace function public.education_procurement_review_request(
  p_org_id uuid,
  p_request_id uuid,
  p_decision text,
  p_note text default null
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  request_row public.education_procurement_requests%rowtype;
  created_purchase_id uuid;
  created_purchase_number integer;
  item_total numeric(12, 2);
  item record;
  inventory_account_id uuid;
  payable_account_id uuid;
begin
  if p_decision is null or p_decision not in ('approved', 'rejected')
    or char_length(coalesce(p_note, '')) > 2000 then
    raise exception 'Choose approve or reject and provide a valid review note.'
      using errcode = '22023';
  end if;
  select * into request_row
  from public.education_procurement_requests
  where org_id = p_org_id and id = p_request_id
  for update;
  if not found then
    raise exception 'The procurement request was not found.' using errcode = 'P0002';
  end if;
  if request_row.status <> 'pending_approval'
    or request_row.requested_by = auth.uid()
    or not public.education_can_access_branch(p_org_id, request_row.branch_id, 'education_procurement', 'approve') then
    raise exception 'You are not authorized to review this procurement request.'
      using errcode = '42501';
  end if;
  if p_decision = 'approved' and not exists (
    select 1 from public.suppliers supplier
    where supplier.org_id = p_org_id
      and supplier.id = request_row.supplier_id
      and supplier.status = 'active'
  ) then
    raise exception 'The selected supplier is no longer active; reject this request and create a new one.'
      using errcode = '22023';
  end if;

  if p_decision = 'rejected' then
    update public.education_procurement_requests
    set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(btrim(p_note), '')
    where org_id = p_org_id and id = p_request_id;
    insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
    values (p_org_id, auth.uid(), 'education_procurement_request_rejected',
      'education_procurement_request', p_request_id,
      jsonb_build_object('branch_id', request_row.branch_id, 'request_number', request_row.request_number, 'note', p_note));
    return p_request_id;
  end if;

  select coalesce(sum(round(quantity * estimated_unit_price, 2)), 0)::numeric(12, 2)
    into item_total
  from public.education_procurement_request_items
  where org_id = p_org_id and request_id = p_request_id;
  if item_total <= 0 then
    raise exception 'The request has no items with a valid estimated value.'
      using errcode = '22023';
  end if;
  insert into public.purchases (
    org_id, supplier_id, status, purchase_date, expected_delivery_date,
    location_id, subtotal, discount_amount, tax_amount, shipping_cost, total,
    purchase_note, internal_note, created_by
  ) values (
    p_org_id, request_row.supplier_id, 'ordered', current_date, request_row.needed_by,
    request_row.branch_id, item_total, 0, 0, 0, item_total,
    request_row.title, request_row.justification, auth.uid()
  ) returning id, purchase_number into created_purchase_id, created_purchase_number;

  for item in
    select request_item.*, product.unit as product_unit
    from public.education_procurement_request_items request_item
    join public.products product
      on product.org_id = request_item.org_id and product.id = request_item.product_id
    where request_item.org_id = p_org_id and request_item.request_id = p_request_id
    order by request_item.created_at, request_item.id
  loop
    insert into public.purchase_items (
      purchase_id, org_id, product_id, quantity, quantity_received, unit,
      unit_price, discount_percent, tax_percent, line_total
    ) values (
      created_purchase_id, p_org_id, item.product_id, item.quantity, 0,
      coalesce(nullif(item.unit, ''), nullif(item.product_unit, ''), 'pcs'),
      item.estimated_unit_price, 0, 0,
      round(item.quantity * item.estimated_unit_price, 2)
    );
  end loop;

  select id into inventory_account_id
  from public.accounting_accounts
  where org_id = p_org_id and is_active and type = 'asset'
    and (name ilike '%inventory%' or name ilike '%stock%')
  order by case when name ilike '%inventory%' then 0 else 1 end
  limit 1;
  select id into payable_account_id
  from public.accounting_accounts
  where org_id = p_org_id and is_active and type = 'liability'
    and (name ilike '%payable%' or name ilike '%supplier%')
  order by case when name ilike '%accounts payable%' then 0 else 1 end
  limit 1;
  if inventory_account_id is null or payable_account_id is null then
    raise exception 'Configure active inventory and supplier payable accounts before approving this request.'
      using errcode = '22023';
  end if;
  select public.post_operational_journal(
    p_org_id, current_date, request_row.branch_id,
    'Purchase order from education requisition ' || request_row.request_number::text,
    'EDU-PO-' || created_purchase_number::text,
    'purchases', created_purchase_id::text,
    jsonb_build_array(
      jsonb_build_object('account_id', inventory_account_id, 'description', 'Inventory purchased', 'debit', item_total, 'credit', 0),
      jsonb_build_object('account_id', payable_account_id, 'description', 'Supplier payable', 'debit', 0, 'credit', item_total)
    ),
    auth.uid()
  );
  update public.education_procurement_requests
  set status = 'converted', purchase_id = created_purchase_id,
      reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(btrim(p_note), '')
  where org_id = p_org_id and id = p_request_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_procurement_request_approved',
    'education_procurement_request', p_request_id,
    jsonb_build_object(
      'branch_id', request_row.branch_id,
      'request_number', request_row.request_number,
      'purchase_id', created_purchase_id,
      'purchase_number', created_purchase_number
    )
  );
  return created_purchase_id;
end;
$$;

create or replace function public.education_procurement_receive_goods(
  p_org_id uuid,
  p_purchase_id uuid,
  p_delivery_reference text,
  p_notes text,
  p_items jsonb
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  purchase_row public.purchases%rowtype;
  receipt_id uuid;
  receipt_number bigint;
  item jsonb;
  purchase_item_row public.purchase_items%rowtype;
  item_count integer := 0;
  all_received boolean;
begin
  select purchase.* into purchase_row
  from public.purchases purchase
  join public.education_procurement_requests request
    on request.org_id = purchase.org_id and request.purchase_id = purchase.id
  where purchase.org_id = p_org_id and purchase.id = p_purchase_id
  for update of purchase;
  if not found then
    raise exception 'The approved education purchase order was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, purchase_row.location_id, 'education_procurement', 'create') then
    raise exception 'You are not authorized to receive goods at this campus.' using errcode = '42501';
  end if;
  if purchase_row.status in ('draft', 'cancelled', 'received')
    or char_length(coalesce(p_delivery_reference, '')) > 120
    or char_length(coalesce(p_notes, '')) > 2000 then
    raise exception 'The purchase order or goods receipt details are invalid.'
      using errcode = '22023';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Goods receipt lines must be provided as an array.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'Add between 1 and 100 receipt lines.' using errcode = '22023';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_items) as lines(value)
    group by lines.value->>'purchase_item_id'
    having count(*) > 1
  ) then
    raise exception 'A purchase order line can only appear once per receipt.' using errcode = '22023';
  end if;

  insert into public.education_procurement_goods_receipts (
    org_id, branch_id, purchase_id, delivery_reference, notes, received_by
  ) values (
    p_org_id, purchase_row.location_id, p_purchase_id,
    nullif(btrim(p_delivery_reference), ''), nullif(btrim(p_notes), ''), auth.uid()
  ) returning id, education_procurement_goods_receipts.receipt_number
    into receipt_id, receipt_number;

  for item in select value from jsonb_array_elements(p_items)
  loop
    if coalesce(item->>'quantity', '') !~ '^[0-9]+([.][0-9]{1,3})?$'
      or (item->>'quantity')::numeric <= 0
      or char_length(coalesce(item->>'notes', '')) > 500 then
      raise exception 'Each receipt line needs a positive quantity and notes no longer than 500 characters.'
        using errcode = '22023';
    end if;
    select * into purchase_item_row
    from public.purchase_items
    where org_id = p_org_id
      and purchase_id = p_purchase_id
      and id = (item->>'purchase_item_id')::uuid
    for update;
    if not found then
      raise exception 'A received line does not belong to this purchase order.'
        using errcode = '22023';
    end if;
    if purchase_item_row.quantity_received + (item->>'quantity')::numeric > purchase_item_row.quantity then
      raise exception 'The receipt exceeds the remaining quantity on a purchase order line.'
        using errcode = '22023';
    end if;

    update public.purchase_items
    set quantity_received = quantity_received + (item->>'quantity')::numeric
    where id = purchase_item_row.id and org_id = p_org_id;
    perform public.adjust_product_stock_at_location(
      purchase_item_row.product_id, purchase_row.location_id, p_org_id, (item->>'quantity')::numeric
    );
    insert into public.education_procurement_goods_receipt_items (
      org_id, receipt_id, purchase_item_id, product_id, quantity_received, notes
    ) values (
      p_org_id, receipt_id, purchase_item_row.id, purchase_item_row.product_id,
      (item->>'quantity')::numeric, nullif(btrim(item->>'notes'), '')
    );
    item_count := item_count + 1;
  end loop;

  select bool_and(item.quantity_received >= item.quantity)
  into all_received
  from public.purchase_items item
  where item.org_id = p_org_id and item.purchase_id = p_purchase_id;
  update public.purchases
  set status = case when all_received then 'received'::public.purchase_status else 'partially_received'::public.purchase_status end,
      received_at = case when all_received then now() else null end
  where org_id = p_org_id and id = p_purchase_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_procurement_goods_received',
    'education_procurement_goods_receipt', receipt_id,
    jsonb_build_object('branch_id', purchase_row.location_id, 'purchase_id', p_purchase_id,
      'receipt_number', receipt_number, 'item_count', item_count)
  );
  return receipt_id;
end;
$$;

create or replace function public.education_procurement_record_supplier_invoice(
  p_org_id uuid,
  p_purchase_id uuid,
  p_invoice_number text,
  p_invoice_date date,
  p_due_date date,
  p_tax_amount numeric,
  p_discount_amount numeric,
  p_shipping_amount numeric,
  p_total numeric,
  p_notes text,
  p_items jsonb
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  purchase_row public.purchases%rowtype;
  invoice_id uuid;
  item jsonb;
  purchase_item_row public.purchase_items%rowtype;
  computed_subtotal numeric(12, 2) := 0;
  computed_total numeric(12, 2);
  match_status_value text := 'matched';
  existing_invoiced_quantity numeric(12, 3);
begin
  select purchase.* into purchase_row
  from public.purchases purchase
  join public.education_procurement_requests request
    on request.org_id = purchase.org_id and request.purchase_id = purchase.id
  where purchase.org_id = p_org_id and purchase.id = p_purchase_id
  for update of purchase;
  if not found then
    raise exception 'The approved education purchase order was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, purchase_row.location_id, 'education_procurement', 'create') then
    raise exception 'You are not authorized to register supplier invoices for this campus.' using errcode = '42501';
  end if;
  if nullif(btrim(p_invoice_number), '') is null
    or char_length(btrim(p_invoice_number)) > 120
    or p_invoice_date is null
    or (p_due_date is not null and p_due_date < p_invoice_date)
    or p_tax_amount is null or p_tax_amount < 0
    or p_discount_amount is null or p_discount_amount < 0
    or p_shipping_amount is null or p_shipping_amount < 0
    or p_total is null or p_total <= 0
    or char_length(coalesce(p_notes, '')) > 2000 then
    raise exception 'The supplier invoice details are invalid.'
      using errcode = '22023';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Invoice lines must be provided as an array.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'Add between 1 and 100 invoice lines.' using errcode = '22023';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_items) as lines(value)
    group by lines.value->>'purchase_item_id'
    having count(*) > 1
  ) then
    raise exception 'A purchase order line can only appear once per invoice.' using errcode = '22023';
  end if;

  insert into public.education_procurement_supplier_invoices (
    org_id, branch_id, purchase_id, supplier_id, invoice_number, invoice_date, due_date,
    subtotal, tax_amount, discount_amount, shipping_amount, total, status, match_status,
    notes, recorded_by
  ) values (
    p_org_id, purchase_row.location_id, p_purchase_id, purchase_row.supplier_id,
    btrim(p_invoice_number), p_invoice_date, p_due_date, 0, p_tax_amount,
    p_discount_amount, p_shipping_amount, p_total, 'pending_review', 'pending',
    nullif(btrim(p_notes), ''), auth.uid()
  ) returning id into invoice_id;

  for item in select value from jsonb_array_elements(p_items)
  loop
    if coalesce(item->>'quantity', '') !~ '^[0-9]+([.][0-9]{1,3})?$'
      or coalesce(item->>'unit_price', '') !~ '^[0-9]+([.][0-9]{1,2})?$'
      or (item->>'quantity')::numeric <= 0 then
      raise exception 'One or more invoice lines have invalid quantity or unit price.'
        using errcode = '22023';
    end if;
    select * into purchase_item_row
    from public.purchase_items
    where org_id = p_org_id and purchase_id = p_purchase_id
      and id = (item->>'purchase_item_id')::uuid
    for update;
    if not found then
      raise exception 'An invoice line does not belong to this purchase order.'
        using errcode = '22023';
    end if;
    select coalesce(sum(invoice_item.quantity), 0)
      into existing_invoiced_quantity
    from public.education_procurement_supplier_invoice_items invoice_item
    join public.education_procurement_supplier_invoices invoice
      on invoice.org_id = invoice_item.org_id and invoice.id = invoice_item.invoice_id
    where invoice.org_id = p_org_id
      and invoice.purchase_id = p_purchase_id
      and invoice_item.purchase_item_id = purchase_item_row.id
      and invoice.status not in ('rejected', 'voided');
    if existing_invoiced_quantity + (item->>'quantity')::numeric > purchase_item_row.quantity_received then
      match_status_value := 'quantity_mismatch';
    end if;
    if abs((item->>'unit_price')::numeric - purchase_item_row.unit_price) > 0.01
      and match_status_value = 'matched' then
      match_status_value := 'price_mismatch';
    end if;
    insert into public.education_procurement_supplier_invoice_items (
      org_id, invoice_id, purchase_item_id, product_id, quantity, unit_price, line_total
    ) values (
      p_org_id, invoice_id, purchase_item_row.id, purchase_item_row.product_id,
      (item->>'quantity')::numeric,
      (item->>'unit_price')::numeric,
      round((item->>'quantity')::numeric * (item->>'unit_price')::numeric, 2)
    );
    computed_subtotal := computed_subtotal
      + round((item->>'quantity')::numeric * (item->>'unit_price')::numeric, 2);
  end loop;

  computed_total := computed_subtotal + p_tax_amount + p_shipping_amount - p_discount_amount;
  if abs(computed_total - p_total) > 0.01 then
    match_status_value := 'totals_mismatch';
  end if;
  if match_status_value = 'matched' and exists (
    select 1
    from public.education_procurement_supplier_invoice_items invoice_item
    join public.purchase_items purchase_item
      on purchase_item.org_id = invoice_item.org_id and purchase_item.id = invoice_item.purchase_item_id
    where invoice_item.org_id = p_org_id
      and invoice_item.invoice_id = invoice_id
      and invoice_item.quantity > purchase_item.quantity_received
  ) then
    match_status_value := 'unreceived_goods';
  end if;

  update public.education_procurement_supplier_invoices
  set subtotal = computed_subtotal,
      match_status = match_status_value,
      status = case when match_status_value = 'matched' then 'pending_review' else 'disputed' end
  where org_id = p_org_id and id = invoice_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_procurement_supplier_invoice_recorded',
    'education_procurement_supplier_invoice', invoice_id,
    jsonb_build_object('branch_id', purchase_row.location_id, 'purchase_id', p_purchase_id,
      'invoice_number', btrim(p_invoice_number), 'match_status', match_status_value, 'total', p_total)
  );
  return invoice_id;
end;
$$;

create or replace function public.education_procurement_review_supplier_invoice(
  p_org_id uuid,
  p_invoice_id uuid,
  p_decision text,
  p_note text default null
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  invoice_row public.education_procurement_supplier_invoices%rowtype;
  purchase_total numeric(12, 2);
  other_approved_total numeric(12, 2);
begin
  if p_decision is null or p_decision not in ('approved', 'rejected')
    or char_length(coalesce(p_note, '')) > 2000 then
    raise exception 'Choose approve or reject and provide a valid review note.'
      using errcode = '22023';
  end if;
  select * into invoice_row
  from public.education_procurement_supplier_invoices
  where org_id = p_org_id and id = p_invoice_id
  for update;
  if not found then
    raise exception 'The supplier invoice was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, invoice_row.branch_id, 'education_procurement', 'approve') then
    raise exception 'You are not authorized to review supplier invoices for this campus.'
      using errcode = '42501';
  end if;
  if invoice_row.recorded_by = auth.uid() then
    raise exception 'The person who recorded an invoice cannot review it.'
      using errcode = '42501';
  end if;
  if invoice_row.status <> 'pending_review' then
    raise exception 'Only invoices that passed matching can be approved or rejected.'
      using errcode = '22023';
  end if;
  if p_decision = 'approved' then
    select total into purchase_total
    from public.purchases
    where org_id = p_org_id and id = invoice_row.purchase_id
    for update;
    select coalesce(sum(total), 0) into other_approved_total
    from public.education_procurement_supplier_invoices
    where org_id = p_org_id and purchase_id = invoice_row.purchase_id
      and id <> p_invoice_id and status in ('approved', 'partially_paid', 'paid');
    if other_approved_total + invoice_row.total > purchase_total + 0.01 then
      raise exception 'Approved invoices cannot exceed the purchase order total.'
        using errcode = '22023';
    end if;
  end if;
  update public.education_procurement_supplier_invoices
  set status = p_decision,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      notes = concat_ws(E'\n', nullif(notes, ''), nullif(btrim(p_note), ''))
  where org_id = p_org_id and id = p_invoice_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_procurement_supplier_invoice_' || p_decision,
    'education_procurement_supplier_invoice', p_invoice_id,
    jsonb_build_object('branch_id', invoice_row.branch_id, 'purchase_id', invoice_row.purchase_id,
      'invoice_number', invoice_row.invoice_number, 'total', invoice_row.total, 'note', p_note)
  );
  return p_invoice_id;
end;
$$;

create or replace function public.education_procurement_void_disputed_invoice(
  p_org_id uuid,
  p_invoice_id uuid,
  p_note text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  invoice_row public.education_procurement_supplier_invoices%rowtype;
begin
  if nullif(btrim(p_note), '') is null or char_length(btrim(p_note)) > 2000 then
    raise exception 'Provide a correction note of no more than 2000 characters.'
      using errcode = '22023';
  end if;
  select * into invoice_row
  from public.education_procurement_supplier_invoices
  where org_id = p_org_id and id = p_invoice_id
  for update;
  if not found then
    raise exception 'The supplier invoice was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, invoice_row.branch_id, 'education_procurement', 'edit') then
    raise exception 'You are not authorized to correct supplier invoices for this campus.'
      using errcode = '42501';
  end if;
  if invoice_row.status <> 'disputed' then
    raise exception 'Only disputed invoices can be voided for correction.'
      using errcode = '22023';
  end if;
  update public.education_procurement_supplier_invoices
  set status = 'voided',
      notes = concat_ws(E'\n', nullif(notes, ''), 'Voided for correction: ' || btrim(p_note))
  where org_id = p_org_id and id = p_invoice_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_procurement_supplier_invoice_voided_for_correction',
    'education_procurement_supplier_invoice', p_invoice_id,
    jsonb_build_object('branch_id', invoice_row.branch_id, 'purchase_id', invoice_row.purchase_id,
      'invoice_number', invoice_row.invoice_number, 'correction_note', btrim(p_note))
  );
  return p_invoice_id;
end;
$$;

create or replace function public.education_procurement_record_supplier_payment(
  p_org_id uuid,
  p_invoice_id uuid,
  p_bank_account_id uuid,
  p_amount numeric,
  p_request_key uuid
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  invoice_row public.education_procurement_supplier_invoices%rowtype;
  purchase_row public.purchases%rowtype;
  existing_payment public.education_procurement_supplier_invoice_payments%rowtype;
  invoice_paid numeric(12, 2);
  bank_transaction_id uuid;
  payment_id uuid := gen_random_uuid();
  journal_id uuid;
  payable_account_id uuid;
  cash_account_id uuid;
  invoice_balance numeric(12, 2);
  purchase_balance numeric(12, 2);
begin
  if auth.uid() is null or p_request_key is null
    or p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 2) then
    raise exception 'The payment details are invalid.' using errcode = '22023';
  end if;
  select * into invoice_row
  from public.education_procurement_supplier_invoices
  where org_id = p_org_id and id = p_invoice_id
  for update;
  if not found then
    raise exception 'The supplier invoice was not found.' using errcode = 'P0002';
  end if;
  if not public.education_can_access_branch(p_org_id, invoice_row.branch_id, 'education_procurement', 'edit') then
    raise exception 'You are not authorized to pay supplier invoices for this campus.'
      using errcode = '42501';
  end if;
  select * into existing_payment
  from public.education_procurement_supplier_invoice_payments
  where org_id = p_org_id and request_key = p_request_key;
  if found then
    if existing_payment.invoice_id <> p_invoice_id
      or existing_payment.bank_account_id <> p_bank_account_id
      or existing_payment.amount <> p_amount then
      raise exception 'This payment request key has already been used for a different payment.'
        using errcode = '22023';
    end if;
    return existing_payment.bank_transaction_id;
  end if;
  if invoice_row.status not in ('approved', 'partially_paid') then
    raise exception 'Only approved supplier invoices can be paid.' using errcode = '22023';
  end if;
  select * into purchase_row
  from public.purchases
  where org_id = p_org_id and id = invoice_row.purchase_id
  for update;
  if not found then
    raise exception 'The purchase order linked to this invoice was not found.' using errcode = 'P0002';
  end if;
  if not exists (
    select 1 from public.bank_accounts
    where org_id = p_org_id and id = p_bank_account_id
  ) then
    raise exception 'Choose a bank account belonging to this organization.'
      using errcode = '22023';
  end if;
  select coalesce(sum(amount), 0)::numeric(12, 2) into invoice_paid
  from public.education_procurement_supplier_invoice_payments
  where org_id = p_org_id and invoice_id = p_invoice_id;
  invoice_balance := invoice_row.total - invoice_paid;
  purchase_balance := purchase_row.total - purchase_row.paid_amount;
  if p_amount > invoice_balance or p_amount > purchase_balance then
    raise exception 'The payment exceeds the outstanding invoice or purchase order balance.'
      using errcode = '22023';
  end if;

  select id into payable_account_id
  from public.accounting_accounts
  where org_id = p_org_id and is_active and type = 'liability'
    and (name ilike '%payable%' or name ilike '%supplier%')
  order by case when name ilike '%accounts payable%' then 0 else 1 end
  limit 1;
  select id into cash_account_id
  from public.accounting_accounts
  where org_id = p_org_id and is_active and type = 'asset'
    and (name ilike '%bank%' or name ilike '%cash%' or name ilike '%mobile%')
  order by case when name ilike '%bank%' then 0 else 1 end
  limit 1;
  if payable_account_id is null or cash_account_id is null then
    raise exception 'Configure active supplier payable and cash/bank accounts before recording payment.'
      using errcode = '22023';
  end if;

  insert into public.bank_transactions (
    org_id, account_id, type, amount, description, transaction_date, recorded_by
  ) values (
    p_org_id, p_bank_account_id, 'withdrawal', p_amount,
    'Supplier invoice ' || invoice_row.invoice_number || ' payment',
    current_date, auth.uid()
  ) returning id into bank_transaction_id;
  update public.purchases
  set paid_amount = paid_amount + p_amount
  where org_id = p_org_id and id = purchase_row.id;
  perform public.post_operational_journal(
    p_org_id, current_date, invoice_row.branch_id,
    'Supplier invoice payment ' || invoice_row.invoice_number,
    invoice_row.invoice_number, 'purchase_payments',
    purchase_row.id::text || ':' || (purchase_row.paid_amount + p_amount)::text,
    jsonb_build_array(
      jsonb_build_object('account_id', payable_account_id, 'description', 'Reduce supplier payable', 'debit', p_amount, 'credit', 0),
      jsonb_build_object('account_id', cash_account_id, 'description', 'Supplier payment from bank', 'debit', 0, 'credit', p_amount)
    ),
    auth.uid()
  ) into journal_id;
  insert into public.education_procurement_supplier_invoice_payments (
    id, org_id, invoice_id, purchase_id, request_key, amount, bank_account_id,
    bank_transaction_id, journal_id, recorded_by
  ) values (
    payment_id, p_org_id, p_invoice_id, purchase_row.id, p_request_key, p_amount,
    p_bank_account_id, bank_transaction_id, journal_id, auth.uid()
  );
  update public.education_procurement_supplier_invoices
  set status = case when invoice_paid + p_amount >= invoice_row.total then 'paid' else 'partially_paid' end
  where org_id = p_org_id and id = p_invoice_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, auth.uid(), 'education_procurement_supplier_invoice_payment_recorded',
    'education_procurement_supplier_invoice_payment', payment_id,
    jsonb_build_object('branch_id', invoice_row.branch_id, 'invoice_id', p_invoice_id,
      'purchase_id', purchase_row.id, 'amount', p_amount, 'bank_transaction_id', bank_transaction_id)
  );
  return bank_transaction_id;
end;
$$;

revoke all on function public.education_procurement_create_request(uuid, uuid, uuid, text, text, date, jsonb) from public, anon;
revoke all on function public.education_procurement_submit_request(uuid, uuid) from public, anon;
revoke all on function public.education_procurement_review_request(uuid, uuid, text, text) from public, anon;
revoke all on function public.education_procurement_receive_goods(uuid, uuid, text, text, jsonb) from public, anon;
revoke all on function public.education_procurement_record_supplier_invoice(uuid, uuid, text, date, date, numeric, numeric, numeric, numeric, text, jsonb) from public, anon;
revoke all on function public.education_procurement_review_supplier_invoice(uuid, uuid, text, text) from public, anon;
revoke all on function public.education_procurement_void_disputed_invoice(uuid, uuid, text) from public, anon;
revoke all on function public.education_procurement_record_supplier_payment(uuid, uuid, uuid, numeric, uuid) from public, anon;
grant execute on function public.education_procurement_create_request(uuid, uuid, uuid, text, text, date, jsonb) to authenticated;
grant execute on function public.education_procurement_submit_request(uuid, uuid) to authenticated;
grant execute on function public.education_procurement_review_request(uuid, uuid, text, text) to authenticated;
grant execute on function public.education_procurement_receive_goods(uuid, uuid, text, text, jsonb) to authenticated;
grant execute on function public.education_procurement_record_supplier_invoice(uuid, uuid, text, date, date, numeric, numeric, numeric, numeric, text, jsonb) to authenticated;
grant execute on function public.education_procurement_review_supplier_invoice(uuid, uuid, text, text) to authenticated;
grant execute on function public.education_procurement_void_disputed_invoice(uuid, uuid, text) to authenticated;
grant execute on function public.education_procurement_record_supplier_payment(uuid, uuid, uuid, numeric, uuid) to authenticated;

commit;
