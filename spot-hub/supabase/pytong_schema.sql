begin;

create table public.pytong_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  seed bigint not null,
  grid_size int not null,
  status text not null default 'active' check (status in ('active','completed','abandoned','rejected')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  finished_at timestamptz,
  replay_hash text
);

create table public.pytong_games (
  id uuid primary key default gen_random_uuid(),
  session_id uuid unique not null references public.pytong_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  score int not null check (score >= 0),
  apples_eaten int not null check (apples_eaten >= 0),
  final_length int not null check (final_length >= 3),
  ticks_count int not null check (ticks_count >= 0),
  duration_ms int not null check (duration_ms >= 0),
  end_reason text not null check (end_reason in ('wall','self','win')),
  created_at timestamptz not null default now()
);

create unique index pytong_active on public.pytong_sessions(user_id) where status = 'active';
create index pytong_starts on public.pytong_sessions(user_id, started_at desc);
create index pytong_best on public.pytong_games(user_id, score desc, created_at);
create index pytong_scores on public.pytong_games(score desc);
alter table public.pytong_sessions enable row level security;
alter table public.pytong_games enable row level security;
revoke all on public.pytong_sessions, public.pytong_games from public, anon, authenticated;
grant select on public.pytong_sessions to service_role;

create function public.pytong_leaderboard(p_scope text default '')
returns jsonb language sql stable security definer set search_path = public as $$
  with scores as (
    select user_id, score, created_at, sum(score) over(partition by user_id) total,
      row_number() over(partition by user_id order by score desc, created_at, id) n
    from public.pytong_games where score > 0
  ), ranked as (
    select user_id, score, total,
      row_number() over(order by score desc, created_at, user_id) best_pos,
      row_number() over(order by total desc, score desc, user_id) points_pos
    from scores where n = 1
  ), players as (
    select r.*, r.user_id = auth.uid() mine, jsonb_build_object(
      'name', p.username, 'avatar', p.avatar_url, 'mine', r.user_id = auth.uid()
    ) player
    from ranked r join public.profiles p on p.id = r.user_id
    where auth.uid() is not null and (r.user_id = auth.uid() or best_pos <= 3 or points_pos <= 3 or p_scope in ('best','points'))
  )
  select jsonb_build_object(
    'personalBest', coalesce(max(score) filter(where mine), 0),
    'totalPoints', coalesce(max(total) filter(where mine), 0),
    'bestPosition', max(best_pos) filter(where mine),
    'pointsPosition', max(points_pos) filter(where mine),
    'topBest', coalesce(jsonb_agg(player || jsonb_build_object('position',best_pos,'points',score) order by best_pos)
      filter(where best_pos <= 3 or p_scope = 'best'), '[]'::jsonb),
    'topPoints', coalesce(jsonb_agg(player || jsonb_build_object('position',points_pos,'points',total) order by points_pos)
      filter(where points_pos <= 3 or p_scope = 'points'), '[]'::jsonb)
  ) from players;
$$;

create function public.pytong_start(p_user uuid, p_seed bigint, p_size int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  sid uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if (select count(*) from public.pytong_sessions where user_id = p_user and started_at > now() - interval '10 seconds') >= 8 then
    return jsonb_build_object('limited', true);
  end if;
  update public.pytong_sessions set status = 'abandoned', finished_at = now()
    where user_id = p_user and status = 'active';
  insert into public.pytong_sessions(user_id, seed, grid_size, expires_at)
    values(p_user, p_seed, p_size, now() + interval '2 hours') returning id into sid;
  return jsonb_build_object('sessionId', sid, 'seed', p_seed, 'gridSize', p_size);
end;
$$;

create function public.pytong_finish(p_user uuid, p_session uuid, p_result jsonb, p_min_ms int, p_hash text)
returns text language plpgsql security definer set search_path = public as $$
declare
  s public.pytong_sessions%rowtype;
  outcome text;
begin
  select * into s from public.pytong_sessions where id = p_session and user_id = p_user for update;
  if not found then return 'invalid'; end if;
  if s.status = 'completed' and s.replay_hash = p_hash then return 'completed'; end if;
  if s.status <> 'active' then return 'invalid'; end if;
  if s.expires_at <= now() then
    outcome := 'abandoned';
  elsif p_result is null or now() - s.started_at < p_min_ms * interval '1 millisecond' then
    outcome := 'rejected';
  else
    outcome := 'completed';
    if (p_result->>'score')::int > 0 then
      insert into public.pytong_games(session_id,user_id,score,apples_eaten,final_length,ticks_count,duration_ms,end_reason)
      values(s.id,p_user,(p_result->>'score')::int,(p_result->>'apples')::int,(p_result->>'length')::int,
        (p_result->>'ticks')::int,(p_result->>'duration')::int,p_result->>'reason');
    end if;
  end if;
  update public.pytong_sessions set status = outcome, finished_at = now(), replay_hash = p_hash where id = s.id;
  return outcome;
end;
$$;

revoke all on function public.pytong_leaderboard(text), public.pytong_start(uuid,bigint,int), public.pytong_finish(uuid,uuid,jsonb,int,text) from public, anon, authenticated;
grant execute on function public.pytong_leaderboard(text) to authenticated;
grant execute on function public.pytong_start(uuid,bigint,int), public.pytong_finish(uuid,uuid,jsonb,int,text) to service_role;
commit;