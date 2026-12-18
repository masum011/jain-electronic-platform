-- Read only. Expect 16 RLS tables. No client table privileges or RPC execution.
select c.relname,c.relrowsecurity,has_table_privilege('service_role',c.oid,'select') as backend_read,
has_table_privilege('anon',c.oid,'select,insert,update,delete') as anon_access,
has_table_privilege('authenticated',c.oid,'select,insert,update,delete') as signed_in_access
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' and c.relname in ('profiles','retailers','addresses','brands','categories','products','product_variants','product_images','product_prices','inventory','carts','cart_items','orders','order_items','payments','stock_movements') order by 1;
select proname,has_function_privilege('service_role',p.oid,'execute') as backend,
has_function_privilege('anon',p.oid,'execute') as anon,
has_function_privilege('authenticated',p.oid,'execute') as signed_in
from pg_proc p where pronamespace='public'::regnamespace and proname like 'je_%' and proname<>'je_touch';
select tgname,tgenabled from pg_trigger where tgrelid='auth.users'::regclass and tgname='je_new_user';
select id,public,file_size_limit,allowed_mime_types from storage.buckets;
select count(*) as active_admins from public.profiles where active and role='admin';
