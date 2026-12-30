create function public.prevent_profile_role_change() returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.role is distinct from old.role and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Profile roles can only be changed by a trusted service';
  end if;
  return new;
end;
$$;

create trigger profile_role_is_service_managed
  before update of role on public.profiles
  for each row execute procedure public.prevent_profile_role_change();

alter table public.certificates
  alter column certificate_id set default ('PR-' || upper(encode(gen_random_bytes(12), 'hex')));

update public.certificates
set certificate_id = 'PR-' || upper(encode(gen_random_bytes(12), 'hex'))
where certificate_id like 'SP-%';
