-- Esquema de Supabase para la tabla mundial del Sudoku.
-- Pégalo completo en Supabase → SQL Editor → Run.
--
-- Nadie escribe directo en las tablas; todo pasa por funciones
-- que validan la puntuación y el tiempo real en el servidor.

-- ============ Configuración de cada nivel ============
-- holes = casillas vacías, cell = puntos por casilla, par = tiempo de referencia (s),
-- min_s = tiempo mínimo creíble (s). Los mismos valores están en js/script.js (LEVELS).
create or replace function public.level_cfg(p_mode text)
returns table (holes int, cell int, par int, min_s int)
language sql immutable
as $$
  select v.holes, v.cell, v.par, v.min_s
  from (values
    ('easy',    36, 10, 300, 60),
    ('medium',  44, 15, 450, 60),
    ('hard',    50, 20, 600, 60),
    ('extreme', 55, 30, 750, 60),
    ('daily',   48, 20, 600, 60)
  ) as v(mode, holes, cell, par, min_s)
  where v.mode = p_mode
$$;

-- ============ Tablas ============
-- Hora de inicio de la última partida de cada jugador (la anota el servidor)
create table if not exists public.starts (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  mode       text not null check (mode in ('easy', 'medium', 'hard', 'extreme', 'daily'))
);

-- Una entrada por jugador y tabla (board = nivel o daily-AAAA-MM-DD): su mejor partida
create table if not exists public.ranking (
  board      text not null,
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 30),
  score      int  not null check (score >= 0),
  mode       text not null check (mode in ('easy', 'medium', 'hard', 'extreme', 'daily')),
  seconds    int  not null check (seconds between 20 and 86400),
  errors     int  not null check (errors >= 0),
  hints      int  not null check (hints >= 0),
  updated_at timestamptz not null default now(),
  primary key (board, user_id)
);

create index if not exists ranking_board_score_idx on public.ranking (board, score desc);

-- ============ Seguridad (RLS) ============
alter table public.starts  enable row level security;
alter table public.ranking enable row level security;

-- Cualquiera puede leer las tablas; nadie puede escribir directo (solo vía las funciones de abajo)
drop policy if exists "ranking_read" on public.ranking;
create policy "ranking_read" on public.ranking for select using (true);

revoke all on public.starts  from anon, authenticated;
revoke all on public.ranking from anon, authenticated;
grant select on public.ranking to anon, authenticated;

-- ============ Funciones ============
-- Anota la hora de inicio con el reloj del servidor
create or replace function public.start_game(p_mode text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from level_cfg(p_mode)) then raise exception 'invalid mode'; end if;

  insert into starts (user_id, started_at, mode)
  values (auth.uid(), now(), p_mode)
  on conflict (user_id) do update set started_at = excluded.started_at, mode = excluded.mode;
end;
$$;

-- Guarda la puntuación si es válida y mejor que la que ya tenía el jugador.
-- Devuelve true si se guardó, false si no superaba su mejor puntuación.
create or replace function public.submit_score(
  p_board text, p_mode text, p_seconds int, p_errors int, p_hints int, p_score int, p_name text
)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  uid      uuid := auth.uid();
  c        record;
  s        record;
  elapsed  numeric;
  expected int;
  old_score int;
begin
  if uid is null then raise exception 'not authenticated'; end if;

  select * into c from level_cfg(p_mode);
  if not found then raise exception 'invalid mode'; end if;

  -- Cada nivel tiene su tabla; el reto diario tiene una por día (daily-AAAA-MM-DD)
  if p_mode = 'daily' then
    if p_board !~ '^daily-[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'invalid board'; end if;
  elsif p_board <> p_mode then
    raise exception 'invalid board';
  end if;

  p_name := btrim(coalesce(p_name, ''));
  if char_length(p_name) < 1 or char_length(p_name) > 30 then raise exception 'invalid name'; end if;
  if p_seconds is null or p_seconds < 20 or p_seconds > 86400 then raise exception 'invalid seconds'; end if;
  if p_errors is null or p_errors < 0 then raise exception 'invalid errors'; end if;
  if p_hints is null or p_hints < 0 or p_hints > c.holes then raise exception 'invalid hints'; end if;

  -- 500 por ganar + puntos por casilla llenada por el jugador + 1 por segundo bajo el tiempo de
  -- referencia - 100 por error - 150 por pista
  expected := greatest(0,
    500 + (c.holes - p_hints) * c.cell
    + case when p_seconds < c.par then c.par - p_seconds else 0 end
    - p_errors * 100 - p_hints * 150);
  if p_score is distinct from expected then raise exception 'invalid score'; end if;

  -- Debe haber una hora de inicio del mismo nivel, con el tiempo mínimo transcurrido y sin que
  -- el tiempo declarado supere el real (10 s de margen por la latencia al anotar el inicio)
  select * into s from starts where user_id = uid;
  if not found or s.mode <> p_mode then raise exception 'no matching start'; end if;
  if p_seconds < c.min_s then raise exception 'too fast'; end if;
  elapsed := extract(epoch from (now() - s.started_at));
  if elapsed < c.min_s or elapsed < p_seconds - 10 then raise exception 'time mismatch'; end if;

  select score into old_score from ranking where board = p_board and user_id = uid;
  if found and old_score >= p_score then return false; end if;

  insert into ranking (board, user_id, name, score, mode, seconds, errors, hints, updated_at)
  values (p_board, uid, p_name, p_score, p_mode, p_seconds, p_errors, p_hints, now())
  on conflict (board, user_id) do update
    set name = excluded.name, score = excluded.score, mode = excluded.mode,
        seconds = excluded.seconds, errors = excluded.errors, hints = excluded.hints,
        updated_at = excluded.updated_at;
  return true;
end;
$$;

-- Cambia el apodo en las tablas indicadas (si no hay entrada ahí, se ignora)
create or replace function public.rename_player(p_name text, p_boards text[])
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  p_name := btrim(coalesce(p_name, ''));
  if char_length(p_name) < 1 or char_length(p_name) > 30 then raise exception 'invalid name'; end if;

  update ranking set name = p_name where user_id = auth.uid() and board = any (p_boards);
end;
$$;

revoke all on function public.start_game(text) from public, anon;
revoke all on function public.submit_score(text, text, int, int, int, int, text) from public, anon;
revoke all on function public.rename_player(text, text[]) from public, anon;
grant execute on function public.start_game(text) to authenticated;
grant execute on function public.submit_score(text, text, int, int, int, int, text) to authenticated;
grant execute on function public.rename_player(text, text[]) to authenticated;
