begin;

create table public.wordle_words (
  id uuid primary key default gen_random_uuid(),
  word text unique not null check (char_length(word) = 5 and word = upper(word) and word collate "C" ~ '^[A-ZĄĆĘŁŃÓŚŹŻ]{5}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.wordle_words(word) values
  ('EKRAN'), ('FOTEL'), ('KLAPS'), ('AKTOR'), ('OSKAR'), ('SCENA'),
  ('OBRAZ'), ('EFEKT'), ('LAMPA'), ('MOTYW'), ('ZAMEK'), ('PILOT'),
  ('KARTA'), ('TYTUŁ'), ('ŚWIAT'), ('SŁOWO'), ('TAŚMA'), ('NOCNY');

create table public.wordle_daily_words (
  game_date date primary key,
  word_id uuid not null references public.wordle_words(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.wordle_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_date date not null,
  guesses text[] not null default '{}',
  evaluations jsonb not null default '[]',
  attempts_count smallint not null default 0 check (attempts_count between 0 and 6),
  status text not null default 'playing' check (status in ('playing','won','lost')),
  score integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, game_date)
);

create index wordle_today on public.wordle_games(game_date, status, score desc, attempts_count, completed_at);
create index wordle_total on public.wordle_games(user_id, score);
alter table public.wordle_words enable row level security;
alter table public.wordle_daily_words enable row level security;
alter table public.wordle_games enable row level security;
revoke all on public.wordle_words, public.wordle_daily_words, public.wordle_games from public, anon, authenticated;

create function public.wordle_ranking(p_daily boolean, p_full boolean default false)
returns jsonb language sql stable security definer set search_path = public as $$
  with ranked as (
    select user_id, score::bigint points,
      row_number() over(order by score desc, attempts_count, completed_at, user_id) pos
    from public.wordle_games
    where p_daily and game_date = (now() at time zone 'Europe/Warsaw')::date and status = 'won'
    union all
    select user_id, sum(score),
      row_number() over(order by sum(score) desc, count(*) filter(where status = 'won') desc, sum(attempts_count), user_id)
    from public.wordle_games
    where not p_daily and status <> 'playing'
    group by user_id having sum(score) > 0
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'name', p.username, 'avatar', p.avatar_url, 'points', r.points,
    'mine', r.user_id = auth.uid(), 'position', r.pos
  ) order by r.pos), '[]'::jsonb)
  from ranked r left join public.profiles p on p.id = r.user_id
  where auth.uid() is not null and (p_full or r.pos <= case when p_daily then 3 else 5 end);
$$;

create function public.wordle_play(p_guess text default null, p_date date default null, p_attempt integer default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  player uuid := auth.uid();
  today date := (now() at time zone 'Europe/Warsaw')::date;
  game public.wordle_games%rowtype;
  answer text;
  pool text[];
  marks text[] := array_fill('absent'::text, array[5]);
  slot integer;
  stats jsonb;
begin
  if player is null then raise exception 'Login required'; end if;
  if p_guess is not null then
    if p_date is distinct from today or p_attempt is null or p_attempt not between 0 and 5
      or p_guess collate "C" !~ '^[a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]{5}$' then
      raise exception 'Invalid move';
    end if;
    p_guess := upper(translate(p_guess, 'ąćęłńóśźż', 'ĄĆĘŁŃÓŚŹŻ'));
  end if;

  if not exists (select 1 from public.wordle_daily_words where game_date = today) then
    insert into public.wordle_daily_words(game_date, word_id)
    select today, w.id from public.wordle_words w
    left join public.wordle_daily_words d on d.word_id = w.id and d.game_date >= today - 30 and d.game_date < today
    where w.is_active group by w.id order by max(d.game_date) asc nulls first, random() limit 1
    on conflict (game_date) do nothing;
  end if;
  select w.word into strict answer from public.wordle_daily_words d
    join public.wordle_words w on w.id = d.word_id where d.game_date = today;

  insert into public.wordle_games(user_id, game_date) values(player, today) on conflict do nothing;
  select * into strict game from public.wordle_games where user_id = player and game_date = today for update;
  if p_guess is not null and game.status = 'playing' and game.attempts_count = p_attempt then
    pool := string_to_array(answer, null);
    for i in 1..5 loop
      if pool[i] = substr(p_guess,i,1) then
        marks[i] := 'correct';
        pool[i] := null;
      end if;
    end loop;
    for i in 1..5 loop
      if marks[i] <> 'correct' then
        slot := array_position(pool, substr(p_guess,i,1));
        if slot is not null then
          marks[i] := 'present';
          pool[slot] := null;
        end if;
      end if;
    end loop;
    update public.wordle_games set
      guesses = array_append(guesses, p_guess), evaluations = evaluations || jsonb_build_array(marks),
      attempts_count = attempts_count + 1,
      status = case when p_guess = answer then 'won' when attempts_count = 5 then 'lost' else 'playing' end,
      score = case when p_guess = answer then (array[100,40,30,20,10,5])[attempts_count+1] else 0 end,
      completed_at = case when p_guess = answer or attempts_count = 5 then clock_timestamp() end,
      updated_at = clock_timestamp()
    where id = game.id returning * into game;
  end if;

  with finished as (
    select * from public.wordle_games where user_id = player and status <> 'playing'
  ), wins as (
    select game_date, attempts_count, game_date - (row_number() over(order by game_date))::int as run
    from finished where status = 'won'
  ), streaks as (
    select count(*) n, max(game_date) last_day from wins group by run
  )
  select jsonb_build_object(
    'played', count(*), 'total', coalesce(sum(score),0),
    'percent', coalesce(round(100.0 * count(*) filter(where status='won') / nullif(count(*),0)),0),
    'best', coalesce((select max(n) from streaks),0),
    'current', coalesce((select n from streaks where last_day = case when game.status='playing' then today-1 else today end),0),
    'distribution', array(select (select count(*) from wins where attempts_count = k) from generate_series(1,6) k order by k)
  ) into stats from finished;

  return jsonb_build_object(
    'date', today, 'reset', (today+1)::timestamp at time zone 'Europe/Warsaw',
    'guesses', game.guesses, 'evaluations', game.evaluations, 'status', game.status,
    'score', game.score, 'stats', stats
  ) || case when game.status <> 'playing' then jsonb_build_object('answer',answer) else '{}'::jsonb end
    || case when p_guess is null or game.status <> 'playing' then jsonb_build_object(
      'daily', public.wordle_ranking(true), 'overall', public.wordle_ranking(false)
    ) else '{}'::jsonb end;
end;
$$;

revoke all on function public.wordle_play(text,date,integer), public.wordle_ranking(boolean,boolean) from public, anon, authenticated;
grant execute on function public.wordle_play(text,date,integer), public.wordle_ranking(boolean,boolean) to authenticated;
commit;