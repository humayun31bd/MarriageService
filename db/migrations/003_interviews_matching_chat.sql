-- Phase 3-5: interviews, multi-photos, preferences, matching, suggestions, interests, chat, safety.

alter table profiles add column if not exists plan text not null default 'free' check (plan in ('free','silver','gold'));
alter table profiles add column if not exists photo_visibility text not null default 'members' check (photo_visibility in ('members','mutual','staff'));
alter table profiles add column if not exists reject_reason text;
alter table profiles add column if not exists last_active_at timestamptz not null default now();

-- Interviews
create table if not exists interview_slots (
  id serial primary key,
  media_center_id int not null references media_centers(id),
  staff_id int references users(id) on delete set null,
  starts_at timestamptz not null,
  mode text not null check (mode in ('phone','video','office')),
  capacity int not null default 1,
  created_at timestamptz not null default now()
);
create index if not exists interview_slots_time_idx on interview_slots (starts_at);

create table if not exists interviews (
  id serial primary key,
  media_center_id int not null references media_centers(id),
  profile_id int not null references profiles(id) on delete cascade,
  slot_id int references interview_slots(id) on delete set null,
  interviewer_id int references users(id) on delete set null,
  scheduled_at timestamptz not null,
  mode text not null check (mode in ('phone','video','office')),
  status text not null default 'booked' check (status in ('booked','completed','cancelled','no_show')),
  outcome text check (outcome in ('approved','rejected','followup')),
  reject_reason text,
  notes text,
  id_checked boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists interviews_profile_idx on interviews (profile_id, created_at desc);

create table if not exists interview_scores (
  interview_id int not null references interviews(id) on delete cascade,
  area text not null check (area in ('identity','family','expectations','communication','risk')),
  score int not null check (score between 1 and 5),
  primary key (interview_id, area)
);

-- Photos (3 to 6 per member, staff approved)
create table if not exists profile_photos (
  id serial primary key,
  profile_id int not null references profiles(id) on delete cascade,
  storage_key text not null,
  watermarked_key text,
  is_main boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists profile_photos_profile_idx on profile_photos (profile_id);
insert into profile_photos (profile_id, storage_key, is_main, status)
  select p.id, p.photo_key, true, 'approved' from profiles p
  where p.photo_key is not null and not exists (select 1 from profile_photos x where x.profile_id = p.id);

-- Partner preferences
create table if not exists preferences (
  profile_id int primary key references profiles(id) on delete cascade,
  age_min int, age_max int,
  marital text[] not null default '{}',
  religions text[] not null default '{}',
  religion_hard boolean not null default true,
  height_min int, height_max int, height_w int not null default 5,
  education_min text, education_w int not null default 5,
  professions text[] not null default '{}', profession_w int not null default 3,
  districts text[] not null default '{}', location_w int not null default 4,
  family_type text, family_w int not null default 2,
  confirmed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Matching
create table if not exists match_scores (
  profile_a int not null references profiles(id) on delete cascade,
  profile_b int not null references profiles(id) on delete cascade,
  pref_score real not null,
  photo_score real,
  p_ab real not null,
  mutual_score real not null,
  reason text not null default '',
  computed_at timestamptz not null default now(),
  primary key (profile_a, profile_b)
);
create index if not exists match_scores_rank_idx on match_scores (profile_a, mutual_score desc);

create table if not exists suggestion_rules (
  media_center_id int not null references media_centers(id),
  plan text not null check (plan in ('free','silver','gold')),
  quota int not null,
  release_hour int not null default 9,
  order_mode text not null default 'best' check (order_mode in ('best','newest','random')),
  explore_pct int not null default 20,
  verified_boost int not null default 10,
  cooldown_days int not null default 30,
  exposure_cap int not null default 15,
  pause_after int not null default 10,
  w_pref int not null default 60,
  w_behavior int not null default 15,
  w_interview int not null default 25,
  updated_by int references users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (media_center_id, plan)
);
create table if not exists suggestion_rules_history (
  id serial primary key,
  media_center_id int not null,
  plan text not null,
  snapshot jsonb not null,
  changed_by int references users(id) on delete set null,
  changed_at timestamptz not null default now()
);
insert into suggestion_rules (media_center_id, plan, quota)
  select m.id, x.plan, x.quota from media_centers m, (values ('free',3),('silver',5),('gold',10)) x(plan, quota)
  on conflict do nothing;

create table if not exists suggestion_overrides (
  profile_id int not null references profiles(id) on delete cascade,
  candidate_id int not null references profiles(id) on delete cascade,
  action text not null check (action in ('pin','hide')),
  created_by int references users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (profile_id, candidate_id)
);

create table if not exists suggestions (
  id serial primary key,
  profile_id int not null references profiles(id) on delete cascade,
  candidate_id int not null references profiles(id) on delete cascade,
  batch_date date not null,
  position int not null,
  score real not null,
  reason text not null default '',
  explore boolean not null default false,
  state text not null default 'new' check (state in ('new','interested','shortlisted','skipped')),
  created_at timestamptz not null default now(),
  unique (profile_id, candidate_id, batch_date)
);
create index if not exists suggestions_profile_idx on suggestions (profile_id, batch_date desc);
create index if not exists suggestions_candidate_idx on suggestions (candidate_id, created_at);

-- Interest, shortlist, skip
create table if not exists interests (
  id serial primary key,
  from_profile int not null references profiles(id) on delete cascade,
  to_profile int not null references profiles(id) on delete cascade,
  action text not null check (action in ('interested','shortlist','skip')),
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (from_profile, to_profile, action)
);
create index if not exists interests_to_idx on interests (to_profile, action, status);

-- Chat
create table if not exists conversations (
  id serial primary key,
  profile_a int not null references profiles(id) on delete cascade,
  profile_b int not null references profiles(id) on delete cascade,
  state text not null default 'open' check (state in ('open','frozen','closed')),
  contact_released boolean not null default false,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  unique (profile_a, profile_b),
  check (profile_a < profile_b)
);
create table if not exists messages (
  id bigserial primary key,
  conversation_id int not null references conversations(id) on delete cascade,
  sender_profile int not null references profiles(id) on delete cascade,
  body text not null,
  is_template boolean not null default false,
  masked boolean not null default false,
  read_at timestamptz,
  sent_at timestamptz not null default now()
);
create index if not exists messages_conv_idx on messages (conversation_id, id);

create table if not exists blocks (
  blocker_profile int not null references profiles(id) on delete cascade,
  blocked_profile int not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_profile, blocked_profile)
);
create table if not exists reports (
  id serial primary key,
  reporter_profile int not null references profiles(id) on delete cascade,
  reported_profile int not null references profiles(id) on delete cascade,
  conversation_id int references conversations(id) on delete set null,
  reason text not null,
  status text not null default 'open' check (status in ('open','resolved','actioned')),
  resolution text,
  created_at timestamptz not null default now()
);
