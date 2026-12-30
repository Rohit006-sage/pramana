alter table public.profiles
  add column if not exists profile_visibility text not null default 'visible'
    check (profile_visibility in ('visible','connected','hidden')),
  add column if not exists mentor_verified_at timestamptz;

create table public.profile_contacts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email text,
  phone text,
  linkedin_url text,
  updated_at timestamptz not null default now()
);
insert into public.profile_contacts(user_id, linkedin_url)
select id, linkedin_url from public.profiles where linkedin_url is not null
on conflict (user_id) do update set linkedin_url=excluded.linkedin_url;
alter table public.profiles drop column if exists linkedin_url;
alter table public.profile_contacts enable row level security;
create policy "Users manage their own contact details" on public.profile_contacts for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

create or replace function public.guard_network_profile_fields() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if new.mentor_verified_at is distinct from old.mentor_verified_at and not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Mentor verification must be changed through trusted actions';
  end if;
  return new;
end;
$$;

create table public.needs (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.profiles(id) on delete cascade,
  startup_id uuid references public.startups(id) on delete cascade,
  title text not null check (length(title) between 4 and 120),
  need_type text not null check (need_type in ('internship','project','teammate','mentor','task')),
  description text not null check (length(description) between 20 and 4000),
  scope text not null default '',
  deliverables text[] not null default '{}',
  duration text not null,
  weekly_commitment smallint not null default 0 check (weekly_commitment between 0 and 80),
  work_mode text not null check (work_mode in ('remote','hybrid','on_site','flexible')),
  location text,
  openings smallint not null default 1 check (openings between 1 and 100),
  deadline date,
  compensation_type text not null check (compensation_type in ('paid','unpaid','performance_based','not_applicable')),
  compensation_amount numeric(10,2) check (compensation_amount is null or compensation_amount >= 0),
  visibility text not null default 'campus' check (visibility in ('campus','verified_public')),
  status text not null default 'draft' check (status in ('draft','pending_approval','open','filled','closed','expired')),
  conversion_possible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((need_type in ('mentor','teammate') and compensation_type = 'not_applicable') or (need_type not in ('mentor','teammate') and compensation_type <> 'not_applicable')),
  check (need_type <> 'internship' or startup_id is not null)
);

create table public.need_skills (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  skill_name text not null check (length(skill_name) between 1 and 40),
  min_level smallint not null default 1 check (min_level between 1 and 5),
  is_nice_to_have boolean not null default false,
  unique (need_id, skill_name, is_nice_to_have)
);

create table public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles(id) on delete cascade,
  to_user uuid not null references public.profiles(id) on delete cascade,
  need_id uuid references public.needs(id) on delete set null,
  request_type text not null check (request_type in ('invite','request','intro')),
  message text not null check (length(trim(message)) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending','accepted','declined','expired','withdrawn')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  expires_at timestamptz not null default now() + interval '14 days',
  check (from_user <> to_user),
  unique (from_user, to_user, need_id, status)
);

create or replace function public.notify_connection_state() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if tg_op='INSERT' then
    insert into public.notifications(user_id,title,body) values(new.to_user,'New connection request','A Pramana member sent you a request. Review it before sharing contact details.');
  elsif new.status is distinct from old.status then
    insert into public.notifications(user_id,title,body) values(new.from_user,
      case new.status when 'accepted' then 'Connection accepted' when 'declined' then 'Connection update' else 'Connection update' end,
      case new.status when 'accepted' then 'Your request was accepted. Contact sharing is now available.' when 'declined' then 'Your request was declined. You can keep building your proof and explore another opportunity.' else 'The connection request status changed.' end);
  end if;
  return new;
end;
$$;
create trigger connection_state_notification after insert or update of status on public.connection_requests
for each row execute procedure public.notify_connection_state();

create table public.shortlists (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'Shortlist',
  created_at timestamptz not null default now(),
  unique (need_id, owner_id, name)
);

create table public.shortlist_items (
  id uuid primary key default gen_random_uuid(),
  shortlist_id uuid not null references public.shortlists(id) on delete cascade,
  person_id uuid not null references public.profiles(id) on delete cascade,
  note text not null default '' check (length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (shortlist_id, person_id)
);

create table public.endorsements (
  id uuid primary key default gen_random_uuid(),
  endorser_id uuid not null references public.profiles(id) on delete cascade,
  endorsed_id uuid not null references public.profiles(id) on delete cascade,
  skill_name text not null check (length(skill_name) between 1 and 60),
  note text not null check (length(trim(note)) between 10 and 400),
  connection_id uuid not null references public.connection_requests(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (endorser_id <> endorsed_id),
  unique (endorser_id, endorsed_id, skill_name, connection_id)
);

create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

drop policy if exists "Published profiles and own profile are readable" on public.profiles;
drop policy if exists "Visible profiles and own profile are readable" on public.profiles;
create policy "Visible profiles and own profile are readable" on public.profiles for select to anon, authenticated using (
  id=auth.uid() or public.is_admin() or (
    not exists(select 1 from public.blocks b where (b.blocker_id=auth.uid() and b.blocked_id=id) or (b.blocker_id=id and b.blocked_id=auth.uid())) and
    ((is_public and profile_visibility='visible' and role='student') or
     (profile_visibility='connected' and exists(select 1 from public.connection_requests c where c.status='accepted' and ((c.from_user=auth.uid() and c.to_user=id) or (c.to_user=auth.uid() and c.from_user=id)))))
  )
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  need_id uuid references public.needs(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  category text not null check (category in ('misleading','safety','fees','spam','harassment','other')),
  details text not null check (length(trim(details)) between 10 and 2000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  resolution_note text,
  created_at timestamptz not null default now(),
  check (need_id is not null or reported_user_id is not null)
);

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  agent_name text not null check (length(agent_name) <= 60),
  input_hash text not null check (length(input_hash) = 64),
  output_redacted jsonb not null default '{}'::jsonb,
  used_fallback boolean not null,
  latency_ms integer not null default 0 check (latency_ms >= 0),
  token_count integer check (token_count is null or token_count >= 0),
  created_at timestamptz not null default now()
);

create table public.agent_rate_limits (
  user_id uuid not null references public.profiles(id) on delete cascade,
  agent_name text not null,
  window_start timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, agent_name, window_start)
);

create table public.agent_config (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.agent_config(singleton,enabled) values(true,false) on conflict(singleton) do nothing;

create or replace function public.accepted_connection_contacts(p_connection_id uuid)
returns table (user_id uuid, email text, phone text, linkedin_url text)
language sql security definer set search_path = public, auth as $$
  select pc.user_id, pc.email, pc.phone, pc.linkedin_url
  from public.connection_requests c
  join public.profile_contacts pc on pc.user_id in (c.from_user, c.to_user)
  where c.id=p_connection_id and c.status='accepted' and auth.uid() in (c.from_user,c.to_user)
$$;
revoke all on function public.accepted_connection_contacts(uuid) from public, anon;
grant execute on function public.accepted_connection_contacts(uuid) to authenticated;

create or replace function public.consume_agent_rate_limit(p_agent_name text, p_max_requests integer default 25)
returns boolean language plpgsql security invoker set search_path = public, auth as $$
declare current_count integer;
begin
  if auth.uid() is null or p_agent_name is null or length(p_agent_name) > 60 then return false; end if;
  insert into public.agent_rate_limits(user_id, agent_name, window_start, request_count)
  values(auth.uid(), p_agent_name, date_trunc('day', now()), 1)
  on conflict(user_id, agent_name, window_start) do update
    set request_count = public.agent_rate_limits.request_count + 1
    where public.agent_rate_limits.request_count < greatest(1, least(p_max_requests, 100))
  returning request_count into current_count;
  return current_count is not null;
end;
$$;
grant execute on function public.consume_agent_rate_limit(text, integer) to authenticated;

create or replace view public.people_directory with (security_invoker=true) as
select p.id, p.display_name, p.department, p.year_of_study, p.skills, p.availability_hours, p.work_modes, p.profile_visibility,
  (select count(*)::integer from public.projects pr where pr.student_id=p.id and pr.verification='mentor_verified') as verified_projects,
  (select count(*)::integer from public.certificates c join public.engagements e on e.id=c.engagement_id join public.applications a on a.id=e.application_id where a.student_id=p.id) as certificates
from public.profiles p where p.role='student' and p.is_public=true and p.college_verified_at is not null and p.profile_visibility='visible'
  and not exists(select 1 from public.blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.id) or (b.blocker_id=p.id and b.blocked_id=auth.uid()));
grant select on public.people_directory to authenticated;

create index needs_feed_idx on public.needs (status, need_type, created_at desc);
create index needs_owner_idx on public.needs (poster_id, status, created_at desc);
create index need_skills_name_idx on public.need_skills (lower(skill_name));
create index connections_incoming_idx on public.connection_requests (to_user, status, created_at desc);
create index connections_outgoing_idx on public.connection_requests (from_user, status, created_at desc);
create index reports_status_idx on public.reports (status, created_at desc);
create index agent_runs_user_idx on public.agent_runs (user_id, agent_name, created_at desc);

create or replace function public.guard_network_profile_fields() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if new.mentor_verified_at is distinct from old.mentor_verified_at and not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Mentor verification must be changed through trusted actions';
  end if;
  return new;
end;
$$;
create trigger protect_network_profile_fields before update on public.profiles
for each row execute procedure public.guard_network_profile_fields();

create or replace function public.prevent_blocked_connection() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if exists (select 1 from public.blocks b where (b.blocker_id = new.from_user and b.blocked_id = new.to_user) or (b.blocker_id = new.to_user and b.blocked_id = new.from_user)) then
    raise exception 'A connection cannot be created for blocked users';
  end if;
  if (select count(*) from public.connection_requests r where r.from_user = new.from_user and r.created_at > now() - interval '24 hours') >= 10 then
    raise exception 'Daily connection request limit reached';
  end if;
  if new.need_id is not null and exists(select 1 from public.connection_requests r where r.from_user=new.from_user and r.to_user=new.to_user and r.need_id=new.need_id and r.status='pending') then
    raise exception 'An open request already exists for this Need';
  end if;
  if exists(select 1 from public.connection_requests r where r.from_user=new.from_user and r.to_user=new.to_user and r.status='declined' and r.responded_at > now() - interval '7 days') then
    raise exception 'Please wait before sending another request';
  end if;
  return new;
end;
$$;
create trigger connection_request_guard before insert on public.connection_requests
for each row execute procedure public.prevent_blocked_connection();

create or replace function public.guard_need_publication() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if new.status='open' and new.startup_id is not null and not exists(select 1 from public.startups s where s.id=new.startup_id and s.approval_status='approved') then
    raise exception 'An organization must be approved before publishing a Need';
  end if;
  if new.status='open' and exists(select 1 from public.profiles p where p.id=new.poster_id and p.role='student') and new.compensation_type='paid' then
    raise exception 'Students cannot publish paid hiring Needs';
  end if;
  return new;
end;
$$;
create trigger need_publication_guard before insert or update of status on public.needs
for each row execute procedure public.guard_need_publication();

alter table public.needs enable row level security;
alter table public.need_skills enable row level security;
alter table public.connection_requests enable row level security;
alter table public.shortlists enable row level security;
alter table public.shortlist_items enable row level security;
alter table public.endorsements enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.agent_runs enable row level security;
alter table public.agent_rate_limits enable row level security;
alter table public.agent_config enable row level security;

create policy "Open verified Needs are discoverable" on public.needs for select to authenticated using (
  (status = 'open' and (visibility = 'verified_public' or exists(select 1 from public.profiles p where p.id = auth.uid() and p.college_verified_at is not null))
  or poster_id = auth.uid() or public.is_admin()) and not exists(select 1 from public.blocks b where (b.blocker_id=auth.uid() and b.blocked_id=poster_id) or (b.blocker_id=poster_id and b.blocked_id=auth.uid()))
);
create policy "Eligible people create Needs" on public.needs for insert to authenticated with check (
  poster_id = auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and (p.role='student' or p.role='startup' or p.mentor_verified_at is not null))
  and (need_type not in ('internship') or (startup_id is not null and exists(select 1 from public.startups s where s.id=startup_id and s.owner_id=auth.uid() and (s.approval_status='approved' or status in ('draft','pending_approval')))))
  and (need_type not in ('teammate','mentor') or compensation_type='not_applicable')
  and (not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='student') or compensation_type <> 'paid')
);
create policy "Need owners edit their drafts and open Needs" on public.needs for update to authenticated using (poster_id=auth.uid() or public.is_admin()) with check (
  (poster_id=auth.uid() and (status in ('draft','closed','filled','pending_approval') or (status='open' and (startup_id is null or exists(select 1 from public.startups s where s.id=startup_id and s.approval_status='approved'))))) or public.is_admin()
);
create policy "Need owners remove drafts" on public.needs for delete to authenticated using ((poster_id=auth.uid() and status='draft') or public.is_admin());
create policy "Need skills visible with Need" on public.need_skills for select to authenticated using (exists(select 1 from public.needs n where n.id=need_id));
create policy "Need owners manage skills" on public.need_skills for all to authenticated using (exists(select 1 from public.needs n where n.id=need_id and (n.poster_id=auth.uid() or public.is_admin()))) with check (exists(select 1 from public.needs n where n.id=need_id and (n.poster_id=auth.uid() or public.is_admin())));

create policy "Participants read their connection requests" on public.connection_requests for select to authenticated using (from_user=auth.uid() or to_user=auth.uid() or public.is_admin());
create policy "Users send consent requests" on public.connection_requests for insert to authenticated with check (from_user=auth.uid() and length(trim(message))>=10 and exists(select 1 from public.profiles p where p.id=to_user and p.profile_visibility <> 'hidden') and (need_id is null or exists(select 1 from public.needs n where n.id=need_id and (n.status='open' or n.poster_id=auth.uid()))));
create policy "Recipient responds and sender withdraws" on public.connection_requests for update to authenticated using ((to_user=auth.uid() and status='pending') or (from_user=auth.uid() and status='pending') or public.is_admin()) with check ((to_user=auth.uid() and status in ('accepted','declined')) or (from_user=auth.uid() and status='withdrawn') or public.is_admin());

create policy "Need owner manages own shortlist" on public.shortlists for all to authenticated using (owner_id=auth.uid() or public.is_admin()) with check (owner_id=auth.uid() and exists(select 1 from public.needs n where n.id=need_id and n.poster_id=auth.uid()));
create policy "Shortlist items visible to owner" on public.shortlist_items for all to authenticated using (exists(select 1 from public.shortlists s where s.id=shortlist_id and (s.owner_id=auth.uid() or public.is_admin()))) with check (exists(select 1 from public.shortlists s where s.id=shortlist_id and s.owner_id=auth.uid()));
create policy "Accepted collaborators read endorsements" on public.endorsements for select to authenticated using (endorser_id=auth.uid() or endorsed_id=auth.uid() or public.is_admin());
create policy "Collaborators create endorsements" on public.endorsements for insert to authenticated with check (endorser_id=auth.uid() and exists(select 1 from public.connection_requests c where c.id=connection_id and c.status='accepted' and ((c.from_user=auth.uid() and c.to_user=endorsed_id) or (c.to_user=auth.uid() and c.from_user=endorsed_id))));
create policy "Users manage their blocks" on public.blocks for all to authenticated using (blocker_id=auth.uid()) with check (blocker_id=auth.uid());
create policy "Users report concerns" on public.reports for insert to authenticated with check (reporter_id=auth.uid());
create policy "Reporters and admins read reports" on public.reports for select to authenticated using (reporter_id=auth.uid() or public.is_admin());
create policy "Admins resolve reports" on public.reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Users can create their own agent audit" on public.agent_runs for insert to authenticated with check (user_id=auth.uid());
create policy "Users and admins read agent audit" on public.agent_runs for select to authenticated using (user_id=auth.uid() or public.is_admin());
create policy "Users manage own rate counters" on public.agent_rate_limits for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "Admins review agent control and audit" on public.agent_config for select to authenticated using (public.is_admin());
create policy "Admins control agents" on public.agent_config for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.needs, public.need_skills, public.connection_requests, public.shortlists, public.shortlist_items, public.endorsements, public.blocks, public.reports to authenticated;
grant select, insert on public.agent_runs to authenticated;
grant select, insert, update on public.agent_rate_limits to authenticated;
grant select, update on public.agent_config to authenticated;
grant select, insert, update, delete on public.profile_contacts to authenticated;
