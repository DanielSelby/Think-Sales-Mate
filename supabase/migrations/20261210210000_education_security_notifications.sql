begin;

create table if not exists public.education_security_notifications (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid not null,
  event_id uuid not null,
  notification_type text not null check (notification_type in (
    'visitor', 'pickup', 'incident', 'restricted', 'muster'
  )),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  created_at timestamptz not null default now(),
  unique (org_id, notification_type, event_id),
  foreign key (org_id, branch_id)
    references public.business_locations(org_id, id) on delete restrict
);
create index if not exists education_security_notifications_recent_idx
  on public.education_security_notifications (org_id, branch_id, created_at desc);

alter table public.education_security_notifications enable row level security;
revoke all on public.education_security_notifications from public, anon, authenticated;
grant select on public.education_security_notifications to authenticated;

create policy "education security notifications scoped reads"
  on public.education_security_notifications for select to authenticated
  using (
    (
      notification_type = 'restricted'
      and (
        public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'view')
        or public.education_can_access_branch(org_id, branch_id, 'education_security_restricted', 'edit')
      )
    )
    or (
      notification_type <> 'restricted'
      and (
        public.education_can_access_branch(org_id, branch_id, 'education_security', 'view')
        or public.education_can_access_branch(org_id, branch_id, 'education_security', 'edit')
        or public.education_can_access_branch(org_id, branch_id, 'education_security', 'approve')
      )
    )
  );

create or replace function public.education_security_notify_visit_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_title text;
begin
  if new.event_type not in ('approval_requested', 'rejected', 'cancelled') then
    return new;
  end if;
  v_title := case new.event_type
    when 'approval_requested' then 'Visitor approval requested'
    when 'rejected' then 'Visitor request rejected'
    else 'Visitor visit cancelled'
  end;
  insert into public.education_security_notifications (
    org_id, branch_id, event_id, notification_type, title
  ) values (new.org_id, new.branch_id, new.id, 'visitor', v_title)
  on conflict (org_id, notification_type, event_id) do nothing;
  return new;
end;
$$;

create or replace function public.education_security_notify_pickup_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_title text;
begin
  if new.verification_outcome = 'authorized' then
    return new;
  end if;
  v_title := case new.verification_outcome
    when 'emergency_exception' then 'Emergency pickup exception recorded'
    else 'Pickup verification denied'
  end;
  insert into public.education_security_notifications (
    org_id, branch_id, event_id, notification_type, title
  ) values (new.org_id, new.branch_id, new.id, 'pickup', v_title)
  on conflict (org_id, notification_type, event_id) do nothing;
  return new;
end;
$$;

create or replace function public.education_security_notify_incident_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_title text;
begin
  if new.event_type not in ('reported', 'escalated', 'resolved', 'closed') then
    return new;
  end if;
  v_title := case new.event_type
    when 'reported' then 'Security incident reported'
    when 'escalated' then 'Security incident escalated'
    when 'resolved' then 'Security incident resolved'
    else 'Security incident closed'
  end;
  insert into public.education_security_notifications (
    org_id, branch_id, event_id, notification_type, title
  ) values (new.org_id, new.branch_id, new.id, 'incident', v_title)
  on conflict (org_id, notification_type, event_id) do nothing;
  return new;
end;
$$;

create or replace function public.education_security_notify_restriction_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_title text;
begin
  if new.event_type not in ('created', 'revoked', 'expired') then
    return new;
  end if;
  v_title := case new.event_type
    when 'created' then 'Restricted-access record created'
    when 'revoked' then 'Access restriction revoked'
    else 'Access restriction expired'
  end;
  insert into public.education_security_notifications (
    org_id, branch_id, event_id, notification_type, title
  ) values (new.org_id, new.branch_id, new.id, 'restricted', v_title)
  on conflict (org_id, notification_type, event_id) do nothing;
  return new;
end;
$$;

create or replace function public.education_security_notify_muster_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.muster_status <> 'unaccounted_for' then
    return new;
  end if;
  insert into public.education_security_notifications (
    org_id, branch_id, event_id, notification_type, title
  ) values (
    new.org_id, new.branch_id, new.id, 'muster', 'Visitor marked unaccounted for'
  )
  on conflict (org_id, notification_type, event_id) do nothing;
  return new;
end;
$$;

create trigger education_security_visit_event_notify
  after insert on public.education_security_visit_events
  for each row execute function public.education_security_notify_visit_event();
create trigger education_security_pickup_event_notify
  after insert on public.education_security_pickup_events
  for each row execute function public.education_security_notify_pickup_event();
create trigger education_security_incident_history_notify
  after insert on public.education_security_incident_history
  for each row execute function public.education_security_notify_incident_event();
create trigger education_security_restriction_history_notify
  after insert on public.education_security_restriction_history
  for each row execute function public.education_security_notify_restriction_event();
create trigger education_security_muster_event_notify
  after insert on public.education_security_muster_events
  for each row execute function public.education_security_notify_muster_event();

revoke all on function public.education_security_notify_visit_event() from public, anon, authenticated;
revoke all on function public.education_security_notify_pickup_event() from public, anon, authenticated;
revoke all on function public.education_security_notify_incident_event() from public, anon, authenticated;
revoke all on function public.education_security_notify_restriction_event() from public, anon, authenticated;
revoke all on function public.education_security_notify_muster_event() from public, anon, authenticated;

commit;
