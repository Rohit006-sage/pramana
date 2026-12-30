create extension if not exists pgcrypto;

create type public.account_role as enum ('student', 'startup', 'admin');
create type public.verification_state as enum ('self_reported', 'mentor_verified');
create type public.internship_state as enum ('draft', 'pending_review', 'approved', 'rejected', 'closed');
create type public.application_state as enum ('applied', 'shortlisted', 'interview', 'selected', 'in_progress', 'completed', 'rejected');
create type public.milestone_state as enum ('not_started', 'in_progress', 'submitted', 'reviewed', 'completed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.account_role not null default 'student',
  display_name text not null,
  handle text unique,
  photo_url text,
  department text,
  year_of_study smallint check (year_of_study between 1 and 8),
  skills jsonb not null default '[]'::jsonb,
  interests text[] not null default '{}',
  github_url text,
  linkedin_url text,
  portfolio_url text,
  availability_hours smallint check (availability_hours between 0 and 80),
  work_modes text[] not null default '{}',
  duration_preference text,
  preferred_domains text[] not null default '{}',
  is_public boolean not null default false,
  college_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.student_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  cgpa numeric(3,2) check (cgpa between 0 and 10),
  resume_path text,
  contact_email text
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  tech_stack text[] not null default '{}',
  github_url text,
  live_url text,
  outcome text,
  verification public.verification_state not null default 'self_reported',
  mentor_feedback text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.startups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  name text not null,
  slug text not null unique,
  logo_url text,
  website text,
  industry text not null,
  stage text,
  is_college_startup boolean not null default false,
  description text not null,
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected','flagged')),
  created_at timestamptz not null default now()
);

create table public.internships (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  title text not null,
  description text not null,
  required_skills text[] not null default '{}',
  duration_weeks smallint not null check (duration_weeks between 1 and 52),
  work_mode text not null check (work_mode in ('remote','hybrid','on_site')),
  stipend_type text not null check (stipend_type in ('paid','unpaid','performance_based')),
  stipend_amount numeric(10,2),
  weekly_hours smallint not null check (weekly_hours between 1 and 80),
  openings smallint not null default 1 check (openings > 0),
  deadline date,
  deliverables text[] not null default '{}',
  milestones jsonb not null default '[]'::jsonb,
  full_time_possible boolean not null default false,
  status public.internship_state not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  internship_id uuid not null references public.internships(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  motivation text not null,
  project_links text[] not null default '{}',
  match_score smallint check (match_score between 0 and 100),
  match_subscores jsonb not null default '{}'::jsonb,
  status public.application_state not null default 'applied',
  created_at timestamptz not null default now(),
  unique (internship_id, student_id)
);

create table public.engagements (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  mentor_id uuid references public.profiles(id) on delete set null,
  started_on date,
  ended_on date,
  career_signal text check (career_signal in ('interview_ready','pre_offer','full_time_potential')),
  final_rating smallint check (final_rating between 1 and 5),
  completed_at timestamptz
);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references public.engagements(id) on delete cascade,
  week_number smallint not null check (week_number between 1 and 52),
  title text not null,
  description text not null default '',
  status public.milestone_state not null default 'not_started',
  submission_url text,
  mentor_feedback text,
  reviewed_at timestamptz,
  unique (engagement_id, week_number)
);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null unique references public.engagements(id) on delete cascade,
  certificate_id text not null unique default ('PR-' || upper(encode(gen_random_bytes(12),'hex'))),
  issued_at timestamptz not null default now(),
  pdf_path text,
  details jsonb not null default '{}'::jsonb
);

create table public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  query_name text not null,
  filters jsonb not null default '{}'::jsonb,
  email_alerts boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index profiles_role_department_idx on public.profiles(role, department, year_of_study);
create index profiles_skills_gin_idx on public.profiles using gin(skills);
create index profiles_interests_gin_idx on public.profiles using gin(interests);
create index projects_student_verification_idx on public.projects(student_id, verification);
create index startups_approval_idx on public.startups(approval_status);
create index internships_status_mode_idx on public.internships(status, work_mode, duration_weeks);
create index internships_skills_gin_idx on public.internships using gin(required_skills);
create index applications_student_status_idx on public.applications(student_id, status);
create index applications_internship_status_idx on public.applications(internship_id, status);
create index milestones_engagement_status_idx on public.milestones(engagement_id, status);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);

create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

create function public.handle_new_auth_user() returns trigger language plpgsql security definer set search_path = public, auth as $$
declare
  signup_role public.account_role;
  college_domain text := lower(coalesce(nullif(current_setting('app.allowed_email_domain', true), ''), 'amrita.edu'));
  company_name text;
begin
  if lower(coalesce(new.raw_user_meta_data->>'role', 'student')) not in ('student', 'startup') then
    raise exception 'Only student and startup self-registration is allowed';
  end if;
  signup_role := coalesce(new.raw_user_meta_data->>'role', 'student')::public.account_role;
  if signup_role = 'student' and split_part(lower(new.email), '@', 2) <> college_domain then
    raise exception 'Student accounts require an approved college email domain';
  end if;
  insert into public.profiles (id, role, display_name, department, year_of_study)
  values (
    new.id,
    signup_role,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)),
    case when signup_role = 'student' then nullif(trim(new.raw_user_meta_data->>'department'), '') end,
    case when signup_role = 'student' then nullif(new.raw_user_meta_data->>'year_of_study', '')::smallint end
  );
  if signup_role = 'startup' then
    company_name := nullif(trim(new.raw_user_meta_data->>'company_name'), '');
    if company_name is null then raise exception 'Startup company name is required'; end if;
    insert into public.startups (owner_id, name, slug, website, industry, stage, is_college_startup, description)
    values (
      new.id,
      company_name,
      left(regexp_replace(lower(company_name), '[^a-z0-9]+', '-', 'g'), 48) || '-' || substr(new.id::text, 1, 8),
      nullif(trim(new.raw_user_meta_data->>'website'), ''),
      coalesce(nullif(trim(new.raw_user_meta_data->>'industry'), ''), 'Other'),
      nullif(trim(new.raw_user_meta_data->>'stage'), ''),
      new.raw_user_meta_data->>'startup_affiliation' = 'college',
      coalesce(nullif(trim(new.raw_user_meta_data->>'description'), ''), company_name)
    );
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

create function public.mark_college_verified() returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  if new.email_confirmed_at is not null and (old.email_confirmed_at is null or old.email_confirmed_at <> new.email_confirmed_at) then
    update public.profiles
    set college_verified_at = new.email_confirmed_at
    where id = new.id and role = 'student' and lower(split_part(new.email, '@', 2)) = lower(coalesce(nullif(current_setting('app.allowed_email_domain', true), ''), 'amrita.edu'));
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute procedure public.mark_college_verified();

alter table public.profiles enable row level security;
alter table public.student_private enable row level security;
alter table public.projects enable row level security;
alter table public.startups enable row level security;
alter table public.internships enable row level security;
alter table public.applications enable row level security;
alter table public.engagements enable row level security;
alter table public.milestones enable row level security;
alter table public.certificates enable row level security;
alter table public.saved_searches enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;

create policy "Published profiles and own profile are readable" on public.profiles for select to anon, authenticated using ((is_public and role = 'student') or (auth.uid() is not null and id = auth.uid()) or public.is_admin());
create policy "A student can publish their own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = 'student');
revoke update on public.profiles from authenticated;
grant update (display_name, handle, photo_url, department, year_of_study, skills, interests, github_url, linkedin_url, portfolio_url, availability_hours, work_modes, duration_preference, preferred_domains, is_public) on public.profiles to authenticated;
create policy "Users read their own private profile" on public.student_private for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "Users manage their own private profile" on public.student_private for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Public projects are visible with a published passport" on public.projects for select using (exists(select 1 from public.profiles p where p.id=student_id and (p.is_public or p.id=auth.uid() or public.is_admin())));
create policy "Students create their own projects" on public.projects for insert to authenticated with check (student_id=auth.uid());
create policy "Students edit unverified project details" on public.projects for update to authenticated using (student_id=auth.uid() and verification='self_reported') with check (student_id=auth.uid() and verification='self_reported');
create policy "Admins verify projects" on public.projects for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Approved startups are public" on public.startups for select using (approval_status='approved' or owner_id=auth.uid() or public.is_admin());
create policy "Startup owners create a pending company" on public.startups for insert to authenticated with check (owner_id=auth.uid());
create policy "Admins review startups" on public.startups for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Owners edit unapproved company details" on public.startups for update to authenticated using (owner_id=auth.uid() and approval_status='pending') with check (owner_id=auth.uid() and approval_status='pending');

create policy "Approved listings are visible" on public.internships for select using (status='approved' or exists(select 1 from public.startups s where s.id=startup_id and (s.owner_id=auth.uid() or public.is_admin())));
create policy "Approved startups can create listings" on public.internships for insert to authenticated with check (exists(select 1 from public.startups s where s.id=startup_id and s.owner_id=auth.uid() and s.approval_status='approved'));
create policy "Startup owners and admins review listings" on public.internships for update to authenticated using (exists(select 1 from public.startups s where s.id=startup_id and (s.owner_id=auth.uid() or public.is_admin()))) with check (exists(select 1 from public.startups s where s.id=startup_id and (s.owner_id=auth.uid() or public.is_admin())));

create policy "Applicants and listing owners read applications" on public.applications for select to authenticated using (student_id=auth.uid() or exists(select 1 from public.internships i join public.startups s on s.id=i.startup_id where i.id=internship_id and (s.owner_id=auth.uid() or public.is_admin())));
create policy "Students apply to approved internships" on public.applications for insert to authenticated with check (student_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='student') and exists(select 1 from public.internships i where i.id=internship_id and i.status='approved'));
create policy "Startup owners update application decisions" on public.applications for update to authenticated using (exists(select 1 from public.internships i join public.startups s on s.id=i.startup_id where i.id=internship_id and (s.owner_id=auth.uid() or public.is_admin()))) with check (exists(select 1 from public.internships i join public.startups s on s.id=i.startup_id where i.id=internship_id and (s.owner_id=auth.uid() or public.is_admin())));

create policy "Engagement parties can read" on public.engagements for select to authenticated using (exists(select 1 from public.applications a join public.internships i on i.id=a.internship_id join public.startups s on s.id=i.startup_id where a.id=application_id and (a.student_id=auth.uid() or s.owner_id=auth.uid() or public.is_admin())));
create policy "Engagement parties can manage milestones" on public.milestones for all to authenticated using (exists(select 1 from public.engagements e join public.applications a on a.id=e.application_id join public.internships i on i.id=a.internship_id join public.startups s on s.id=i.startup_id where e.id=engagement_id and (a.student_id=auth.uid() or s.owner_id=auth.uid() or public.is_admin()))) with check (exists(select 1 from public.engagements e join public.applications a on a.id=e.application_id join public.internships i on i.id=a.internship_id join public.startups s on s.id=i.startup_id where e.id=engagement_id and (a.student_id=auth.uid() or s.owner_id=auth.uid() or public.is_admin())));
create policy "Certificate owners can verify public records" on public.certificates for select using (exists(select 1 from public.engagements e join public.applications a on a.id=e.application_id where e.id=engagement_id and (a.student_id=auth.uid() or public.is_admin())) or exists(select 1 from public.engagements e join public.applications a on a.id=e.application_id where e.id=engagement_id and a.status='completed'));
create policy "Startup owners manage saved searches" on public.saved_searches for all to authenticated using (exists(select 1 from public.startups s where s.id=startup_id and (s.owner_id=auth.uid() or public.is_admin()))) with check (exists(select 1 from public.startups s where s.id=startup_id and s.owner_id=auth.uid() and s.approval_status='approved'));
create policy "Users read and update own notifications" on public.notifications for all to authenticated using (user_id=auth.uid() or public.is_admin()) with check (user_id=auth.uid() or public.is_admin());
create policy "Only admins read audit history" on public.audit_log for select to authenticated using (public.is_admin());
