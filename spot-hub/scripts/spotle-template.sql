begin;
create table if not exists public.spotle_dictionary (word text primary key);
alter table public.spotle_dictionary enable row level security;
revoke all on public.spotle_dictionary from public, anon, authenticated;
truncate public.spotle_dictionary;
$words$

revoke execute on function public.wordle_play(text,date,integer) from public, anon, authenticated;

create or replace function public.spotle_state()
returns jsonb language sql security definer set search_path = public as $$
  select public.wordle_play(null::text, null::date, null::integer);
$$;

create or replace function public.spotle_submit(p_guess text, p_date date, p_attempt integer, p_in_dictionary boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Login required'; end if;
  if not exists (select 1 from public.wordle_words where word = p_guess)
    and not (coalesce(p_in_dictionary,false) and exists (select 1 from public.spotle_dictionary where word = p_guess)) then
    return jsonb_build_object('invalidWord',true);
  end if;
  return public.wordle_play(p_guess, p_date, p_attempt);
end;
$$;

revoke all on function public.spotle_state(), public.spotle_submit(text,date,integer,boolean) from public, anon;
grant execute on function public.spotle_state(), public.spotle_submit(text,date,integer,boolean) to authenticated;
commit;