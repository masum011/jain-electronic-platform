-- Read only. Review hidden tables, functions, triggers, policies and bucket configuration first.
select table_name,column_name,data_type from information_schema.columns where table_schema='public' order by table_name,ordinal_position;
select routine_name from information_schema.routines where routine_schema='public';
select trigger_name from information_schema.triggers where event_object_schema='auth' and event_object_table='users';
select * from pg_policies where schemaname in ('public','storage');
select id,public,file_size_limit,allowed_mime_types from storage.buckets;
