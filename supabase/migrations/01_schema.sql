-- Single-use, fail closed on conflicts. Prices are integer INR paise.
begin;
set local search_path=public,pg_catalog;
do $$ declare t text;
begin
 foreach t in array array['profiles','retailers','addresses','brands','categories','products','product_variants','product_images','product_prices','inventory','carts','cart_items','orders','order_items','payments','stock_movements'] loop
 if to_regclass('public.'||t) is not null then raise exception 'Existing relation %, stop and reconcile',t; end if;
 end loop;
end $$;
create table profiles (
 id uuid primary key references auth.users(id),
 email text not null unique,
 name text not null,
 role text not null check(role in ('customer','retailer','admin')),
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table retailers (
 id uuid primary key references profiles(id),
 business text not null,
 phone text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table addresses (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references profiles(id),
 recipient text not null,
 phone text not null,
 street text not null,
 city text not null,
 state text not null,
 pin text not null check(pin ~ '^[1-9][0-9]{5}$'),
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table brands (
 id uuid primary key default gen_random_uuid(),
 name text not null unique,
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table categories (
 id uuid primary key default gen_random_uuid(),
 name text not null unique,
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table products (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 brand_id uuid not null references brands(id),
 category_id uuid not null references categories(id),
 model text not null,
 description text not null,
 specs jsonb not null check(jsonb_typeof(specs)='object'),
 warranty text not null,
 visible boolean not null default false,
 featured boolean not null default false,
 active boolean not null default true,
 unique(brand_id,model),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table product_variants (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references products(id),
 sku text not null unique,
 name text not null,
 active boolean not null default true,
 unique(product_id,name),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table product_images (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references products(id),
 url text not null unique,
 position integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table product_prices (
 id uuid primary key default gen_random_uuid(),
 variant_id uuid not null unique references product_variants(id),
 cost integer not null check(cost>=0),
 mrp integer not null check(mrp between 1 and 100000000),
 retail integer not null check(retail between 1 and mrp),
 wholesale integer not null check(wholesale between 1 and retail),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table inventory (
 id uuid primary key default gen_random_uuid(),
 variant_id uuid not null unique references product_variants(id),
 stock integer not null default 0,
 reserved integer not null default 0,
 available integer generated always as (stock-reserved) stored,
 check(stock>=reserved and reserved>=0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table carts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique references profiles(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table cart_items (
 id uuid primary key default gen_random_uuid(),
 cart_id uuid not null references carts(id),
 variant_id uuid not null references product_variants(id),
 quantity integer not null check(quantity between 1 and 999),
 unique(cart_id,variant_id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table orders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references profiles(id),
 request_id uuid not null,
 channel text not null check(channel in ('B2B','B2C')),
 delivery jsonb not null,
 total bigint not null check(total>=0),
 status text not null default 'placed' check(status in ('placed','confirmed','shipped','delivered','cancelled')),
 tracking text not null default '',
 unique(user_id,request_id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table order_items (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references orders(id),
 variant_id uuid not null references product_variants(id),
 name text not null,
 sku text not null,
 quantity integer not null check(quantity between 1 and 999),
 price integer not null check(price>0),
 unique(order_id,variant_id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table payments (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null unique references orders(id),
 method text not null check(method in ('cod','upi','bank')),
 status text not null default 'pending' check(status in ('pending','verified','void','refund_due','refunded')),
 reference text,
 verified_by uuid references profiles(id),
 verified_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table stock_movements (
 id uuid primary key default gen_random_uuid(),
 variant_id uuid not null references product_variants(id),
 actor_id uuid not null references profiles(id),
 order_id uuid references orders(id),
 delta integer not null,
 reserved_delta integer not null default 0,
 reason text not null,
 check(delta<>0 or reserved_delta<>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create function je_touch() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end $$;
revoke execute on function je_touch() from public,anon,authenticated;
do $$ declare t text;
begin
 foreach t in array array['profiles','retailers','addresses','brands','categories','products','product_variants','product_images','product_prices','inventory','carts','cart_items','orders','order_items','payments','stock_movements'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
 execute format('grant select,insert,update on public.%I to service_role',t);
 execute format('create policy backend_only on public.%I for all to service_role using(true) with check(true)',t);
 execute format('create trigger touch before update on public.%I for each row execute function public.je_touch()',t);
 end loop;
end $$;
grant delete on cart_items,product_images to service_role;
revoke update on stock_movements,order_items from service_role;
grant usage on schema public to service_role;
create index profile_role on profiles(role,created_at desc);
create index applications on retailers(status);
create index user_addresses on addresses(user_id);
create index product_category on products(category_id);
create index product_listing on products(featured,created_at desc) where active and visible;
create index image_sequence on product_images(product_id,position);
create index low_stock on inventory(available);
create index carts_by_variant on cart_items(variant_id);
create index order_history on orders(user_id,created_at desc);
create index recent_orders on orders(created_at desc);
create index orders_stage on orders(status,created_at desc);
create index items_by_variant on order_items(variant_id);
create index payment_actor on payments(verified_by);
create unique index payment_reference on payments(lower(reference)) where method<>'cod';
create index stock_actor on stock_movements(actor_id);
create index stock_order on stock_movements(order_id);
create index stock_history on stock_movements(variant_id,created_at desc);

-- Untrusted metadata can request a pending application only. Admin rights are assigned manually.
create schema je_private;
revoke all on schema je_private from public,anon,authenticated;
create function je_private.on_signup() returns trigger language plpgsql security definer set search_path='' as $$
declare m jsonb:=new.raw_user_meta_data; applying boolean:=coalesce(m->>'account'='retailer',false);
begin
 if new.email is null then return new; end if;
 insert into public.profiles(id,email,name,role)
 values(new.id,new.email,left(coalesce(nullif(m->>'name',''),new.email),120),case when applying then 'retailer' else 'customer' end);
 if applying then
 insert into public.retailers(id,business,phone) values(new.id,left(coalesce(m->>'business',''),150),left(coalesce(m->>'phone',''),20));
 end if;
 return new;
end $$;
revoke all on function je_private.on_signup() from public,anon,authenticated;
create trigger je_new_user after insert on auth.users for each row execute function je_private.on_signup();

-- Live catalogue visibility includes parent entities. Always project the appropriate price column in Express.
create view je_catalog with (security_invoker=true) as
 select p.*,b.name as brand,c.name as category from products p
 join brands b on b.id=p.brand_id and b.active join categories c on c.id=p.category_id and c.active
 where p.visible and p.active and exists(select 1 from product_variants v where v.product_id=p.id and v.active);
revoke all on je_catalog from public,anon,authenticated;
grant select on je_catalog to service_role;
commit;
