begin;
-- No client object policies. Private reads use short-lived signed URLs issued by Express.
do $$ begin
 if exists(select from pg_policies where schemaname='storage' and tablename='objects') then
 raise exception 'Review existing storage policies before setting up these buckets';
 end if;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
select b,b,b in ('product-images','brand-assets'),5242880,
 case when b in ('product-images','brand-assets') then array['image/webp'] else array['application/pdf'] end
from unnest(array['product-images','brand-assets','retailer-documents','invoices']) as b;
commit;
