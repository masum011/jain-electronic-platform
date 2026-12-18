-- Upgrade an existing Jain Electronics database. Run in the Dashboard SQL Editor.
begin;
set local search_path = pg_catalog, public;

alter table public.profiles drop constraint profiles_role_check;
update public.profiles set role = 'admin' where role = 'super_admin';
alter table public.profiles add constraint profiles_role_check
  check (role in ('customer', 'retailer', 'admin'));

-- Preserve the existing checkout implementation and its grants. Change only
-- the known account guard, and abort the whole upgrade on an unexpected version.
do $upgrade$
declare
  checkout_sql text := pg_get_functiondef(
    'public.je_checkout(uuid,uuid,uuid,text,jsonb)'::regprocedure
  );
  old_guard constant text := $guard$kind is null or kind='super_admin'$guard$;
  new_guard constant text := $guard$kind is null or kind not in ('customer','retailer')$guard$;
begin
  if strpos(checkout_sql, old_guard) > 0 then
    execute replace(checkout_sql, old_guard, new_guard);
  elsif strpos(checkout_sql, new_guard) = 0 then
    raise exception 'Unexpected je_checkout definition. Review the account check before upgrading.';
  end if;
end $upgrade$;
commit;

select role, count(*) as profiles from public.profiles group by role order by role;
