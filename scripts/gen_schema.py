import json,re,glob
def snake(n): return re.sub(r'(?<!^)(?=[A-Z])','_',n).lower()
ents=[json.loads(re.sub(r'//.*','',open(f).read())) for f in sorted(glob.glob('base44/entities/*.jsonc'))]
USERCOLS=['created_by_id','from_user_id','to_user_id','other_user_id','recipient_id','sender_id','student_id','user_a_id','user_b_id']
UNIQUE={'LogSkill':'skill_id','LogQuestion':'qid'}
REALTIME=['UserItem','Notification','Message']
def tbl(n): return 'profiles' if n=='User' else snake(n)
def pgtype(v):
    t=v.get('type','string'); t=t[0] if isinstance(t,list) else t
    if t=='string': return {'date':'date','date-time':'timestamptz'}.get(v.get('format'),'text')
    return {'number':'double precision','integer':'double precision','boolean':'boolean','array':'jsonb','object':'jsonb'}.get(t,'text')
def lit(v,t):
    if v is None: return None
    if t=='boolean': return 'true' if v else 'false'
    if t=='double precision': return str(v)
    if t=='jsonb': return "'"+json.dumps(v).replace("'","''")+"'::jsonb"
    return "'"+str(v).replace("'","''")+"'"
def cond(c):
    if c is None or c=={}: return 'true'
    if '$or' in c: return '('+' or '.join(cond(x) for x in c['$or'])+')'
    parts=[]
    for k,v in c.items():
        if k=='user_condition':
            assert v=={'role':'admin'},v; parts.append('public.is_admin()')
        else:
            col=k[5:] if k.startswith('data.') else k
            assert v=='{{user.id}}',(k,v); parts.append(f'{col} = auth.uid()::text')
    return '('+' and '.join(parts)+')'
o=["""-- =====================================================================
-- LITO — Esquema do banco (Supabase / PostgreSQL)
-- Gerado a partir de base44/entities/*.jsonc. Rode no SQL Editor do Supabase.
-- =====================================================================

create table if not exists public.profiles (
  id text primary key,
  email text,
  full_name text,
  role text default 'user',
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text,
  created_by_id text
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid()::text and role = 'admin');
$$;

create or replace function public.touch_updated_date() returns trigger language plpgsql as $$
begin new.updated_date = now(); return new; end $$;
"""]
for e in ents:
    n=e['name']; t=tbl(n); props=e.get('properties',{}); cols=[]
    if n!='User':
        cols+=["id text primary key default gen_random_uuid()::text","created_date timestamptz default now()","updated_date timestamptz default now()","created_by text default (auth.jwt()->>'email')","created_by_id text default auth.uid()::text"]
        for k,v in props.items():
            ty=pgtype(v); d=lit(v.get('default'),ty) if 'default' in v else None
            cols.append(f'"{k}" {ty}'+(f' default {d}' if d is not None else ''))
        o.append(f'\n-- {n}\ncreate table if not exists public.{t} (\n  '+',\n  '.join(cols)+'\n);')
    else:
        o.append('\n-- User: colunas extras em profiles')
        for k,v in props.items():
            ty=pgtype(v); d=lit(v.get('default'),ty) if 'default' in v else None
            o.append(f'alter table public.profiles add column if not exists "{k}" {ty}'+(f' default {d}' if d is not None else '')+';')
    o.append(f'create trigger trg_{t}_touch before update on public.{t} for each row execute function public.touch_updated_date();')
    if n in UNIQUE: o.append(f'create unique index if not exists {t}_{UNIQUE[n]}_uq on public.{t}("{UNIQUE[n]}");')
    if n!='User':
        for c in ['created_by_id','student_id','topic_id','subject_id','post_id','recipient_id','sender_id']:
            if c=='created_by_id' or c in props: o.append(f'create index if not exists {t}_{c}_idx on public.{t}({c});')
    o.append(f'alter table public.{t} enable row level security;')
    rls=e.get('rls')
    if n=='User':
        o.append(f'create policy "{t}_read" on public.{t} for select to authenticated using (true);')
        o.append(f'create policy "{t}_update_own" on public.{t} for update to authenticated using (id = auth.uid()::text or public.is_admin()) with check (id = auth.uid()::text or public.is_admin());')
        o.append(f'create policy "{t}_admin_all" on public.{t} for all to authenticated using (public.is_admin()) with check (public.is_admin());')
        continue
    if rls is None:
        o.append(f'create policy "{t}_read" on public.{t} for select to anon, authenticated using (true);'); continue
    for k in ['read','create','update','delete']:
        if k not in rls: continue
        c=rls[k]
        if k=='read':
            to='anon, authenticated' if c in (None,{}) else 'authenticated'
            o.append(f'create policy "{t}_read" on public.{t} for select to {to} using ({cond(c)});')
        elif k=='create': o.append(f'create policy "{t}_create" on public.{t} for insert to authenticated with check ({cond(c)});')
        elif k=='update': o.append(f'create policy "{t}_update" on public.{t} for update to authenticated using ({cond(c)}) with check ({cond(c)});')
        else: o.append(f'create policy "{t}_delete" on public.{t} for delete to authenticated using ({cond(c)});')
o.append("""
-- ---------- Proteção do campo role (ninguém vira admin sozinho) ----------
create or replace function public.protect_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then new.role := old.role; end if;
  return new;
end $$;
create trigger trg_profiles_protect_role before update on public.profiles for each row execute function public.protect_role();

-- ---------- Migração: usuário antigo do Base44 -> e-mail ----------
create table if not exists public.legacy_user_map (old_id text primary key, email text not null);
alter table public.legacy_user_map enable row level security;

create or replace function public.rekey_user(p_old text, p_new text) returns void language plpgsql security definer set search_path = public as $$
begin""")
for e in ents:
    if e['name']=='User': continue
    t=tbl(e['name']); props=e.get('properties',{})
    for c in ['created_by_id']+[c for c in USERCOLS[1:] if c in props]: o.append(f"  update public.{t} set {c} = p_new where {c} = p_old;")
    if 'conversation_id' in props: o.append(f"  update public.{t} set conversation_id = replace(conversation_id, p_old, p_new) where conversation_id like '%' || p_old || '%';")
o.append("""end $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare m record;
begin
  insert into public.profiles (id, email, full_name, role, created_by, created_by_id)
  values (new.id::text, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email,'@',1)), 'user', new.email, new.id::text)
  on conflict (id) do nothing;
  for m in select old_id from public.legacy_user_map where lower(email) = lower(new.email) loop
    perform public.rekey_user(m.old_id, new.id::text);
  end loop;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Agregações do painel admin ----------
create or replace function public.entity_aggregate(p_table text, p_spec jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t text := p_table; q jsonb := coalesce(p_spec->'query','{}'::jsonb);
  where_sql text := ' where true'; k text; v jsonb; op text; v2 jsonb;
  sel text[] := array[]::text[]; grp text[] := array[]::text[]; ord text := '';
  gb text; db_field text; db_unit text; sql text; res jsonb; lim int := coalesce((p_spec->>'limit')::int, 1000); sfield text;
begin
  if not exists (select 1 from information_schema.tables where table_schema='public' and table_name=t) then raise exception 'tabela invalida'; end if;
  for k, v in select * from jsonb_each(q) loop
    if jsonb_typeof(v) = 'object' then
      for op, v2 in select * from jsonb_each(v) loop
        where_sql := where_sql || format(' and %I::text %s %L', k, case op when '$gte' then '>=' when '$lte' then '<=' when '$gt' then '>' when '$lt' then '<' when '$ne' then '<>' else '=' end, v2 #>> '{}');
      end loop;
    elsif jsonb_typeof(v) = 'null' then where_sql := where_sql || format(' and %I is null', k);
    else where_sql := where_sql || format(' and %I::text = %L', k, v #>> '{}'); end if;
  end loop;
  if p_spec ? 'groupBy' then gb := p_spec->>'groupBy'; sel := array_append(sel, format('%I', gb)); grp := array_append(grp, format('%I', gb)); end if;
  if p_spec ? 'dateBucket' then
    db_field := p_spec#>>'{dateBucket,field}'; db_unit := p_spec#>>'{dateBucket,unit}';
    sel := array_append(sel, format('date_trunc(%L, %I)::date as %I', db_unit, db_field, db_field)); grp := array_append(grp, format('date_trunc(%L, %I)::date', db_unit, db_field));
  end if;
  sel := array_append(sel, 'count(*)::bigint as count');
  if p_spec ? 'sum' then sel := array_append(sel, format('sum(%I) as %I', p_spec->>'sum', 'sum_' || (p_spec->>'sum'))); end if;
  if p_spec ? 'avg' then sel := array_append(sel, format('avg(%I) as %I', p_spec->>'avg', 'avg_' || (p_spec->>'avg'))); end if;
  if p_spec ? 'countDistinct' then sel := array_append(sel, format('count(distinct %I) as %I', p_spec->>'countDistinct', 'count_distinct_' || (p_spec->>'countDistinct'))); end if;
  if p_spec ? 'sort' then
    sfield := ltrim(p_spec->>'sort','-');
    ord := ' order by ' || case when sfield = coalesce(db_field, gb) then quote_ident(sfield) else 'count' end || case when left(p_spec->>'sort',1) = '-' then ' desc' else ' asc' end;
  end if;
  sql := 'select ' || array_to_string(sel, ', ') || format(' from public.%I', t) || where_sql
      || case when array_length(grp,1) > 0 then ' group by ' || array_to_string(grp, ', ') else '' end || ord || format(' limit %s', lim);
  execute 'select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from (' || sql || ') x' into res;
  return jsonb_build_object('rows', res);
end $$;
revoke all on function public.entity_aggregate(text, jsonb) from public, anon, authenticated;
grant execute on function public.entity_aggregate(text, jsonb) to service_role;

-- ---------- Tempo real ----------""")
for n in REALTIME: o.append(f"alter publication supabase_realtime add table public.{snake(n)};")
open('supabase/migrations/0001_schema.sql','w').write('\n'.join(o)+'\n')
print(len(ents),'tabelas;',len('\n'.join(o).splitlines()),'linhas')
