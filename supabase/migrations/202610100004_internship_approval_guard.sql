create function public.prevent_non_admin_internship_approval_change() returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.status is distinct from old.status
    and coalesce(auth.role(), '') <> 'service_role'
    and not public.is_admin() then
    raise exception 'Only an administrator can change internship approval status';
  end if;
  return new;
end;
$$;

create trigger internship_status_is_admin_managed
  before update of status on public.internships
  for each row execute procedure public.prevent_non_admin_internship_approval_change();
