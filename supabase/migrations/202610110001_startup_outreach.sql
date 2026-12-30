-- Startup outreach foundation. This is additive; never edit already-applied migrations.

create table public.startup_prospects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  website text,
  website_domain text,
  industry text not null default 'Other' check (length(industry) <= 80),
  stage text not null default '' check (length(stage) <= 60),
  source text not null check (source in ('aic_ace','alumni','student_referral','faculty','manual')),
  business_contact_name text check (business_contact_name is null or length(business_contact_name) <= 120),
  business_contact_email text check (business_contact_email is null or length(business_contact_email) <= 254),
  status text not null default 'target' check (status in ('target','invited','opened','signed_up','approved','posted_need','hired_intern','declined','do_not_contact')),
  owner_admin_id uuid references public.profiles(id) on delete set null,
  notes text not null default '' check (length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index startup_prospects_domain_unique on public.startup_prospects(website_domain) where website_domain is not null;
create index startup_prospects_status_idx on public.startup_prospects(status, created_at desc);
create index startup_prospects_source_idx on public.startup_prospects(source, created_at desc);

create table public.do_not_contact (
  id uuid primary key default gen_random_uuid(),
  contact_type text not null check (contact_type in ('email','domain')),
  contact_value text not null,
  normalized_value text not null,
  reason text not null default '' check (length(reason) <= 500),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(contact_type, normalized_value)
);

create table public.outreach_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 100),
  channel text not null check (channel in ('email','whatsapp','linkedin')),
  purpose text not null check (purpose in ('first_invite','follow_up','how_it_works','thank_you')),
  subject text not null default '' check (length(subject) <= 200),
  body text not null check (length(body) between 1 and 5000),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique(channel, purpose)
);

create table public.outreach_log (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.startup_prospects(id) on delete cascade,
  channel text not null check (channel in ('email','whatsapp','call','meeting')),
  template_id uuid references public.outreach_templates(id) on delete set null,
  summary text not null default '' check (length(summary) <= 2000),
  sent_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index outreach_log_prospect_created_idx on public.outreach_log(prospect_id, created_at desc);

create table public.startup_invites (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.startup_prospects(id) on delete cascade,
  token_hash text not null unique check (length(token_hash) = 64),
  created_by uuid not null references public.profiles(id),
  sent_at timestamptz,
  claimed_at timestamptz,
  claimed_by_user_id uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references public.profiles(id) on delete cascade,
  prospect_id uuid not null references public.startup_prospects(id) on delete cascade,
  note text not null default '' check (length(note) <= 1000),
  created_at timestamptz not null default now(),
  unique(referrer_user_id, prospect_id)
);

alter table public.startups add column if not exists organization_type text not null default 'startup' check (organization_type in ('startup','partner_company'));

alter table public.startup_prospects enable row level security;
alter table public.do_not_contact enable row level security;
alter table public.outreach_templates enable row level security;
alter table public.outreach_log enable row level security;
alter table public.startup_invites enable row level security;
alter table public.referrals enable row level security;

create policy "Only admins manage startup prospects" on public.startup_prospects for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Only admins manage do not contact list" on public.do_not_contact for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Authenticated users read outreach templates" on public.outreach_templates for select to authenticated using (true);
create policy "Only admins edit outreach templates" on public.outreach_templates for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Only admins read or create outreach logs" on public.outreach_log for all to authenticated using (public.is_admin()) with check (public.is_admin() and sent_by = auth.uid());
create policy "Only admins manage startup invite records" on public.startup_invites for all to authenticated using (public.is_admin()) with check (public.is_admin() and created_by = auth.uid());
create policy "Users read their own startup referrals" on public.referrals for select to authenticated using (referrer_user_id = auth.uid() or public.is_admin());
create policy "Users create their own startup referrals" on public.referrals for insert to authenticated with check (referrer_user_id = auth.uid() and exists(select 1 from public.profiles p where p.id = auth.uid()));

grant select, insert, update, delete on public.startup_prospects, public.do_not_contact, public.outreach_templates, public.outreach_log, public.startup_invites, public.referrals to authenticated;

create or replace function public.enforce_startup_do_not_contact() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if exists (
    select 1 from public.do_not_contact d
    where (d.contact_type = 'email' and lower(trim(coalesce(new.business_contact_email,''))) = d.normalized_value)
       or (d.contact_type = 'domain' and lower(trim(coalesce(new.website_domain,''))) = d.normalized_value)
  ) then
    new.status := 'do_not_contact';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger startup_prospect_dnc_guard before insert or update of business_contact_email, website_domain, status on public.startup_prospects
for each row execute procedure public.enforce_startup_do_not_contact();

create or replace function public.mark_matching_prospects_do_not_contact() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  update public.startup_prospects p set status='do_not_contact', updated_at=now()
  where (new.contact_type='email' and lower(trim(coalesce(p.business_contact_email,'')))=new.normalized_value)
     or (new.contact_type='domain' and lower(trim(coalesce(p.website_domain,'')))=new.normalized_value);
  return new;
end;
$$;
create trigger dnc_prospect_guard after insert on public.do_not_contact
for each row execute procedure public.mark_matching_prospects_do_not_contact();

create or replace function public.submit_startup_referral(
  p_name text, p_website text, p_website_domain text, p_industry text,
  p_contact_name text, p_contact_email text, p_note text
) returns boolean
language plpgsql security definer set search_path = public, auth as $$
declare new_prospect_id uuid;
begin
  if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid()) then raise exception 'Sign in to refer a startup'; end if;
  if length(trim(coalesce(p_name,''))) not between 2 and 120 or length(trim(coalesce(p_contact_email,''))) < 3 then raise exception 'Company and business contact are required'; end if;
  if exists(select 1 from public.do_not_contact d where (d.contact_type='email' and d.normalized_value=lower(trim(p_contact_email))) or (d.contact_type='domain' and d.normalized_value=lower(trim(coalesce(p_website_domain,''))))) then raise exception 'This contact has opted out'; end if;
  insert into public.startup_prospects(name, website, website_domain, industry, source, business_contact_name, business_contact_email, status, notes)
  values(trim(p_name), nullif(trim(p_website),''), nullif(lower(trim(p_website_domain)),''), coalesce(nullif(trim(p_industry),''),'Other'), 'student_referral', nullif(trim(p_contact_name),''), lower(trim(p_contact_email)), 'target', '')
  on conflict (website_domain) where website_domain is not null do nothing
  returning id into new_prospect_id;
  if new_prospect_id is null and p_website_domain is not null then
    select id into new_prospect_id from public.startup_prospects where website_domain=lower(trim(p_website_domain));
  end if;
  if new_prospect_id is null then
    insert into public.startup_prospects(name, industry, source, business_contact_name, business_contact_email, status)
    values(trim(p_name), coalesce(nullif(trim(p_industry),''),'Other'), 'student_referral', nullif(trim(p_contact_name),''), lower(trim(p_contact_email)), 'target') returning id into new_prospect_id;
  end if;
  insert into public.referrals(referrer_user_id, prospect_id, note) values(auth.uid(), new_prospect_id, coalesce(left(trim(p_note),1000),'')) on conflict(referrer_user_id,prospect_id) do nothing;
  return true;
end;
$$;
revoke all on function public.submit_startup_referral(text,text,text,text,text,text,text) from public, anon;
grant execute on function public.submit_startup_referral(text,text,text,text,text,text,text) to authenticated;

insert into public.outreach_templates(name,channel,purpose,subject,body) values
('First invite · email','email','first_invite','A simple way to meet verified student builders','Hi {{founder}},\n\nI’m {{sender}} with {{college}}. We’re inviting {{startup}} to meet students who can show verified project work, not just a résumé. Pramana is free for startups in this pilot, and a first listing takes about two minutes.\n\nWould you be open to a short conversation?\n\nBest,\n{{sender}}'),
('First invite · WhatsApp','whatsapp','first_invite','','Hi {{founder}}, this is {{sender}} from {{college}}. We’re inviting {{startup}} to meet college-verified student builders on Pramana. It’s free for startups in this pilot. Open to a short chat?'),
('Follow-up · email','email','follow_up','Following up · {{startup}} and Pramana','Hi {{founder}},\n\nJust following up on my note about Pramana. Founders can create a clear internship brief, review proof-backed student profiles, and keep communication consent-based. There is no fee for startups in this pilot.\n\nIf useful, I can share a short walkthrough.\n\nBest,\n{{sender}}'),
('How it works · email','email','how_it_works','A quick overview for {{startup}}','Hi {{founder}},\n\nPramana helps {{startup}} meet students with college-verified identities and mentor-verified work. You control your listing and hiring decisions; students choose when to share their Skill Passport. Startups are reviewed by {{college}} before listings go live.\n\nBest,\n{{sender}}'),
('Thank you · email','email','thank_you','Thank you from {{college}}','Hi {{founder}},\n\nThank you for working with a student through Pramana. We appreciate {{startup}} creating a scoped learning opportunity and sharing mentor feedback.\n\nBest,\n{{sender}}')
on conflict(channel,purpose) do nothing;
