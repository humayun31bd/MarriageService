create extension if not exists citext;

create table if not exists media_centers (
  id serial primary key,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id serial primary key,
  media_center_id int not null references media_centers(id),
  role text not null check (role in ('super_admin','admin','staff','member')),
  name text not null,
  email citext not null unique,
  phone text,
  password_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id serial primary key,
  media_center_id int not null references media_centers(id),
  user_id int unique references users(id) on delete set null,
  code text not null unique,
  gender text not null check (gender in ('male','female')),
  full_name text not null,
  dob date not null,
  height_cm int,
  marital_status text not null,
  religion text not null,
  district text,
  country text not null default 'Bangladesh',
  education text,
  profession text,
  income_range text,
  family_type text,
  father_occupation text,
  siblings text,
  about text,
  partner_expectation text,
  posted_by text not null default 'self',
  contact_phone text,
  contact_email text,
  photo_key text,
  status text not null default 'pending' check (status in ('draft','pending','verified','paused','matched','closed')),
  featured boolean not null default false,
  is_demo boolean not null default false,
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_search_idx on profiles (status, gender, religion, marital_status, district);
create index if not exists profiles_dob_idx on profiles (dob);
create index if not exists profiles_created_idx on profiles (created_at desc);

create table if not exists packages (
  id serial primary key,
  media_center_id int not null references media_centers(id),
  name text not null,
  description text not null default '',
  price_bdt numeric(10,2) not null,
  duration_days int not null,
  region text not null default 'bd' check (region in ('bd','abroad')),
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists inquiries (
  id serial primary key,
  media_center_id int not null references media_centers(id),
  profile_id int references profiles(id) on delete set null,
  name text not null,
  phone text not null,
  email text,
  message text not null default '',
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id bigserial primary key,
  actor_id int references users(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb,
  at timestamptz not null default now()
);
