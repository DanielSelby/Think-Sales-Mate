begin;

create table if not exists public.education_security_visitors (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  created_branch_id uuid not null,
  visitor_reference text not null default (
    'VIS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  ),
  first_name text not null check (char_length(btrim(first_name)) between 1 and 100),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 100),
  visitor_category text not null check (visitor_category in (
    'parent_guardian', 'supplier', 'contractor', 'government_official',
    'inspector', 'alumni', 'job_applicant', 'general', 'other'
  )),
  phone text check (phone is null or char_length(phone) <= 40),
  email text check (email is null or char_length(email) <= 254),
  organization_name text check (organization_name is null or char_length(organization_name) <= 200),
  identification_type text check (identification_type is null or char_length(identification_type) <= 60),
  identification_reference_masked text check (
    identification_reference_masked is null or (
      char_length(identification_reference_masked) <= 40
      and (
        btrim(identification_reference_masked) = ''
        or (
          identification_reference_masked ~ '^[xX*#•●0-9 -]+$'
          and
          identification_reference_masked ~ '[xX*#•●]'
          and char_length(regexp_replace(identification_reference_masked, '[^0-9]', '', 'g')) <= 6
        )
      )
    )
  ),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, visitor_reference),
  foreign key (org_id, created_branch_id)
    references public.business_locations(org_id, id) on delete restrict
);

create index if not exists education_security_visitors_name_idx
  on public.education_security_visitors (org_id, last_name, first_name);
create index if not exists education_security_visitors_phone_idx
  on public.education_security_visitors (org_id, phone)
  where phone is not null;

create table if not exists public.education_security_visits (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  visitor_id uuid not null,
  visitor_category text not null check (visitor_category in (
    'parent_guardian', 'supplier', 'contractor', 'government_official',
    'inspector', 'alumni', 'job_applicant', 'general', 'other'
  )),
  visit_purpose text not null check (char_length(btrim(visit_purpose)) between 1 and 1000),
  host_staff_id uuid,
  host_name text check (host_name is null or char_length(host_name) <= 200),
  department text check (department is null or char_length(department) <= 120),
  destination text check (destination is null or char_length(destination) <= 200),
  expected_arrival_at timestamptz not null,
  expected_departure_at timestamptz,
  status text not null default 'expected' check (status in (
    'expected', 'pending_approval', 'approved', 'checked_in',
    'checked_out', 'rejected', 'cancelled'
  )),
  approval_required boolean not null default false,
  checked_in_at timestamptz,
  checked_in_by uuid references auth.users(id) on delete set null,
  checked_out_at timestamptz,
  checked_out_by uuid references auth.users(id) on delete set null,
  checkout_explanation text check (checkout_explanation is null or char_length(checkout_explanation) <= 1000),
  badge_token_hash text unique check (badge_token_hash is null or char_length(badge_token_hash) = 64),
  badge_returned boolean,
  exit_location text check (exit_location is null or char_length(exit_location) <= 200),
  contractor_company text check (contractor_company is null or char_length(contractor_company) <= 200),
  work_description text check (work_description is null or char_length(work_description) <= 1000),
  work_area text check (work_area is null or char_length(work_area) <= 200),
  equipment_notes text check (equipment_notes is null or char_length(equipment_notes) <= 1000),
  work_permit_reference text check (work_permit_reference is null or char_length(work_permit_reference) <= 120),
  safety_induction_confirmed boolean not null default false,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, branch_id, id),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict,
  foreign key (org_id, visitor_id)
    references public.education_security_visitors(org_id, id) on delete restrict,
  foreign key (org_id, branch_id, host_staff_id)
    references public.education_staff(org_id, branch_id, id) on delete restrict,
  check (expected_departure_at is null or expected_departure_at >= expected_arrival_at),
  check (
    (status in ('checked_in', 'checked_out') and checked_in_at is not null)
    or status not in ('checked_in', 'checked_out')
  ),
  check (
    (status = 'checked_out' and checked_out_at is not null)
    or status <> 'checked_out'
  )
);

create index if not exists education_security_visits_campus_status_idx
  on public.education_security_visits (org_id, branch_id, status, expected_arrival_at desc);
create index if not exists education_security_visits_visitor_history_idx
  on public.education_security_visits (org_id, visitor_id, created_at desc);
create unique index if not exists education_security_visits_one_active_idx
  on public.education_security_visits (org_id, branch_id, visitor_id)
  where status = 'checked_in';

create table if not exists public.education_security_visit_approvals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  visit_id uuid not null,
  decision text not null check (decision in ('approved', 'rejected', 'more_information')),
  comments text check (comments is null or char_length(comments) <= 2000),
  decided_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  decided_at timestamptz not null default now(),
  previous_status text not null,
  new_status text not null,
  unique (org_id, id),
  foreign key (org_id, branch_id, visit_id)
    references public.education_security_visits(org_id, branch_id, id) on delete restrict
);

create table if not exists public.education_security_visit_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  visit_id uuid not null,
  event_type text not null check (event_type in (
    'registered', 'approval_requested', 'approved', 'rejected',
    'more_information', 'checked_in', 'checked_out', 'badge_verified',
    'badge_returned', 'incomplete_visit_closed', 'cancelled'
  )),
  previous_status text,
  new_status text,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  actor_id uuid references auth.users(id) on delete set null default auth.uid(),
  occurred_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, branch_id, visit_id)
    references public.education_security_visits(org_id, branch_id, id) on delete restrict
);
create index if not exists education_security_visit_events_history_idx
  on public.education_security_visit_events (org_id, visit_id, occurred_at desc);

create table if not exists public.education_security_pickup_authorizations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  student_id uuid not null,
  guardian_relationship_id uuid,
  authorized_person_name text not null check (char_length(btrim(authorized_person_name)) between 1 and 200),
  relationship_to_student text not null check (char_length(btrim(relationship_to_student)) between 1 and 80),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 40),
  identification_reference_masked text check (
    identification_reference_masked is null or (
      char_length(identification_reference_masked) <= 40
      and (
        btrim(identification_reference_masked) = ''
        or (
          identification_reference_masked ~ '^[xX*#•●0-9 -]+$'
          and identification_reference_masked ~ '[xX*#•●]'
          and char_length(regexp_replace(identification_reference_masked, '[^0-9]', '', 'g')) <= 6
        )
      )
    )
  ),
  status text not null default 'active' check (status in ('active', 'revoked', 'expired')),
  valid_from date not null default current_date,
  valid_until date,
  authorization_notes text check (authorization_notes is null or char_length(authorization_notes) <= 1000),
  authorized_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  revoked_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, branch_id, student_id, id),
  foreign key (org_id, branch_id, student_id)
    references public.education_students(org_id, branch_id, id) on delete restrict,
  foreign key (org_id, guardian_relationship_id)
    references public.education_student_guardians(org_id, id) on delete restrict,
  check (valid_until is null or valid_until >= valid_from),
  check ((status = 'revoked' and revoked_at is not null) or status <> 'revoked')
);
create index if not exists education_security_pickup_authorizations_student_idx
  on public.education_security_pickup_authorizations (org_id, branch_id, student_id, status, valid_from, valid_until);

create table if not exists public.education_security_pickup_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  student_id uuid not null,
  authorization_id uuid,
  pickup_person_name text not null check (char_length(btrim(pickup_person_name)) between 1 and 200),
  verification_outcome text not null check (verification_outcome in ('authorized', 'denied', 'emergency_exception')),
  approval_status text not null check (approval_status in ('approved', 'rejected')),
  identity_checked boolean not null default false,
  verification_reference_masked text check (
    verification_reference_masked is null or (
      char_length(verification_reference_masked) <= 40
      and (
        btrim(verification_reference_masked) = ''
        or (
          verification_reference_masked ~ '^[xX*#•●0-9 -]+$'
          and verification_reference_masked ~ '[xX*#•●]'
          and char_length(regexp_replace(verification_reference_masked, '[^0-9]', '', 'g')) <= 6
        )
      )
    )
  ),
  notes text check (notes is null or char_length(notes) <= 1000),
  emergency_approver_id uuid references auth.users(id) on delete restrict,
  recorded_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  idempotency_key uuid not null default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, idempotency_key),
  foreign key (org_id, branch_id, student_id)
    references public.education_students(org_id, branch_id, id) on delete restrict,
  foreign key (org_id, branch_id, student_id, authorization_id)
    references public.education_security_pickup_authorizations(org_id, branch_id, student_id, id)
    on delete restrict,
  check (
    (verification_outcome = 'emergency_exception' and emergency_approver_id is not null and notes is not null)
    or verification_outcome <> 'emergency_exception'
  ),
  check (
    (verification_outcome = 'authorized' and approval_status = 'approved')
    or (verification_outcome = 'denied' and approval_status = 'rejected')
    or verification_outcome = 'emergency_exception'
  ),
  check (verification_outcome <> 'authorized' or identity_checked)
);
create index if not exists education_security_pickup_events_student_idx
  on public.education_security_pickup_events (org_id, branch_id, student_id, occurred_at desc);

create table if not exists public.education_security_incidents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  incident_reference text not null default (
    'INC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  ),
  category text not null check (category in (
    'unauthorized_entry', 'suspicious_activity', 'student_safety', 'missing_badge',
    'property_damage', 'theft', 'security_threat', 'unauthorized_pickup',
    'vehicle', 'other'
  )),
  location text check (location is null or char_length(location) <= 200),
  occurred_at timestamptz not null,
  reported_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  people_involved jsonb not null default '[]'::jsonb check (jsonb_typeof(people_involved) = 'array'),
  description text not null check (char_length(btrim(description)) between 1 and 5000),
  immediate_action text check (immediate_action is null or char_length(immediate_action) <= 3000),
  witness_information text check (witness_information is null or char_length(witness_information) <= 2000),
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in (
    'open', 'under_review', 'assigned', 'in_progress', 'escalated', 'resolved', 'closed'
  )),
  assigned_investigator_id uuid references auth.users(id) on delete set null,
  resolution_summary text check (resolution_summary is null or char_length(resolution_summary) <= 3000),
  resolved_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, branch_id, id),
  unique (org_id, incident_reference),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict
);
create index if not exists education_security_incidents_campus_status_idx
  on public.education_security_incidents (org_id, branch_id, status, occurred_at desc);

create table if not exists public.education_security_incident_history (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  incident_id uuid not null,
  event_type text not null check (event_type in (
    'reported', 'reviewed', 'assigned', 'investigation_note',
    'escalated', 'resolved', 'closed', 'follow_up'
  )),
  previous_status text,
  new_status text,
  note text not null check (char_length(btrim(note)) between 1 and 3000),
  actor_id uuid references auth.users(id) on delete set null default auth.uid(),
  occurred_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, branch_id, incident_id)
    references public.education_security_incidents(org_id, branch_id, id) on delete restrict
);
create index if not exists education_security_incident_history_idx
  on public.education_security_incident_history (org_id, incident_id, occurred_at desc);

create table if not exists public.education_security_restrictions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  restriction_reference text not null default (
    'RES-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  ),
  person_name text not null check (char_length(btrim(person_name)) between 1 and 200),
  identification_reference_masked text check (
    identification_reference_masked is null or char_length(identification_reference_masked) <= 40
  ),
  authorized_classification text not null check (char_length(btrim(authorized_classification)) between 1 and 500),
  effective_on date not null,
  review_on date not null,
  status text not null default 'active' check (status in ('active', 'under_review', 'revoked', 'expired')),
  decision_maker_id uuid not null references auth.users(id) on delete restrict default auth.uid(),
  supporting_document_id uuid,
  decision_note text not null check (char_length(btrim(decision_note)) between 1 and 2000),
  revoked_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, branch_id, id),
  unique (org_id, restriction_reference),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict,
  check (review_on >= effective_on),
  check ((status = 'revoked' and revoked_at is not null) or status <> 'revoked')
);
create index if not exists education_security_restrictions_campus_status_idx
  on public.education_security_restrictions (org_id, branch_id, status, review_on);

create table if not exists public.education_security_restriction_history (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  restriction_id uuid not null,
  event_type text not null check (event_type in ('created', 'reviewed', 'renewed', 'revoked', 'expired')),
  note text not null check (char_length(btrim(note)) between 1 and 2000),
  actor_id uuid references auth.users(id) on delete set null default auth.uid(),
  occurred_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, branch_id, restriction_id)
    references public.education_security_restrictions(org_id, branch_id, id) on delete restrict
);
create index if not exists education_security_restriction_history_idx
  on public.education_security_restriction_history (org_id, restriction_id, occurred_at desc);

create table if not exists public.education_security_settings (
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  visitor_category text not null check (visitor_category in (
    'parent_guardian', 'supplier', 'contractor', 'government_official',
    'inspector', 'alumni', 'job_applicant', 'general', 'other'
  )),
  destination text not null default '*',
  approval_required boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (org_id, branch_id, visitor_category, destination),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict
);

create table if not exists public.education_security_muster_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  visit_id uuid not null,
  muster_status text not null check (muster_status in ('accounted_for', 'unaccounted_for', 'not_applicable')),
  muster_location text check (muster_location is null or char_length(muster_location) <= 200),
  recorded_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  recorded_at timestamptz not null default now(),
  notes text check (notes is null or char_length(notes) <= 1000),
  unique (org_id, id),
  foreign key (org_id, branch_id, visit_id)
    references public.education_security_visits(org_id, branch_id, id) on delete restrict
);

alter table public.education_security_visitors enable row level security;
alter table public.education_security_visits enable row level security;
alter table public.education_security_visit_approvals enable row level security;
alter table public.education_security_visit_events enable row level security;
alter table public.education_security_pickup_authorizations enable row level security;
alter table public.education_security_pickup_events enable row level security;
alter table public.education_security_incidents enable row level security;
alter table public.education_security_incident_history enable row level security;
alter table public.education_security_restrictions enable row level security;
alter table public.education_security_restriction_history enable row level security;
alter table public.education_security_settings enable row level security;
alter table public.education_security_muster_events enable row level security;

revoke all on public.education_security_visitors from public, anon, authenticated;
revoke all on public.education_security_visits from public, anon, authenticated;
revoke all on public.education_security_visit_approvals from public, anon, authenticated;
revoke all on public.education_security_visit_events from public, anon, authenticated;
revoke all on public.education_security_pickup_authorizations from public, anon, authenticated;
revoke all on public.education_security_pickup_events from public, anon, authenticated;
revoke all on public.education_security_incidents from public, anon, authenticated;
revoke all on public.education_security_incident_history from public, anon, authenticated;
revoke all on public.education_security_restrictions from public, anon, authenticated;
revoke all on public.education_security_restriction_history from public, anon, authenticated;
revoke all on public.education_security_settings from public, anon, authenticated;
revoke all on public.education_security_muster_events from public, anon, authenticated;

grant select on public.education_security_visitors to authenticated;
grant select on public.education_security_visits to authenticated;
grant select on public.education_security_visit_approvals to authenticated;
grant select on public.education_security_visit_events to authenticated;
grant select on public.education_security_pickup_authorizations to authenticated;
grant select on public.education_security_pickup_events to authenticated;
grant select, insert on public.education_security_incidents to authenticated;
grant select on public.education_security_incident_history to authenticated;
grant select, insert on public.education_security_restrictions to authenticated;
grant select on public.education_security_restriction_history to authenticated;
grant select, insert on public.education_security_settings to authenticated;
grant select, insert on public.education_security_muster_events to authenticated;

create policy "education security visitors scoped reads"
  on public.education_security_visitors for select to authenticated
  using (
    public.education_can_access_branch(org_id, created_branch_id, 'education_security', 'view')
    or exists (
      select 1 from public.education_security_visits visit
      where visit.org_id = education_security_visitors.org_id
        and visit.visitor_id = education_security_visitors.id
        and (
          public.education_can_access_branch(visit.org_id, visit.branch_id, 'education_security', 'view')
          or public.education_can_access_branch(visit.org_id, visit.branch_id, 'education_security', 'approve')
          or public.education_can_access_branch(visit.org_id, visit.branch_id, 'education_security', 'edit')
        )
    )
  );
create policy "education security visitors scoped updates"
  on public.education_security_visitors for update to authenticated
  using (public.education_can_access_branch(org_id, created_branch_id, 'education_security', 'edit'))
  with check (public.education_can_access_branch(org_id, created_branch_id, 'education_security', 'edit'));

create policy "education security visits scoped reads"
  on public.education_security_visits for select to authenticated
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_security', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_security', 'approve')
    or public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
  );
create policy "education security visits scoped updates"
  on public.education_security_visits for update to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit'))
  with check (public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit'));

create policy "education security visit approvals scoped reads"
  on public.education_security_visit_approvals for select to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'view'));
create policy "education security visit approvals scoped creates"
  on public.education_security_visit_approvals for insert to authenticated
  with check (
    decided_by = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security', 'approve')
  );

create policy "education security visit events scoped reads"
  on public.education_security_visit_events for select to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'view'));
create policy "education security visit events scoped creates"
  on public.education_security_visit_events for insert to authenticated
  with check (
    actor_id = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
  );

create policy "education security pickup authorizations scoped reads"
  on public.education_security_pickup_authorizations for select to authenticated
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_security', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
    or public.education_can_access_branch(org_id, branch_id, 'education_security', 'create')
  );
create policy "education security pickup authorizations scoped updates"
  on public.education_security_pickup_authorizations for update to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit'))
  with check (public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit'));

create policy "education security pickup events scoped reads"
  on public.education_security_pickup_events for select to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'view'));
create policy "education security pickup events scoped creates"
  on public.education_security_pickup_events for insert to authenticated
  with check (
    recorded_by = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security', 'create')
    and (
      (
        verification_outcome = 'authorized'
        and identity_checked
        and exists (
          select 1
          from public.education_security_pickup_authorizations pickup_auth
          left join public.education_student_guardians relationship
            on relationship.org_id = pickup_auth.org_id
            and relationship.id = pickup_auth.guardian_relationship_id
          where pickup_auth.org_id = education_security_pickup_events.org_id
            and pickup_auth.id = education_security_pickup_events.authorization_id
            and pickup_auth.branch_id = education_security_pickup_events.branch_id
            and pickup_auth.student_id = education_security_pickup_events.student_id
            and pickup_auth.status = 'active'
            and pickup_auth.valid_from <= current_date
            and (pickup_auth.valid_until is null or pickup_auth.valid_until >= current_date)
            and lower(btrim(pickup_auth.authorized_person_name)) = lower(btrim(education_security_pickup_events.pickup_person_name))
            and pickup_auth.identification_reference_masked is not null
            and pickup_auth.identification_reference_masked = education_security_pickup_events.verification_reference_masked
            and (
              pickup_auth.guardian_relationship_id is null
              or relationship.status = 'verified'
            )
        )
      )
      or (
        verification_outcome = 'denied'
        and approval_status = 'rejected'
      )
      or (
        verification_outcome = 'emergency_exception'
        and
        emergency_approver_id = auth.uid()
        and public.education_can_access_branch(org_id, branch_id, 'education_security', 'approve')
      )
    )
  );

create policy "education security incidents scoped reads"
  on public.education_security_incidents for select to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'view'));
create policy "education security incidents scoped creates"
  on public.education_security_incidents for insert to authenticated
  with check (
    reported_by = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security', 'create')
    and status = 'open'
    and assigned_investigator_id is null
    and resolved_at is null
    and closed_at is null
  );
create policy "education security incidents scoped updates"
  on public.education_security_incidents for update to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit'))
  with check (public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit'));

create policy "education security incident history scoped reads"
  on public.education_security_incident_history for select to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'view'));
create policy "education security incident history scoped creates"
  on public.education_security_incident_history for insert to authenticated
  with check (
    actor_id = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
  );

create policy "education security restrictions restricted reads"
  on public.education_security_restrictions for select to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'view'));
create policy "education security restrictions restricted creates"
  on public.education_security_restrictions for insert to authenticated
  with check (
    decision_maker_id = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'create')
    and status = 'active'
    and review_on >= current_date
  );
create policy "education security restrictions restricted updates"
  on public.education_security_restrictions for update to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'edit'))
  with check (public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'edit'));

create policy "education security restriction history restricted reads"
  on public.education_security_restriction_history for select to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'view'));
create policy "education security restriction history restricted creates"
  on public.education_security_restriction_history for insert to authenticated
  with check (
    actor_id = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'edit')
  );

create policy "education security settings scoped reads"
  on public.education_security_settings for select to authenticated
  using (
    public.education_can_access_branch(org_id, branch_id, 'education_security', 'view')
    or public.education_can_access_branch(org_id, branch_id, 'education_security', 'create')
  );
create policy "education security settings scoped creates"
  on public.education_security_settings for insert to authenticated
  with check (
    updated_by = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
  );
create policy "education security settings scoped updates"
  on public.education_security_settings for update to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit'))
  with check (public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit'));

create policy "education security muster events scoped reads"
  on public.education_security_muster_events for select to authenticated
  using (public.education_can_access_branch(org_id, branch_id, 'education_security', 'view'));
create policy "education security muster events scoped creates"
  on public.education_security_muster_events for insert to authenticated
  with check (
    recorded_by = auth.uid()
    and public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
  );

create or replace function public.education_security_register_visit(
  p_org_id uuid,
  p_branch_id uuid,
  p_first_name text,
  p_last_name text,
  p_visitor_category text,
  p_phone text,
  p_email text,
  p_organization_name text,
  p_identification_type text,
  p_identification_reference_masked text,
  p_visit_purpose text,
  p_host_name text,
  p_department text,
  p_destination text,
  p_expected_arrival_at timestamptz,
  p_expected_departure_at timestamptz,
  p_contractor_company text,
  p_work_description text,
  p_work_area text,
  p_equipment_notes text,
  p_work_permit_reference text,
  p_safety_induction_confirmed boolean
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_visitor_id uuid;
  v_visit_id uuid;
  v_destination text := nullif(btrim(p_destination), '');
  v_approval_required boolean;
  v_status text;
begin
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, p_branch_id, 'education_security', 'create') then
    raise exception 'Visitor registration access at this campus is required.' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_first_name, ''))) not between 1 and 100
    or char_length(btrim(coalesce(p_last_name, ''))) not between 1 and 100
    or coalesce(p_visitor_category, '') not in (
      'parent_guardian', 'supplier', 'contractor', 'government_official',
      'inspector', 'alumni', 'job_applicant', 'general', 'other'
    )
    or char_length(btrim(coalesce(p_visit_purpose, ''))) not between 1 and 1000
    or p_expected_arrival_at is null
    or (p_expected_departure_at is not null and p_expected_departure_at < p_expected_arrival_at)
    or char_length(coalesce(p_phone, '')) > 40
    or char_length(coalesce(p_email, '')) > 254
    or char_length(coalesce(p_organization_name, '')) > 200
    or char_length(coalesce(p_identification_type, '')) > 60
    or char_length(coalesce(p_identification_reference_masked, '')) > 40
    or (
      nullif(btrim(p_identification_reference_masked), '') is not null
      and (
        p_identification_reference_masked !~ '^[xX*#•●0-9 -]+$'
        or
        p_identification_reference_masked !~ '[xX*#•●]'
        or char_length(regexp_replace(p_identification_reference_masked, '[^0-9]', '', 'g')) > 6
      )
    )
    or char_length(coalesce(p_host_name, '')) > 200
    or char_length(coalesce(p_department, '')) > 120
    or char_length(coalesce(v_destination, '')) > 200
    or char_length(coalesce(p_contractor_company, '')) > 200
    or char_length(coalesce(p_work_description, '')) > 1000
    or char_length(coalesce(p_work_area, '')) > 200
    or char_length(coalesce(p_equipment_notes, '')) > 1000
    or char_length(coalesce(p_work_permit_reference, '')) > 120 then
    raise exception 'Visitor or visit details are invalid.' using errcode = '22023';
  end if;
  if p_visitor_category = 'contractor'
    and char_length(btrim(coalesce(p_work_description, ''))) = 0 then
    raise exception 'A work description is required for contractor visits.' using errcode = '22023';
  end if;

  select setting.approval_required into v_approval_required
  from public.education_security_settings setting
  where setting.org_id = p_org_id
    and setting.branch_id = p_branch_id
    and setting.visitor_category = p_visitor_category
    and setting.destination in (coalesce(v_destination, '*'), '*')
  order by (setting.destination = coalesce(v_destination, '*')) desc
  limit 1;
  v_approval_required := coalesce(v_approval_required, false);
  v_status := case when v_approval_required then 'pending_approval' else 'expected' end;

  insert into public.education_security_visitors (
    org_id, created_branch_id, first_name, last_name, visitor_category, phone,
    email, organization_name, identification_type, identification_reference_masked
  ) values (
    p_org_id, p_branch_id, btrim(p_first_name), btrim(p_last_name), p_visitor_category,
    nullif(btrim(p_phone), ''), nullif(btrim(p_email), ''),
    nullif(btrim(p_organization_name), ''), nullif(btrim(p_identification_type), ''),
    nullif(btrim(p_identification_reference_masked), '')
  ) returning id into v_visitor_id;

  insert into public.education_security_visits (
    org_id, branch_id, visitor_id, visitor_category, visit_purpose, host_name,
    department, destination, expected_arrival_at, expected_departure_at, status,
    approval_required, contractor_company, work_description, work_area,
    equipment_notes, work_permit_reference, safety_induction_confirmed
  ) values (
    p_org_id, p_branch_id, v_visitor_id, p_visitor_category, btrim(p_visit_purpose),
    nullif(btrim(p_host_name), ''), nullif(btrim(p_department), ''), v_destination,
    p_expected_arrival_at, p_expected_departure_at, v_status, v_approval_required,
    nullif(btrim(p_contractor_company), ''), nullif(btrim(p_work_description), ''),
    nullif(btrim(p_work_area), ''), nullif(btrim(p_equipment_notes), ''),
    nullif(btrim(p_work_permit_reference), ''), coalesce(p_safety_induction_confirmed, false)
  ) returning id into v_visit_id;

  insert into public.education_security_visit_events (
    org_id, branch_id, visit_id, event_type, new_status, actor_id
  ) values (
    p_org_id, p_branch_id, v_visit_id, 'registered', v_status, v_actor_id
  );
  if v_approval_required then
    insert into public.education_security_visit_events (
      org_id, branch_id, visit_id, event_type, previous_status, new_status, actor_id
    ) values (
      p_org_id, p_branch_id, v_visit_id, 'approval_requested', null, v_status, v_actor_id
    );
  end if;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_visitor_registered',
    'education_security_visit', v_visit_id,
    jsonb_build_object('branch_id', p_branch_id, 'status', v_status, 'approval_required', v_approval_required)
  );
  return v_visit_id;
end;
$$;

create or replace function public.education_security_review_visit(
  p_org_id uuid,
  p_visit_id uuid,
  p_decision text,
  p_comments text default null
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  visit_row public.education_security_visits%rowtype;
begin
  select * into visit_row
  from public.education_security_visits
  where org_id = p_org_id and id = p_visit_id
  for update;
  if not found then
    raise exception 'The visitor request was not found.' using errcode = 'P0002';
  end if;
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, visit_row.branch_id, 'education_security', 'approve') then
    raise exception 'Visitor approval access at this campus is required.' using errcode = '42501';
  end if;
  if visit_row.status <> 'pending_approval'
    or p_decision is null
    or p_decision not in ('approved', 'rejected')
    or char_length(coalesce(p_comments, '')) > 2000
    or (p_decision = 'rejected' and char_length(btrim(coalesce(p_comments, ''))) < 3) then
    raise exception 'The visitor decision or comments are invalid.' using errcode = '22023';
  end if;

  update public.education_security_visits
  set status = p_decision, updated_at = now()
  where org_id = p_org_id and id = p_visit_id;
  insert into public.education_security_visit_approvals (
    org_id, branch_id, visit_id, decision, comments, decided_by, previous_status, new_status
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, p_decision,
    nullif(btrim(p_comments), ''), v_actor_id, visit_row.status, p_decision
  );
  insert into public.education_security_visit_events (
    org_id, branch_id, visit_id, event_type, previous_status, new_status, details, actor_id
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, p_decision,
    visit_row.status, p_decision, jsonb_build_object('decision', p_decision), v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_visitor_' || p_decision,
    'education_security_visit', p_visit_id,
    jsonb_build_object('branch_id', visit_row.branch_id)
  );
  return true;
end;
$$;

create or replace function public.education_security_check_in_visit(
  p_org_id uuid,
  p_visit_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  visit_row public.education_security_visits%rowtype;
begin
  select * into visit_row
  from public.education_security_visits
  where org_id = p_org_id and id = p_visit_id
  for update;
  if not found then
    raise exception 'The visitor record was not found.' using errcode = 'P0002';
  end if;
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, visit_row.branch_id, 'education_security', 'edit') then
    raise exception 'Visitor check-in access at this campus is required.' using errcode = '42501';
  end if;
  if visit_row.status not in ('expected', 'approved') then
    raise exception 'Only an expected or approved visitor can be checked in.' using errcode = '22023';
  end if;
  if visit_row.approval_required and visit_row.status <> 'approved' then
    raise exception 'This visit must be approved before check-in.' using errcode = '42501';
  end if;

  update public.education_security_visits
  set status = 'checked_in', checked_in_at = now(), checked_in_by = v_actor_id, updated_at = now()
  where org_id = p_org_id and id = p_visit_id;
  insert into public.education_security_visit_events (
    org_id, branch_id, visit_id, event_type, previous_status, new_status, actor_id
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, 'checked_in', visit_row.status, 'checked_in', v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_visitor_checked_in',
    'education_security_visit', p_visit_id,
    jsonb_build_object('branch_id', visit_row.branch_id)
  );
  return true;
end;
$$;

create or replace function public.education_security_check_out_visit(
  p_org_id uuid,
  p_visit_id uuid,
  p_exit_location text,
  p_checkout_explanation text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  visit_row public.education_security_visits%rowtype;
begin
  select * into visit_row
  from public.education_security_visits
  where org_id = p_org_id and id = p_visit_id
  for update;
  if not found then
    raise exception 'The visitor record was not found.' using errcode = 'P0002';
  end if;
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, visit_row.branch_id, 'education_security', 'edit') then
    raise exception 'Visitor check-out access at this campus is required.' using errcode = '42501';
  end if;
  if visit_row.status <> 'checked_in'
    or char_length(coalesce(p_exit_location, '')) > 200
    or char_length(coalesce(p_checkout_explanation, '')) > 1000 then
    raise exception 'The visitor cannot be checked out with these details.' using errcode = '22023';
  end if;

  update public.education_security_visits
  set status = 'checked_out', checked_out_at = now(), checked_out_by = v_actor_id,
      exit_location = nullif(btrim(p_exit_location), ''),
      checkout_explanation = nullif(btrim(p_checkout_explanation), ''), updated_at = now()
  where org_id = p_org_id and id = p_visit_id;
  insert into public.education_security_visit_events (
    org_id, branch_id, visit_id, event_type, previous_status, new_status, details, actor_id
  ) values (
    p_org_id, visit_row.branch_id, p_visit_id, 'checked_out', visit_row.status, 'checked_out',
    jsonb_build_object('exit_location', nullif(btrim(p_exit_location), '')),
    v_actor_id
  );
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_visitor_checked_out',
    'education_security_visit', p_visit_id,
    jsonb_build_object('branch_id', visit_row.branch_id)
  );
  return true;
end;
$$;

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
  p_authorization_notes text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_authorization_id uuid;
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
  if char_length(btrim(coalesce(p_authorized_person_name, ''))) not between 1 and 200
    or char_length(btrim(coalesce(p_relationship_to_student, ''))) not between 1 and 80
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

  insert into public.education_security_pickup_authorizations (
    org_id, branch_id, student_id, authorized_person_name, relationship_to_student,
    contact_phone, identification_reference_masked, valid_from, valid_until,
    authorization_notes, authorized_by
  ) values (
    p_org_id, p_branch_id, p_student_id, btrim(p_authorized_person_name),
    btrim(p_relationship_to_student), nullif(btrim(p_contact_phone), ''),
    btrim(p_identification_reference_masked), p_valid_from, p_valid_until,
    nullif(btrim(p_authorization_notes), ''), v_actor_id
  ) returning id into v_authorization_id;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_pickup_authorization_created',
    'education_security_pickup_authorization', v_authorization_id,
    jsonb_build_object('branch_id', p_branch_id, 'student_id', p_student_id)
  );
  return v_authorization_id;
end;
$$;

create or replace function public.education_security_revoke_pickup_authorization(
  p_org_id uuid,
  p_authorization_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  authorization_row public.education_security_pickup_authorizations%rowtype;
begin
  select * into authorization_row
  from public.education_security_pickup_authorizations
  where org_id = p_org_id and id = p_authorization_id
  for update;
  if not found then
    raise exception 'The pickup authorization was not found.' using errcode = 'P0002';
  end if;
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, authorization_row.branch_id, 'education_security', 'edit') then
    raise exception 'Pickup authorization access at this campus is required.' using errcode = '42501';
  end if;
  if authorization_row.status <> 'active' then
    raise exception 'Only an active pickup authorization can be revoked.' using errcode = '22023';
  end if;

  update public.education_security_pickup_authorizations
  set status = 'revoked', revoked_by = v_actor_id, revoked_at = now(), updated_at = now()
  where org_id = p_org_id and id = p_authorization_id;
  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_pickup_authorization_revoked',
    'education_security_pickup_authorization', p_authorization_id,
    jsonb_build_object('branch_id', authorization_row.branch_id, 'student_id', authorization_row.student_id)
  );
  return true;
end;
$$;

create or replace function public.education_security_verify_pickup(
  p_org_id uuid,
  p_branch_id uuid,
  p_student_id uuid,
  p_idempotency_key uuid,
  p_authorization_id uuid,
  p_pickup_person_name text,
  p_identity_checked boolean,
  p_verification_reference_masked text,
  p_notes text,
  p_emergency_exception boolean
) returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  authorization_row public.education_security_pickup_authorizations%rowtype;
  v_authorized boolean := false;
  v_emergency_approved boolean := false;
  v_authorization_id uuid;
  v_outcome text;
  v_approval_status text;
  v_emergency_approver_id uuid;
  v_event_id uuid;
  existing_event public.education_security_pickup_events%rowtype;
begin
  if v_actor_id is null
    or not public.education_can_access_branch(p_org_id, p_branch_id, 'education_security', 'create') then
    raise exception 'Student pickup verification access at this campus is required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.education_students student
    where student.org_id = p_org_id
      and student.branch_id = p_branch_id
      and student.id = p_student_id
  ) then
    raise exception 'The student was not found at this campus.' using errcode = 'P0002';
  end if;
  if char_length(btrim(coalesce(p_pickup_person_name, ''))) not between 1 and 200
    or char_length(coalesce(p_notes, '')) > 1000
    or (
      nullif(btrim(p_verification_reference_masked), '') is not null
      and (
        p_verification_reference_masked !~ '^[xX*#•●0-9 -]+$'
        or p_verification_reference_masked !~ '[xX*#•●]'
        or char_length(regexp_replace(p_verification_reference_masked, '[^0-9]', '', 'g')) > 6
      )
    )
    or (coalesce(p_emergency_exception, false) and char_length(btrim(coalesce(p_notes, ''))) < 5) then
    raise exception 'Pickup verification details or masked ID reference are invalid.' using errcode = '22023';
  end if;
  if p_idempotency_key is null then
    raise exception 'A pickup verification request key is required.' using errcode = '22023';
  end if;
  select * into existing_event
  from public.education_security_pickup_events
  where org_id = p_org_id and idempotency_key = p_idempotency_key;
  if found then
    if existing_event.branch_id <> p_branch_id or existing_event.student_id <> p_student_id then
      raise exception 'The pickup request key was already used for a different student.' using errcode = '22023';
    end if;
    return existing_event.verification_outcome;
  end if;

  select * into authorization_row
  from public.education_security_pickup_authorizations
  where org_id = p_org_id
    and branch_id = p_branch_id
    and student_id = p_student_id
    and (
      (p_authorization_id is not null and id = p_authorization_id)
      or (
        p_authorization_id is null
        and lower(btrim(authorized_person_name)) = lower(btrim(p_pickup_person_name))
        and identification_reference_masked = nullif(btrim(p_verification_reference_masked), '')
      )
    )
  order by (
    status = 'active'
    and valid_from <= current_date
    and (valid_until is null or valid_until >= current_date)
  ) desc, created_at desc
  limit 1
  for share;
  if found then
    v_authorization_id := authorization_row.id;
    v_authorized := authorization_row.status = 'active'
      and authorization_row.valid_from <= current_date
      and (authorization_row.valid_until is null or authorization_row.valid_until >= current_date)
      and lower(btrim(authorization_row.authorized_person_name)) = lower(btrim(p_pickup_person_name))
      and authorization_row.identification_reference_masked is not null
      and authorization_row.identification_reference_masked = nullif(btrim(p_verification_reference_masked), '')
      and coalesce(p_identity_checked, false)
      and (
        authorization_row.guardian_relationship_id is null
        or exists (
          select 1 from public.education_student_guardians relationship
          where relationship.org_id = authorization_row.org_id
            and relationship.id = authorization_row.guardian_relationship_id
            and relationship.branch_id = authorization_row.branch_id
            and relationship.student_id = authorization_row.student_id
            and relationship.status = 'verified'
        )
      );
  elsif p_authorization_id is not null then
    raise exception 'The selected pickup authorization was not found for this student.' using errcode = 'P0002';
  end if;
  v_emergency_approved := coalesce(p_emergency_exception, false)
    and coalesce(p_identity_checked, false)
    and nullif(btrim(p_verification_reference_masked), '') is not null
    and public.education_can_access_branch(p_org_id, p_branch_id, 'education_security', 'approve');

  if v_authorized then
    v_outcome := 'authorized';
    v_approval_status := 'approved';
  elsif v_emergency_approved then
    v_outcome := 'emergency_exception';
    v_approval_status := 'approved';
    v_emergency_approver_id := v_actor_id;
  else
    v_outcome := 'denied';
    v_approval_status := 'rejected';
  end if;

  insert into public.education_security_pickup_events (
    org_id, branch_id, student_id, authorization_id, pickup_person_name,
    verification_outcome, approval_status, identity_checked,
    verification_reference_masked, notes, emergency_approver_id, recorded_by, idempotency_key
  ) values (
    p_org_id, p_branch_id, p_student_id, v_authorization_id,
    btrim(p_pickup_person_name), v_outcome, v_approval_status,
    coalesce(p_identity_checked, false), nullif(btrim(p_verification_reference_masked), ''),
    nullif(btrim(p_notes), ''), v_emergency_approver_id, v_actor_id, p_idempotency_key
  )
  on conflict (org_id, idempotency_key) do nothing
  returning id into v_event_id;
  if v_event_id is null then
    select * into existing_event
    from public.education_security_pickup_events
    where org_id = p_org_id and idempotency_key = p_idempotency_key
    for update;
    if not found
      or existing_event.branch_id <> p_branch_id
      or existing_event.student_id <> p_student_id then
      raise exception 'The pickup request key could not be safely reused.' using errcode = '22023';
    end if;
    return existing_event.verification_outcome;
  end if;

  insert into public.audit_logs (org_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_org_id, v_actor_id, 'security_pickup_' || v_outcome,
    'education_security_pickup_event', v_event_id,
    jsonb_build_object(
      'branch_id', p_branch_id,
      'student_id', p_student_id,
      'authorization_id', v_authorization_id
    )
  );
  return v_outcome;
end;
$$;

revoke all on function public.education_security_register_visit(
  uuid, uuid, text, text, text, text, text, text, text, text, text, text, text,
  text, timestamptz, timestamptz, text, text, text, text, text, boolean
) from public, anon;
revoke all on function public.education_security_review_visit(uuid, uuid, text, text) from public, anon;
revoke all on function public.education_security_check_in_visit(uuid, uuid) from public, anon;
revoke all on function public.education_security_check_out_visit(uuid, uuid, text, text) from public, anon;
grant execute on function public.education_security_register_visit(
  uuid, uuid, text, text, text, text, text, text, text, text, text, text, text,
  text, timestamptz, timestamptz, text, text, text, text, text, boolean
) to authenticated;
grant execute on function public.education_security_review_visit(uuid, uuid, text, text) to authenticated;
grant execute on function public.education_security_check_in_visit(uuid, uuid) to authenticated;
grant execute on function public.education_security_check_out_visit(uuid, uuid, text, text) to authenticated;
revoke all on function public.education_security_create_pickup_authorization(
  uuid, uuid, uuid, text, text, text, text, date, date, text
) from public, anon;
revoke all on function public.education_security_revoke_pickup_authorization(uuid, uuid) from public, anon;
revoke all on function public.education_security_verify_pickup(
  uuid, uuid, uuid, uuid, uuid, text, boolean, text, text, boolean
) from public, anon;
grant execute on function public.education_security_create_pickup_authorization(
  uuid, uuid, uuid, text, text, text, text, date, date, text
) to authenticated;
grant execute on function public.education_security_revoke_pickup_authorization(uuid, uuid) to authenticated;
grant execute on function public.education_security_verify_pickup(
  uuid, uuid, uuid, uuid, uuid, text, boolean, text, text, boolean
) to authenticated;

commit;
