create table public.student_saved_startups (
  student_id uuid not null references public.profiles(id) on delete cascade,
  startup_id uuid not null references public.startups(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, startup_id)
);

alter table public.startups add column if not exists team_size text;
alter table public.startups add column if not exists founder_name text;
alter table public.startups add column if not exists mentor_name text;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  startup_id uuid not null references public.startups(id) on delete cascade,
  internship_id uuid references public.internships(id) on delete set null,
  invited_by uuid references public.profiles(id) on delete set null,
  message text not null default '',
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index invitations_student_created_idx on public.invitations(student_id, created_at desc);
create index invitations_startup_status_idx on public.invitations(startup_id, status);

create table public.startup_reports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  startup_id uuid not null references public.startups(id) on delete cascade,
  reason text not null check (reason in ('non_payment','fake_posting','exploitation','inappropriate_behaviour','other')),
  details text not null default '',
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

alter table public.student_saved_startups enable row level security;
alter table public.invitations enable row level security;
alter table public.startup_reports enable row level security;

create policy "Students read their saved startups" on public.student_saved_startups for select to authenticated using (student_id = auth.uid());
create policy "Students save approved startups" on public.student_saved_startups for insert to authenticated with check (student_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student') and exists (select 1 from public.startups s where s.id = startup_id and s.approval_status = 'approved'));
create policy "Students unsave their startups" on public.student_saved_startups for delete to authenticated using (student_id = auth.uid());

create policy "Students and startup owners read invitations" on public.invitations for select to authenticated using (student_id = auth.uid() or exists (select 1 from public.startups s where s.id = startup_id and (s.owner_id = auth.uid() or public.is_admin())));
create policy "Approved startup owners invite students" on public.invitations for insert to authenticated with check (invited_by = auth.uid() and exists (select 1 from public.profiles p where p.id = student_id and p.role = 'student') and exists (select 1 from public.startups s where s.id = startup_id and s.owner_id = auth.uid() and s.approval_status = 'approved') and (internship_id is null or exists (select 1 from public.internships i where i.id = internship_id and i.startup_id = startup_id and i.status = 'approved')));
create policy "Students respond to their pending invitations" on public.invitations for update to authenticated using (student_id = auth.uid() and status = 'pending') with check (student_id = auth.uid() and status in ('accepted','declined'));
revoke update on public.invitations from authenticated;
grant update (status, responded_at) on public.invitations to authenticated;

create policy "Students submit their own startup reports" on public.startup_reports for insert to authenticated with check (student_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student') and exists (select 1 from public.startups s where s.id = startup_id and s.approval_status = 'approved'));
create policy "Students and admins read relevant reports" on public.startup_reports for select to authenticated using (student_id = auth.uid() or public.is_admin());
create policy "Admins manage startup reports" on public.startup_reports for update to authenticated using (public.is_admin()) with check (public.is_admin());

create function public.notify_student_application_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into public.notifications (user_id, title, body)
    select new.student_id, 'Application update', 'Your application status changed to ' || replace(new.status::text, '_', ' ') || '.';
  end if;
  return new;
end;
$$;

create trigger application_status_notification
  after update of status on public.applications
  for each row execute procedure public.notify_student_application_status();

create function public.notify_student_invitation() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, title, body)
  select new.student_id, 'A startup invited you', s.name || ' invited you to explore an internship.'
  from public.startups s where s.id = new.startup_id;
  return new;
end;
$$;

create trigger startup_invitation_notification
  after insert on public.invitations
  for each row execute procedure public.notify_student_invitation();

create function public.get_startup_outcome_summary(target_startup_id uuid)
returns table (completed_count bigint, converted_count bigint, average_rating numeric)
language sql stable security definer set search_path = public as $$
  select
    count(*) filter (where e.completed_at is not null),
    count(*) filter (where e.career_signal = 'full_time_potential'),
    round(avg(e.final_rating)::numeric, 1)
  from public.engagements e
  join public.applications a on a.id = e.application_id
  join public.internships i on i.id = a.internship_id
  join public.startups s on s.id = i.startup_id
  where i.startup_id = target_startup_id and s.approval_status = 'approved';
$$;

revoke all on function public.get_startup_outcome_summary(uuid) from public;
grant execute on function public.get_startup_outcome_summary(uuid) to authenticated;

create or replace function public.get_public_platform_stats()
returns table(verified_students bigint, verified_startups bigint, approved_internships bigint, issued_certificates bigint)
language sql
security definer
set search_path = public
as $$
  select
    (select count(*) from public.profiles where role = 'student' and college_verified_at is not null),
    (select count(*) from public.startups where approval_status = 'approved'),
    (select count(*) from public.internships where status = 'approved'),
    (select count(*) from public.certificates where issued_at is not null);
$$;

revoke all on function public.get_public_platform_stats() from public;
grant execute on function public.get_public_platform_stats() to anon, authenticated;
