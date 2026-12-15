-- Phase 7 (launch): plans on packages, orders/payments, plan expiry, account deletion log.
alter table packages add column if not exists plan text not null default 'silver' check (plan in ('free','silver','gold'));
-- map existing packages: free ones -> free, the most expensive half -> gold
update packages set plan = 'free' where price_bdt = 0;
update packages p set plan = 'gold' from (
  select id, ntile(2) over (partition by region order by price_bdt) half from packages where price_bdt > 0
) x where x.id = p.id and x.half = 2 and p.plan <> 'free';
update packages set plan = 'gold' where name ilike '%gold%' or name ilike '%premium%';

alter table profiles add column if not exists plan_expires_at timestamptz;

create table if not exists orders (
  id serial primary key,
  media_center_id int not null references media_centers(id),
  profile_id int references profiles(id) on delete set null,
  user_id int references users(id) on delete set null,
  package_id int references packages(id) on delete set null,
  plan text not null,
  duration_days int not null,
  amount_bdt numeric(10,2) not null,
  method text not null check (method in ('bkash','nagad','sslcommerz','cash','bank')),
  trx_id text,
  payer_phone text,
  status text not null default 'pending' check (status in ('pending','paid','rejected','failed','cancelled')),
  gateway_ref text,
  gateway_payload jsonb,
  note text,
  verified_by int references users(id) on delete set null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists orders_status_idx on orders (status, created_at desc);
create unique index if not exists orders_trx_uniq on orders (method, trx_id) where trx_id is not null and status <> 'rejected';

create table if not exists account_deletions (
  id serial primary key,
  code text not null,
  reason text,
  deleted_at timestamptz not null default now()
);
alter table users alter column phone drop not null; 
