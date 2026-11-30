-- Phone OTP, SMS outbox, rate limits, contact releases.
create table if not exists otp_codes (
  id bigserial primary key,
  phone text not null,
  purpose text not null check (purpose in ('login','reset')),
  code_hash text not null,
  attempts int not null default 0,
  used boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists otp_phone_idx on otp_codes (phone, created_at desc);

create table if not exists sms_outbox (
  id bigserial primary key,
  phone text not null,
  body text not null,
  status text not null,
  provider_response text,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count int not null
);

create table if not exists contact_releases (
  id serial primary key,
  media_center_id int not null references media_centers(id),
  profile_id int not null references profiles(id) on delete cascade,
  inquiry_id int references inquiries(id) on delete set null,
  to_name text not null,
  to_phone text not null,
  note text,
  fee_bdt numeric(10,2) not null default 0,
  released_by int references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists contact_releases_profile_idx on contact_releases (profile_id);

create index if not exists users_phone_idx on users (phone);
alter table users alter column email drop not null;
