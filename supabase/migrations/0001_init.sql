-- Community Adventure Passport: schema, RLS, triggers, RPC functions.

create type place_category as enum ('park', 'museum', 'library', 'historic_site', 'trail', 'attraction');

create table profiles (
  id                  uuid primary key references auth.users on delete cascade,
  display_name        text not null check (char_length(display_name) between 2 and 30),
  show_on_leaderboard boolean not null default false,
  role                text not null default 'explorer' check (role in ('explorer', 'admin')),
  created_at          timestamptz not null default now()
);

create table destinations (
  id                  text primary key,
  name                text not null unique,
  category            place_category not null,
  description         text not null,
  address             text,
  lat                 double precision check (lat between -90 and 90),
  lng                 double precision check (lng between -180 and 180),
  is_free             boolean not null default true,
  is_indoor           boolean not null default false,
  accessibility_notes text,
  hours               jsonb,
  image_key           text,
  source_name         text not null,
  source_url          text not null,
  updated_at          timestamptz not null default now()
);

create table check_ins (
  id             uuid primary key,
  user_id        uuid not null default auth.uid() references profiles(id) on delete cascade,
  destination_id text not null references destinations(id),
  visit_date     date not null,
  rating         smallint not null check (rating between 1 and 5),
  notes          text check (char_length(notes) <= 500),
  photo_key      text,
  created_at     timestamptz not null default now(),
  unique (user_id, destination_id, visit_date)
);

create table badges (
  id text primary key, name text not null, description text not null, icon text not null, rule jsonb not null
);

create table user_badges (
  user_id   uuid references profiles(id) on delete cascade,
  badge_id  text references badges(id),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create table challenges (
  id text primary key, title text not null, description text not null,
  starts_on date not null, ends_on date not null, rule jsonb not null, check (ends_on >= starts_on)
);

create table challenge_joins (
  user_id uuid references profiles(id) on delete cascade default auth.uid(),
  challenge_id text references challenges(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

create table events (
  id text primary key, destination_id text references destinations(id),
  title text not null, description text, starts_at timestamptz not null, ends_at timestamptz not null,
  source_url text, check (ends_at > starts_at)
);

create table event_rsvps (
  user_id uuid references profiles(id) on delete cascade default auth.uid(),
  event_id text references events(id) on delete cascade,
  primary key (user_id, event_id)
);

create table suggestions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references profiles(id) on delete cascade,
  name       text not null check (char_length(name) between 3 and 80),
  category   place_category not null,
  address    text not null,
  reason     text not null check (char_length(reason) between 10 and 300),
  status     text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table saved_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  config jsonb not null,
  created_at timestamptz not null default now()
);

create table faq (
  id serial primary key, question text not null, answer text not null,
  keywords text[] not null default '{}', route text
);

-- Profile row is created automatically when a user signs up
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 'Explorer'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

-- ===== Row-Level Security =====
alter table profiles enable row level security;
create policy "read own profile" on profiles for select using ((select auth.uid()) = id);
create policy "update own profile" on profiles for update using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and role = 'explorer');

alter table check_ins enable row level security;
create policy "read own check-ins"   on check_ins for select using ((select auth.uid()) = user_id);
create policy "insert own check-ins" on check_ins for insert with check ((select auth.uid()) = user_id);
create policy "update own check-ins" on check_ins for update using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "delete own check-ins" on check_ins for delete using ((select auth.uid()) = user_id);

alter table destinations enable row level security;
create policy "anyone can read destinations" on destinations for select using (true);
create policy "admins manage destinations" on destinations for all
  using (exists (select 1 from profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

alter table badges enable row level security;
create policy "anyone can read badges" on badges for select using (true);
alter table challenges enable row level security;
create policy "anyone can read challenges" on challenges for select using (true);
alter table events enable row level security;
create policy "anyone can read events" on events for select using (true);
alter table faq enable row level security;
create policy "anyone can read faq" on faq for select using (true);

-- No insert policy: only the security-definer trigger can award badges
alter table user_badges enable row level security;
create policy "read own badges" on user_badges for select using ((select auth.uid()) = user_id);

alter table challenge_joins enable row level security;
create policy "own joins" on challenge_joins for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter table event_rsvps enable row level security;
create policy "own rsvps" on event_rsvps for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter table suggestions enable row level security;
create policy "own suggestions read" on suggestions for select using ((select auth.uid()) = user_id);
create policy "own suggestions insert" on suggestions for insert with check ((select auth.uid()) = user_id and status = 'pending');
alter table saved_reports enable row level security;
create policy "own reports" on saved_reports for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ===== Semantic validation triggers =====
create or replace function validate_check_in() returns trigger
language plpgsql as $$
begin
  if new.visit_date > current_date then raise exception 'Visit date cannot be in the future'; end if;
  if new.visit_date < date '2020-01-01' then raise exception 'Visit date is too far in the past'; end if;
  if new.photo_key is not null and new.photo_key not like 'users/' || new.user_id::text || '/%' then
    raise exception 'Photo does not belong to this user';
  end if;
  return new;
end $$;
create trigger trg_validate_check_in before insert or update on check_ins
for each row execute function validate_check_in();

create or replace function validate_suggestion() returns trigger
language plpgsql as $$
begin
  if exists (select 1 from destinations d where lower(d.name) = lower(new.name)) then
    raise exception '"%" is already in the passport', new.name;
  end if;
  return new;
end $$;
create trigger trg_validate_suggestion before insert on suggestions
for each row execute function validate_suggestion();

-- ===== Automatic badge awards =====
create or replace function award_badges() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into user_badges (user_id, badge_id)
  select new.user_id, b.id from badges b
  where
    (b.rule->>'type' = 'total_visits' and
      (select count(*) from check_ins c where c.user_id = new.user_id) >= (b.rule->>'count')::int)
    or
    (b.rule->>'type' = 'category_visits' and
      (select count(distinct c.destination_id) from check_ins c join destinations d on d.id = c.destination_id
        where c.user_id = new.user_id and d.category::text = b.rule->>'category') >= (b.rule->>'count')::int)
  on conflict do nothing;
  return new;
end $$;
create trigger trg_award_badges after insert on check_ins
for each row execute function award_badges();

-- ===== Report and community functions =====
create or replace function report_summary(p_start date, p_end date, p_categories place_category[] default null)
returns table (category place_category, visits bigint, unique_places bigint, avg_rating numeric)
language plpgsql stable security invoker as $$
begin
  if p_end < p_start then raise exception 'End date must be on or after start date'; end if;
  return query
    select d.category, count(*), count(distinct c.destination_id), round(avg(c.rating), 2)
    from check_ins c join destinations d on d.id = c.destination_id
    where c.user_id = auth.uid() and c.visit_date between p_start and p_end
      and (p_categories is null or d.category = any (p_categories))
    group by d.category order by count(*) desc;
end $$;

create or replace function community_popular_places(p_limit int default 10)
returns table (destination_id text, name text, visits bigint, avg_rating numeric)
language sql stable security definer set search_path = public as $$
  select d.id, d.name, count(c.*), round(avg(c.rating), 2)
  from destinations d left join check_ins c on c.destination_id = d.id
  group by d.id order by count(c.*) desc limit least(p_limit, 50);
$$;

create or replace function leaderboard()
returns table (display_name text, stamps bigint)
language sql stable security definer set search_path = public as $$
  select p.display_name, count(distinct c.destination_id)
  from profiles p join check_ins c on c.user_id = p.id
  where p.show_on_leaderboard group by p.id order by 2 desc limit 20;
$$;

-- ===== Account deletion =====
-- Deleting the auth user cascades to profiles and every table that references it.
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;

-- ===== Admin moderation =====
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin');
$$;
create policy "admins manage challenges" on challenges for all using (is_admin()) with check (is_admin());
create policy "admins manage events" on events for all using (is_admin()) with check (is_admin());
create policy "admins manage badges" on badges for all using (is_admin()) with check (is_admin());
create policy "admins manage faq" on faq for all using (is_admin()) with check (is_admin());
create policy "admins read suggestions" on suggestions for select using (is_admin());
create policy "admins review suggestions" on suggestions for update using (is_admin()) with check (is_admin());

-- Public tables are readable by the anon key; make that explicit
grant select on destinations, badges, challenges, events, faq to anon, authenticated;
grant execute on function leaderboard(), community_popular_places(int) to anon, authenticated;
