-- Optional reference names for the home links. No example products, orders or prices.
begin;
insert into public.brands(name) select 'boAt' where not exists(select from public.brands where lower(name)='boat');
insert into public.categories(name)
select label from unnest(array['Wireless earbuds','Wireless headphones','Bluetooth neckbands','Bluetooth speakers',
'Wired earphones','Chargers','Charging cables','Electronic accessories']) label
where not exists(select from public.categories c where lower(c.name)=lower(label));
commit;
