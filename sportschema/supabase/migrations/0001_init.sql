-- Sportschema: tabellen, beveiliging (RLS) en indexen.
-- Draai dit één keer in de Supabase SQL Editor.

-- ---------- tabellen ----------

create table if not exists exercises (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  uses_weight  boolean not null default true,
  -- stapgrootte van de plus/min-knoppen, in kg (2,5 = kleinste schijfje)
  weight_step  numeric(4,2) not null default 2.5,
  created_at   timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists workout_days (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  sort_order  int not null default 0,
  unique (user_id, name)
);

-- Koppeltabel: welke oefening staat op welke dag, in welke volgorde.
create table if not exists day_exercises (
  id           uuid primary key default gen_random_uuid(),
  day_id       uuid not null references workout_days(id) on delete cascade,
  exercise_id  uuid not null references exercises(id) on delete cascade,
  sort_order   int not null default 0,
  target_sets  int not null default 3,
  rep_min      int not null default 8,
  rep_max      int not null default 12,
  unique (day_id, exercise_id)
);

-- Eén training.
create table if not exists sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  day_id        uuid not null references workout_days(id) on delete cascade,
  date          date not null default current_date,
  notes         text,
  -- leeg = nog bezig, dus later af te maken
  completed_at  timestamptz,
  created_at    timestamptz not null default now()
);

create table if not exists set_logs (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references sessions(id) on delete cascade,
  -- restrict: een oefening met geschiedenis kan niet zomaar verdwijnen
  exercise_id  uuid not null references exercises(id) on delete restrict,
  set_number   int not null,
  weight       numeric(5,1),
  reps         int,
  unique (session_id, exercise_id, set_number)
);

-- ---------- indexen ----------

create index if not exists idx_exercises_user      on exercises (user_id);
create index if not exists idx_days_user           on workout_days (user_id, sort_order);
create index if not exists idx_day_exercises_day   on day_exercises (day_id, sort_order);
create index if not exists idx_day_exercises_ex    on day_exercises (exercise_id);
create index if not exists idx_sessions_user_day   on sessions (user_id, day_id, date desc);
create index if not exists idx_set_logs_session    on set_logs (session_id);
create index if not exists idx_set_logs_exercise   on set_logs (exercise_id);

-- ---------- beveiliging ----------
-- Row Level Security: elke rij is alleen zichtbaar voor de eigenaar.
-- day_exercises en set_logs hebben zelf geen user_id; die erven de eigenaar
-- van hun bovenliggende rij (de dag, de sessie).

alter table exercises     enable row level security;
alter table workout_days  enable row level security;
alter table day_exercises enable row level security;
alter table sessions      enable row level security;
alter table set_logs      enable row level security;

drop policy if exists own_exercises on exercises;
create policy own_exercises on exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists own_days on workout_days;
create policy own_days on workout_days
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists own_sessions on sessions;
create policy own_sessions on sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists own_day_exercises on day_exercises;
create policy own_day_exercises on day_exercises
  for all using (
    exists (select 1 from workout_days d
            where d.id = day_exercises.day_id and d.user_id = auth.uid())
  ) with check (
    exists (select 1 from workout_days d
            where d.id = day_exercises.day_id and d.user_id = auth.uid())
    and exists (select 1 from exercises e
            where e.id = day_exercises.exercise_id and e.user_id = auth.uid())
  );

drop policy if exists own_set_logs on set_logs;
create policy own_set_logs on set_logs
  for all using (
    exists (select 1 from sessions s
            where s.id = set_logs.session_id and s.user_id = auth.uid())
  ) with check (
    exists (select 1 from sessions s
            where s.id = set_logs.session_id and s.user_id = auth.uid())
    and exists (select 1 from exercises e
            where e.id = set_logs.exercise_id and e.user_id = auth.uid())
  );
