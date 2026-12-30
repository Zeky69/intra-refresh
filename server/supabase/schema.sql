-- Les tables d'Intra Refresh sur Supabase. Mêmes noms de colonnes que la base locale (src/schema.js). Peut être relancé sans rien perdre.
-- Seul le serveur y touche, avec sa clé secrète : aucun droit pour les rôles publics, et RLS sans aucune règle.
begin;

create table if not exists public.i42_users (id bigint primary key, login text not null unique, rev bigint not null default 0);
create table if not exists public.i42_sessions (
  hash text primary key, "user" bigint not null references public.i42_users (id) on delete cascade, seen bigint not null);
create index if not exists i42_sessions_user on public.i42_sessions ("user");
create table if not exists public.i42_saved (
  "user" bigint not null references public.i42_users (id) on delete cascade, key text not null, value text not null, rev bigint not null,
  primary key ("user", key));
create table if not exists public.i42_profiles (
  "user" bigint primary key references public.i42_users (id) on delete cascade, body text not null, rev bigint not null);
-- Le contenu des images est dans le stockage de fichiers : <user>/<kind>-<id>.
create table if not exists public.i42_pictures (
  "user" bigint not null references public.i42_users (id) on delete cascade, kind text not null, id text not null, primary key ("user", kind));
create table if not exists public.i42_restored (
  "user" bigint primary key references public.i42_users (id) on delete cascade, base bigint not null, floor bigint not null, best bigint not null);
create table if not exists public.i42_returned (
  "user" bigint not null references public.i42_users (id) on delete cascade, key text not null, known bigint not null, primary key ("user", key));
create table if not exists public.i42_counts (name text primary key, n bigint not null);

alter table public.i42_users enable row level security;
alter table public.i42_sessions enable row level security;
alter table public.i42_saved enable row level security;
alter table public.i42_profiles enable row level security;
alter table public.i42_pictures enable row level security;
alter table public.i42_restored enable row level security;
alter table public.i42_returned enable row level security;
alter table public.i42_counts enable row level security;
revoke all on public.i42_users, public.i42_sessions, public.i42_saved, public.i42_profiles, public.i42_pictures, public.i42_restored, public.i42_returned,
  public.i42_counts from public, anon, authenticated;
grant select, insert, update, delete on public.i42_users, public.i42_sessions, public.i42_saved, public.i42_profiles, public.i42_pictures,
  public.i42_restored, public.i42_returned, public.i42_counts to service_role;

-- Une table ou une fonction ajoutée plus tard ne sera pas ouverte au public par défaut.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;

-- Applique une liste de changements, dans l'ordre, tout ou rien. Un changement : { t : table, k : clé, row : la ligne entière, ou null pour l'effacer }.
create or replace function public.i42_apply(ops jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare
  op jsonb;
  t text;
  keys text[];
  fields text;
begin
  for op in select value from jsonb_array_elements(ops) with ordinality order by ordinality loop
    t := op ->> 't';
    keys := case t
      when 'users' then array['id'] when 'sessions' then array['hash'] when 'saved' then array['user', 'key'] when 'profiles' then array['user']
      when 'pictures' then array['user', 'kind'] when 'restored' then array['user'] when 'returned' then array['user', 'key'] when 'counts' then array['name'] end;
    if keys is null then raise exception 'table inconnue'; end if;
    if jsonb_typeof(op -> 'row') = 'object' then
      select string_agg(format('%1$I = excluded.%1$I', name), ', ') into fields from jsonb_object_keys(op -> 'row') as name;
      execute format('insert into public.%1$I select * from jsonb_populate_record(null::public.%1$I, $1) on conflict (%2$s) do update set %3$s',
        'i42_' || t, (select string_agg(quote_ident(name), ', ') from unnest(keys) as name), fields) using op -> 'row';
    else
      execute format('delete from public.%I where %s', 'i42_' || t,
        (select string_agg(format('%I::text = $1 ->> %L', name, name), ' and ') from unnest(keys) as name)) using op -> 'k';
    end if;
  end loop;
end $$;

-- Tout ce que la base contient, par paquets de comptes.
create or replace function public.i42_dump(after bigint, most int) returns jsonb language sql stable security invoker set search_path = '' as $$
  with page as (select id from public.i42_users where id > after order by id limit most)
  select jsonb_build_object(
    'last', (select max(id) from page),
    'users', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.i42_users x where x.id in (select id from page)),
    'sessions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.i42_sessions x where x."user" in (select id from page)),
    'saved', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.i42_saved x where x."user" in (select id from page)),
    'profiles', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.i42_profiles x where x."user" in (select id from page)),
    'pictures', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.i42_pictures x where x."user" in (select id from page)),
    'restored', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.i42_restored x where x."user" in (select id from page)),
    'returned', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.i42_returned x where x."user" in (select id from page)),
    'counts', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.i42_counts x))
$$;

-- Les fichiers d'images qui ne sont plus à personne, une heure après leur envoi. Le serveur les efface.
create or replace function public.i42_orphans() returns setof text language sql stable security invoker set search_path = '' as $$
  select o.name from storage.objects o where o.bucket_id = 'pictures' and o.created_at < now() - interval '1 hour'
    and not exists (select 1 from public.i42_pictures p where o.name = p."user" || '/' || p.kind || '-' || p.id) limit 500
$$;

revoke all on function public.i42_apply(jsonb), public.i42_dump(bigint, int), public.i42_orphans() from public, anon, authenticated;
grant execute on function public.i42_apply(jsonb), public.i42_dump(bigint, int), public.i42_orphans() to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('pictures', 'pictures', false, 3200000, array['image/webp', 'image/jpeg', 'image/png', 'image/gif'])
  on conflict (id) do update set file_size_limit = excluded.file_size_limit;

notify pgrst, 'reload schema';
commit;
