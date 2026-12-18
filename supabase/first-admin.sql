-- Manual only. Create a dedicated, verified user in Authentication first.
-- Replace both placeholders IN THE SQL EDITOR ONLY. Never enter a password here.
do $$
declare
 target uuid:='REPLACE_WITH_AUTH_USER_UUID';
 expected_email text:='REPLACE_WITH_VERIFIED_EMAIL';
begin
 lock table public.profiles in share row exclusive mode;
 if exists(select 1 from public.profiles where role not in ('customer','retailer')) then
   raise exception 'An administrator already exists';
 end if;
 if not exists(select 1 from auth.users where id=target and lower(email)=lower(expected_email)
   and email_confirmed_at is not null and deleted_at is null) then
   raise exception 'Check the verified user and email';
 end if;
 if exists(select 1 from public.retailers where id=target) or exists(select 1 from public.orders where user_id=target)
 then raise exception 'Use a dedicated administrator identity'; end if;
 insert into public.profiles(id,email,name,role)
 values(target,expected_email,'Admin','admin')
 on conflict(id) do update set role='admin'
 where lower(profiles.email)=lower(expected_email) and profiles.role='customer' and profiles.active;
 if not found then raise exception 'Profile mismatch or inactive account'; end if;
end $$;
select id,role,active from public.profiles where role='admin';
