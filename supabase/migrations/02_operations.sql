begin;
set local search_path=public,pg_catalog;
create function je_variant(product uuid, variant uuid, details jsonb) returns uuid
language plpgsql set search_path=public,pg_catalog as $$
begin
 if variant is null then
 insert into product_variants(product_id,sku,name) values(product,details->>'sku',details->>'name') returning id into variant;
 insert into inventory(variant_id) values(variant);
 else
 update product_variants set sku=details->>'sku',name=details->>'name',active=(details->>'active')::boolean
 where id=variant and product_id=product;
 if not found then raise exception 'Unknown variant'; end if;
 end if;
 insert into product_prices(variant_id,cost,mrp,retail,wholesale)
 values(variant,(details->>'cost')::int,(details->>'mrp')::int,(details->>'retail')::int,(details->>'wholesale')::int)
 on conflict(variant_id) do update set cost=excluded.cost,mrp=excluded.mrp,retail=excluded.retail,wholesale=excluded.wholesale;
 return variant;
end $$;

create function je_stock(actor uuid,variant uuid,amount int,note text) returns void
language plpgsql set search_path=public,pg_catalog as $$
begin
 update inventory set stock=stock+amount where variant_id=variant and available+amount>=0;
 if not found then raise exception 'Insufficient available stock'; end if;
 insert into stock_movements(variant_id,actor_id,delta,reason) values(variant,actor,amount,note);
end $$;

create function je_cart(buyer uuid,variant uuid,qty int,add_item boolean) returns void
language plpgsql set search_path=public,pg_catalog as $$
declare cart uuid;
begin
 insert into carts(user_id) values(buyer) on conflict(user_id) do update set updated_at=now() returning id into cart;
 if qty=0 then delete from cart_items where cart_id=cart and variant_id=variant; return; end if;
 if not exists(select from product_variants v join je_catalog p on p.id=v.product_id where v.id=variant and v.active)
 then raise exception 'Unavailable item'; end if;
 insert into cart_items(cart_id,variant_id,quantity) values(cart,variant,qty)
 on conflict(cart_id,variant_id) do update set quantity=case when add_item then cart_items.quantity+qty else qty end;
 if (select count(*) from cart_items where cart_id=cart)>50 then raise exception 'Cart limit reached'; end if;
end $$;

create function je_checkout(buyer uuid,destination uuid,request_key uuid,pay_method text,expected jsonb) returns uuid
language plpgsql set search_path=public,pg_catalog as $$
declare cart uuid; purchase uuid; shipping jsonb; kind text; item record; unit int; subtotal bigint:=0; n int:=0;
begin
 select role into kind from profiles where id=buyer and active for share;
 if kind is null or kind not in ('customer','retailer') then raise exception 'Account unavailable'; end if;
 if kind='retailer' then
 perform id from retailers where id=buyer and status='approved' for share;
 if not found then raise exception 'Approval required'; end if;
 end if;
 select id into cart from carts where user_id=buyer for update;
 select id into purchase from orders where user_id=buyer and request_id=request_key;
 if found then return purchase; end if;
 select to_jsonb(a)-'user_id'-'created_at'-'updated_at'-'active' into shipping from addresses a
 where a.id=destination and a.user_id=buyer and a.active for share;
 if shipping is null then raise exception 'Choose your delivery address'; end if;
 insert into orders(user_id,request_id,channel,delivery,total)
 values(buyer,request_key,case when kind='retailer' then 'B2B' else 'B2C' end,shipping,0) returning id into purchase;
 -- Mutators lock the parent cart. Lock shared SKU rows in a deterministic order.
 for item in
 select ci.quantity,v.id,v.sku,p.name||' / '||v.name as label,pr.retail,pr.wholesale
 from cart_items ci join product_variants v on v.id=ci.variant_id and v.active
 join products p on p.id=v.product_id and p.active and p.visible
 join categories c on c.id=p.category_id and c.active join brands b on b.id=p.brand_id and b.active
 join product_prices pr on pr.variant_id=v.id
 where ci.cart_id=cart order by v.id for share of v,p,c,b,pr
 loop
 n:=n+1;
 unit:=case when kind='retailer' then item.wholesale else item.retail end;
 if not coalesce(expected @> jsonb_build_array(jsonb_build_object('id',item.id,'price',unit,'quantity',item.quantity)),false)
 then raise exception 'Cart changed. Review current prices'; end if;
 update inventory set reserved=reserved+item.quantity where variant_id=item.id and available>=item.quantity;
 if not found then raise exception 'Insufficient available stock'; end if;
 insert into order_items(order_id,variant_id,name,sku,quantity,price) values(purchase,item.id,item.label,item.sku,item.quantity,unit);
 insert into stock_movements(variant_id,actor_id,order_id,delta,reserved_delta,reason)
 values(item.id,buyer,purchase,0,item.quantity,'reserved');
 subtotal:=subtotal+unit::bigint*item.quantity;
 end loop;
 if n=0 or n<>jsonb_array_length(expected) or n<>(select count(*) from cart_items where cart_id=cart)
 then raise exception 'Cart changed or unavailable'; end if;
 update orders set total=subtotal where id=purchase;
 insert into payments(order_id,method) values(purchase,pay_method);
 delete from cart_items where cart_id=cart;
 return purchase;
end $$;

create function je_order(actor uuid,purchase uuid,stage text,tracking_code text) returns void
language plpgsql set search_path=public,pg_catalog as $$
declare previous text; item record; change int;
begin
 select status into previous from orders where id=purchase for update;
 if previous is null or not (
 (previous='placed' and stage in ('confirmed','cancelled')) or
 (previous='confirmed' and stage in ('shipped','cancelled')) or
 (previous='shipped' and stage='delivered')) then raise exception 'Invalid order transition'; end if;
 if stage='shipped' and exists(select from payments where order_id=purchase and method<>'cod' and status<>'verified')
 then raise exception 'Verify payment first'; end if;
 if stage in ('shipped','cancelled') then
 for item in select * from order_items where order_id=purchase order by variant_id loop
 change:=case when stage='shipped' then -item.quantity else 0 end;
 update inventory set stock=stock+change,reserved=reserved-item.quantity where variant_id=item.variant_id;
 insert into stock_movements(variant_id,actor_id,order_id,delta,reserved_delta,reason)
 values(item.variant_id,actor,purchase,change,-item.quantity,stage);
 end loop;
 end if;
 if stage='cancelled' then update payments set status=case when status='verified' then 'refund_due' else 'void' end where order_id=purchase; end if;
 update orders set status=stage,tracking=coalesce(nullif(tracking_code,''),tracking) where id=purchase;
end $$;

create function je_verify(actor uuid,purchase uuid,receipt text) returns void
language plpgsql set search_path=public,pg_catalog as $$
declare stage text;
begin
 select status into stage from orders where id=purchase for update;
 update payments set status='verified',verified_by=actor,verified_at=now(),reference=receipt
 where order_id=purchase and status='pending' and stage<>'cancelled' and (method<>'cod' or stage='delivered');
 if not found then raise exception 'Payment cannot be verified'; end if;
end $$;

create function je_metrics() returns jsonb language sql set search_path=public,pg_catalog as $$
 select jsonb_build_object('Products',(select count(*) from products where active),
 'Retailers',(select count(*) from retailers),'Customers',(select count(*) from profiles where role='customer'),
 'Orders',(select count(*) from orders),'Sales',(select coalesce(sum(total),0) from orders join payments on orders.id=payments.order_id where payments.status='verified' and orders.status<>'cancelled'))
$$;
revoke all on function je_variant(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function je_variant(uuid,uuid,jsonb) to service_role;
revoke all on function je_stock(uuid,uuid,int,text) from public,anon,authenticated;
grant execute on function je_stock(uuid,uuid,int,text) to service_role;
revoke all on function je_cart(uuid,uuid,int,boolean) from public,anon,authenticated;
grant execute on function je_cart(uuid,uuid,int,boolean) to service_role;
revoke all on function je_checkout(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function je_checkout(uuid,uuid,uuid,text,jsonb) to service_role;
revoke all on function je_order(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function je_order(uuid,uuid,text,text) to service_role;
revoke all on function je_verify(uuid,uuid,text) from public,anon,authenticated;
grant execute on function je_verify(uuid,uuid,text) to service_role;
revoke all on function je_metrics() from public,anon,authenticated;
grant execute on function je_metrics() to service_role;
commit;
