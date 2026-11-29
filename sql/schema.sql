-- FITNESS OS - PostgreSQL schema (Supabase-compatible)
-- Run once in a new Supabase project's SQL editor, or apply with psql.
-- Every table is scoped to the signed-in user by row level security.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- profile
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  sex text,
  birth_date date,
  height_cm numeric(5,1),
  units text default 'metric' check (units in ('metric','imperial')),
  language text default 'ar' check (language in ('ar','en')),
  theme text default 'dark' check (theme in ('dark','light')),
  water_goal_ml int default 2500,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  widgets text[] default '{sessions,volume,steps,kcal,sleep,weight}',
  notifications jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------- training
create table if not exists muscle_groups (
  id text primary key,                -- chest, back, ... or custom:<uuid>
  user_id uuid references auth.users(id) on delete cascade,
  name_en text not null,
  name_ar text not null,
  is_custom boolean default false
);

create table if not exists exercises (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,   -- null = shared library
  name text not null,
  primary_muscle text not null,
  secondary_muscles text[] default '{}',
  equipment text,
  category text,
  instructions text,
  media_url text,
  is_custom boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists exercises_user_idx on exercises(user_id);
create index if not exists exercises_primary_idx on exercises(primary_muscle);

create table if not exists workouts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  name text,
  type text default 'strength',
  start_time time,
  end_time time,
  duration_min int default 0,
  muscle_groups text[] default '{}',
  rpe numeric(3,1),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists workouts_user_date_idx on workouts(user_id, date desc);

create table if not exists workout_sets (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id text not null references workouts(id) on delete cascade,
  exercise_id text not null references exercises(id),
  "order" int default 0,
  weight numeric(6,2),
  reps int,
  rpe numeric(3,1),
  rest_sec int,
  done boolean default true,
  date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists sets_workout_idx on workout_sets(workout_id);
create index if not exists sets_exercise_idx on workout_sets(user_id, exercise_id);

create table if not exists templates (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists programs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text,
  days jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------- nutrition
create table if not exists foods (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,   -- null = shared
  name text not null,
  barcode text,
  per_100g jsonb default '{}'::jsonb,                          -- {kcal, protein, carbs, fat, fiber}
  is_custom boolean default false,
  updated_at timestamptz default now()
);

create table if not exists nutrition_entries (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  meal text check (meal in ('breakfast','lunch','dinner','snack')),
  name text not null,
  food_id text references foods(id),
  grams numeric(7,1),
  calories numeric(7,1),
  protein numeric(6,1),
  carbs numeric(6,1),
  fat numeric(6,1),
  fiber numeric(6,1),
  source text default 'manual',                                -- manual | ai_image | barcode
  confidence numeric(3,2),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists nutrition_user_date_idx on nutrition_entries(user_id, date desc);

-- ---------------------------------------------------------------- daily data
create table if not exists daily_activity (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  steps int default 0,
  distance_km numeric(7,2) default 0,
  active_minutes int default 0,
  active_energy_kcal numeric(7,1) default 0,
  water_ml int default 0,
  source text default 'manual',                                -- manual | health_connect | healthkit
  external_id text,
  updated_at timestamptz default now(),
  unique (user_id, date, source)
);

create table if not exists sleep_records (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  bedtime time,
  wake_time time,
  duration_min int default 0,
  quality int check (quality between 1 and 5),
  resting_hr int,
  hrv numeric(5,1),
  source text default 'manual',
  external_id text,
  updated_at timestamptz default now()
);
create index if not exists sleep_user_date_idx on sleep_records(user_id, date desc);

create table if not exists body_measurements (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  weight_kg numeric(5,1),
  waist_cm numeric(5,1),
  chest_cm numeric(5,1),
  arm_cm numeric(5,1),
  thigh_cm numeric(5,1),
  hip_cm numeric(5,1),
  extra jsonb default '{}'::jsonb,
  photo_path text,
  updated_at timestamptz default now()
);
create index if not exists body_user_date_idx on body_measurements(user_id, date desc);

create table if not exists health_records (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  test_name text not null,
  result text not null,             -- kept as text: labs report '<5', '4.2', '120/80'
  unit text,
  ref_range text,
  lab_name text,
  source text default 'manual',      -- manual | device
  notes text,
  attachment_path text,
  flag boolean default false,
  updated_at timestamptz default now()
);
create index if not exists health_user_date_idx on health_records(user_id, date desc);

-- ---------------------------------------------------------------- goals / ai / devices
create table if not exists goals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  metric text not null,              -- workouts_week | steps_day | sleep_hours | log_days | water
  target numeric(10,2),
  active boolean default true,
  updated_at timestamptz default now()
);

create table if not exists ai_threads (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  updated_at timestamptz default now()
);

create table if not exists ai_messages (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  thread_id text references ai_threads(id) on delete cascade,
  role text check (role in ('user','assistant','system')),
  content text,
  meta text,                         -- period + method used for the answer
  created_at timestamptz default now()
);
create index if not exists ai_msg_thread_idx on ai_messages(thread_id, created_at);

create table if not exists device_connections (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text,                         -- health_connect | healthkit | manual
  label text,
  metrics text[] default '{}',
  connected_at timestamptz default now(),
  revoked_at timestamptz
);

-- ---------------------------------------------------------------- RLS
do $$
declare t text;
begin
  foreach t in array array['profiles','settings','workouts','workout_sets','templates','programs',
                           'nutrition_entries','daily_activity','sleep_records','body_measurements',
                           'health_records','goals','ai_threads','ai_messages','device_connections']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- profiles/settings use id/user_id as the owner column
drop policy if exists profiles_owner on profiles;
create policy profiles_owner on profiles for all
  using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists settings_owner on settings;
create policy settings_owner on settings for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['workouts','workout_sets','templates','programs','nutrition_entries',
                           'daily_activity','sleep_records','body_measurements','health_records',
                           'goals','ai_threads','ai_messages','device_connections']
  loop
    execute format('drop policy if exists %I_owner on %I', t, t);
    execute format('create policy %I_owner on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t, t);
  end loop;
end $$;

-- shared library rows (user_id null) readable by everyone signed in
alter table exercises enable row level security;
drop policy if exists exercises_read on exercises;
create policy exercises_read on exercises for select using (user_id is null or user_id = auth.uid());
drop policy if exists exercises_write on exercises;
create policy exercises_write on exercises for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table foods enable row level security;
drop policy if exists foods_read on foods;
create policy foods_read on foods for select using (user_id is null or user_id = auth.uid());
drop policy if exists foods_write on foods;
create policy foods_write on foods for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table muscle_groups enable row level security;
drop policy if exists muscle_read on muscle_groups;
create policy muscle_read on muscle_groups for select using (user_id is null or user_id = auth.uid());

-- ---------------------------------------------------------------- storage (progress photos, lab reports)
insert into storage.buckets (id, name, public)
values ('health-files', 'health-files', false)
on conflict (id) do nothing;

drop policy if exists health_files_owner on storage.objects;
create policy health_files_owner on storage.objects for all
  using (bucket_id = 'health-files' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'health-files' and (storage.foldername(name))[1] = auth.uid()::text);
