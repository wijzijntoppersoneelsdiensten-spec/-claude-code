-- Startdata: jouw Push/Pull/Legs-schema en de eerder gelogde trainingen.
-- Draai dit in de Supabase SQL Editor NADAT je één keer bent ingelogd in de app
-- (pas dan bestaat je account en weten we aan wie de gegevens horen).
--
-- De trainingen staan op losse datums verspreid over de afgelopen weken.
-- Kloppen die niet? Pas ze achteraf aan, of wijzig de getallen hieronder
-- (current_date - 18 = achttien dagen geleden).

do $$
declare
  u        uuid;
  d_push   uuid;
  d_pull   uuid;
  d_legs   uuid;
  s_push1  uuid;
  s_push2  uuid;
  s_pull1  uuid;
  s_pull2  uuid;
  s_legs1  uuid;
begin
  select id into u from auth.users order by created_at limit 1;
  if u is null then
    raise exception 'Geen gebruiker gevonden. Log eerst één keer in via de app.';
  end if;
  if exists (select 1 from workout_days where user_id = u) then
    raise exception 'Er staan al trainingsdagen in. Startdata is al geladen.';
  end if;

  -- ---------- trainingsdagen ----------
  insert into workout_days (user_id, name, sort_order) values
    (u, 'Push', 1), (u, 'Pull', 2), (u, 'Legs', 3);
  select id into d_push from workout_days where user_id = u and name = 'Push';
  select id into d_pull from workout_days where user_id = u and name = 'Pull';
  select id into d_legs from workout_days where user_id = u and name = 'Legs';

  -- ---------- oefeningen ----------
  -- weight_step: stapgrootte van de plus/min-knoppen. 2,5 kg standaard,
  -- 2 kg bij dumbbells omdat die meestal in stappen van 2 gaan.
  insert into exercises (user_id, name, uses_weight, weight_step)
  select u, v.name, v.uses_weight, v.step
  from (values
    ('Seated chest press',          true,  2.5),
    ('Incline dumbbell press',      true,  2.0),
    ('Seated shoulder press',       true,  2.0),
    ('Lateral raises',              true,  2.0),
    ('Leg extension',               true,  2.5),
    ('Triceps pushdown',            true,  2.5),
    ('Overhead triceps extension',  true,  2.5),
    ('Pull-ups',                    false, 2.5),
    ('Biceps pull-ups',             false, 2.5),
    ('Barbell row',                 true,  2.5),
    ('Seated cable row',            true,  2.5),
    ('Face pulls',                  true,  2.5),
    ('Lying leg curl',              true,  2.5),
    ('Cable bicep curl',            true,  2.5),
    ('Hammer curl',                 true,  2.0),
    ('Leg press',                   true,  2.5),
    ('Romanian deadlift',           true,  2.5),
    ('Calf raise',                  true,  2.5),
    ('Bicep curl',                  true,  2.0),
    ('Tricep extension',            true,  2.5)
  ) as v(name, uses_weight, step);

  -- ---------- schema per dag ----------
  insert into day_exercises (day_id, exercise_id, sort_order, target_sets, rep_min, rep_max)
  select d_push, e.id, v.ord, v.sets, v.rmin, v.rmax
  from (values
    ('Seated chest press',         1, 3,  6, 10),
    ('Incline dumbbell press',     2, 3,  8, 12),
    ('Seated shoulder press',      3, 3,  8, 12),
    ('Lateral raises',             4, 3, 10, 15),
    ('Leg extension',              5, 3, 10, 15),
    ('Triceps pushdown',           6, 3, 10, 15),
    ('Overhead triceps extension', 7, 3, 10, 15)
  ) as v(name, ord, sets, rmin, rmax)
  join exercises e on e.user_id = u and e.name = v.name;

  insert into day_exercises (day_id, exercise_id, sort_order, target_sets, rep_min, rep_max)
  select d_pull, e.id, v.ord, v.sets, v.rmin, v.rmax
  from (values
    ('Pull-ups',          1, 3,  5, 10),
    ('Biceps pull-ups',   2, 2,  3, 10),
    ('Barbell row',       3, 3,  6, 10),
    ('Seated cable row',  4, 3,  8, 12),
    ('Face pulls',        5, 3, 10, 15),
    ('Lying leg curl',    6, 3, 10, 15),
    ('Cable bicep curl',  7, 3, 10, 15),
    ('Hammer curl',       8, 3, 10, 15)
  ) as v(name, ord, sets, rmin, rmax)
  join exercises e on e.user_id = u and e.name = v.name;

  insert into day_exercises (day_id, exercise_id, sort_order, target_sets, rep_min, rep_max)
  select d_legs, e.id, v.ord, v.sets, v.rmin, v.rmax
  from (values
    ('Leg press',        1, 4,  6, 10),
    ('Romanian deadlift',2, 3,  6, 10),
    ('Leg extension',    3, 3, 10, 15),
    ('Lying leg curl',   4, 3, 10, 15),
    ('Calf raise',       5, 4, 10, 15),
    ('Bicep curl',       6, 3, 10, 15),
    ('Tricep extension', 7, 3, 10, 15)
  ) as v(name, ord, sets, rmin, rmax)
  join exercises e on e.user_id = u and e.name = v.name;

  -- ---------- gelogde trainingen ----------
  insert into sessions (user_id, day_id, date, completed_at) values
    (u, d_push, current_date - 18, now()) returning id into s_push1;
  insert into sessions (user_id, day_id, date, completed_at) values
    (u, d_pull, current_date - 16, now()) returning id into s_pull1;
  insert into sessions (user_id, day_id, date, completed_at) values
    (u, d_legs, current_date - 14, now()) returning id into s_legs1;
  insert into sessions (user_id, day_id, date, completed_at) values
    (u, d_push, current_date - 11, now()) returning id into s_push2;
  insert into sessions (user_id, day_id, date, completed_at) values
    (u, d_pull, current_date -  9, now()) returning id into s_pull2;

  -- Push, eerste keer
  insert into set_logs (session_id, exercise_id, set_number, weight, reps)
  select s_push1, e.id, v.setno, v.kg, v.reps
  from (values
    ('Seated chest press',        1, 60.0::numeric,  8), ('Seated chest press',        2, 60.0,  8), ('Seated chest press',        3, 60.0,  8),
    ('Incline dumbbell press',    1, 24.0,  8), ('Incline dumbbell press',    2, 24.0,  8), ('Incline dumbbell press',    3, 24.0,  8),
    ('Seated shoulder press',     1, 16.0,  8), ('Seated shoulder press',     2, 16.0,  8), ('Seated shoulder press',     3, 16.0,  8),
    ('Lateral raises',            1,  7.0, 10), ('Lateral raises',            2,  7.0, 10), ('Lateral raises',            3,  7.0, 10),
    ('Leg extension',             1, 35.0, 10), ('Leg extension',             2, 35.0, 10), ('Leg extension',             3, 35.0, 10),
    ('Triceps pushdown',          1, 15.0, 11), ('Triceps pushdown',          2, 15.0, 11), ('Triceps pushdown',          3, 15.0, 11),
    ('Overhead triceps extension',1, 15.0, 11), ('Overhead triceps extension',2, 15.0, 11), ('Overhead triceps extension',3, 15.0, 11)
  ) as v(name, setno, kg, reps)
  join exercises e on e.user_id = u and e.name = v.name;

  -- Push, tweede keer: zelfde gewichten, elke rep één hoger
  insert into set_logs (session_id, exercise_id, set_number, weight, reps)
  select s_push2, e.id, v.setno, v.kg, v.reps
  from (values
    ('Seated chest press',        1, 60.0::numeric,  9), ('Seated chest press',        2, 60.0,  9), ('Seated chest press',        3, 60.0,  9),
    ('Incline dumbbell press',    1, 24.0,  9), ('Incline dumbbell press',    2, 24.0,  9), ('Incline dumbbell press',    3, 24.0,  9),
    ('Seated shoulder press',     1, 16.0,  9), ('Seated shoulder press',     2, 16.0,  9), ('Seated shoulder press',     3, 16.0,  9),
    ('Lateral raises',            1,  7.0, 11), ('Lateral raises',            2,  7.0, 11), ('Lateral raises',            3,  7.0, 11),
    ('Leg extension',             1, 35.0, 11), ('Leg extension',             2, 35.0, 11), ('Leg extension',             3, 35.0, 11),
    ('Triceps pushdown',          1, 15.0, 12), ('Triceps pushdown',          2, 15.0, 12), ('Triceps pushdown',          3, 15.0, 12),
    ('Overhead triceps extension',1, 15.0, 12), ('Overhead triceps extension',2, 15.0, 12), ('Overhead triceps extension',3, 15.0, 12)
  ) as v(name, setno, kg, reps)
  join exercises e on e.user_id = u and e.name = v.name;

  -- Pull, eerste keer
  insert into set_logs (session_id, exercise_id, set_number, weight, reps)
  select s_pull1, e.id, v.setno, v.kg, v.reps
  from (values
    ('Pull-ups',          1, null::numeric,  3), ('Pull-ups',          2, null,  2), ('Pull-ups', 3, null, 2),
    ('Biceps pull-ups',   1, null,  4), ('Biceps pull-ups',   2, null,  3),
    ('Barbell row',       1, 45.0,  8), ('Barbell row',       2, 45.0,  8), ('Barbell row',      3, 45.0,  8),
    ('Seated cable row',  1, 30.0, 10), ('Seated cable row',  2, 30.0, 10), ('Seated cable row', 3, 30.0, 10),
    ('Face pulls',        1, 20.0, 10), ('Face pulls',        2, 20.0, 10), ('Face pulls',       3, 20.0, 10),
    ('Lying leg curl',    1, 25.0, 12), ('Lying leg curl',    2, 25.0, 12), ('Lying leg curl',   3, 25.0, 12),
    ('Cable bicep curl',  1, 15.0, 11), ('Cable bicep curl',  2, 15.0, 11), ('Cable bicep curl', 3, 15.0, 11),
    ('Hammer curl',       1, 14.0, 10), ('Hammer curl',       2, 14.0, 10), ('Hammer curl',      3, 14.0, 10)
  ) as v(name, setno, kg, reps)
  join exercises e on e.user_id = u and e.name = v.name;

  -- Pull, tweede keer
  insert into set_logs (session_id, exercise_id, set_number, weight, reps)
  select s_pull2, e.id, v.setno, v.kg, v.reps
  from (values
    ('Pull-ups',          1, null::numeric,  3), ('Pull-ups',          2, null,  3), ('Pull-ups', 3, null, 2),
    ('Biceps pull-ups',   1, null,  4), ('Biceps pull-ups',   2, null,  4),
    ('Barbell row',       1, 45.0,  9), ('Barbell row',       2, 45.0,  9), ('Barbell row',      3, 45.0,  9),
    ('Seated cable row',  1, 30.0, 11), ('Seated cable row',  2, 30.0, 11), ('Seated cable row', 3, 30.0, 11),
    ('Face pulls',        1, 20.0, 11), ('Face pulls',        2, 20.0, 11), ('Face pulls',       3, 20.0, 11),
    ('Lying leg curl',    1, 25.0, 13), ('Lying leg curl',    2, 25.0, 13), ('Lying leg curl',   3, 25.0, 13),
    ('Cable bicep curl',  1, 15.0, 12), ('Cable bicep curl',  2, 15.0, 12), ('Cable bicep curl', 3, 15.0, 12),
    ('Hammer curl',       1, 14.0, 11), ('Hammer curl',       2, 14.0, 11), ('Hammer curl',      3, 14.0, 11)
  ) as v(name, setno, kg, reps)
  join exercises e on e.user_id = u and e.name = v.name;

  -- Legs, eerste keer (de rest was niet gelogd)
  insert into set_logs (session_id, exercise_id, set_number, weight, reps)
  select s_legs1, e.id, v.setno, v.kg, v.reps
  from (values
    ('Leg press',         1, 160.0::numeric, 6), ('Leg press', 2, 160.0, 6), ('Leg press', 3, 160.0, 6), ('Leg press', 4, 160.0, 6),
    ('Romanian deadlift', 1,  80.0,  6), ('Romanian deadlift', 2, 80.0,  6), ('Romanian deadlift', 3, 80.0, 6),
    ('Leg extension',     1,  35.0, 10), ('Leg extension',     2, 35.0, 10), ('Leg extension',     3, 35.0, 10),
    ('Lying leg curl',    1,  25.0, 12), ('Lying leg curl',    2, 25.0, 12), ('Lying leg curl',    3, 25.0, 12)
  ) as v(name, setno, kg, reps)
  join exercises e on e.user_id = u and e.name = v.name;

  raise notice 'Startdata geladen.';
end $$;
