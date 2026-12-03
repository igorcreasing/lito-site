// Camada de compatibilidade: reproduz a API de entidades do Base44 (filter/list/get/create/update/delete...)
// em cima do Supabase (PostgREST). Usada no navegador e nas Edge Functions, para que o código do Lito
// continue igual. Nomes de tabela: PascalCase -> snake_case ("QuestionAttempt" -> "question_attempt"); User -> profiles.
export const tableName = (entity) => entity === 'User' ? 'profiles' : entity.replace(/(?<!^)([A-Z])/g, '_$1').toLowerCase();
const PAGE = 1000; // limite padrão do PostgREST por requisição

const fail = (error, status) => Object.assign(new Error(error?.message || 'Erro'), { status: status || (error?.code === 'PGRST116' ? 404 : error?.code === '42501' ? 403 : 500), code: error?.code, details: error?.details });
const col = (k) => k.startsWith('data.') ? k.slice(5) : k;
const q = (v) => (typeof v === 'string' && /[,()"]/.test(v)) ? `"${v.replace(/"/g, '\\"')}"` : String(v);
const OPS = { $gte: 'gte', $gt: 'gt', $lte: 'lte', $lt: 'lt', $ne: 'neq', $eq: 'eq' };

function orPart(cond) {
  const parts = Object.entries(cond).map(([k, v]) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return Object.entries(v).map(([op, val]) => op === '$in' ? `${col(k)}.in.(${val.map(q).join(',')})` : `${col(k)}.${OPS[op] || 'eq'}.${q(val)}`).join(',');
    }
    return v === null ? `${col(k)}.is.null` : `${col(k)}.eq.${q(v)}`;
  });
  return parts.length > 1 ? `and(${parts.join(',')})` : parts[0];
}

function applyQuery(qb, query) {
  for (const [k, v] of Object.entries(query || {})) {
    if (k === '$or') { qb = qb.or(v.map(orPart).join(',')); continue; }
    if (k === '$and') { qb = applyQuery(qb, Object.assign({}, ...v)); continue; }
    const c = col(k);
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [op, val] of Object.entries(v)) {
        if (op === '$in') qb = qb.in(c, val);
        else if (op === '$nin') qb = qb.not(c, 'in', `(${val.map(q).join(',')})`);
        else if (op === '$exists') qb = val ? qb.not(c, 'is', null) : qb.is(c, null);
        else if (OPS[op]) qb = qb[OPS[op]](c, val);
      }
    } else if (v === null) qb = qb.is(c, null);
    else qb = qb.eq(c, v);
  }
  return qb;
}
function applySort(qb, sort) {
  if (!sort || typeof sort !== 'string') return qb;
  for (const s of sort.split(',').map(x => x.trim()).filter(Boolean)) qb = qb.order(col(s.replace(/^[-+]/, '')), { ascending: !s.startsWith('-') });
  return qb;
}
const clean = (o) => { const r = {}; for (const [k, v] of Object.entries(o || {})) if (v !== undefined) r[k] = v; return r; };

export function makeEntities(sb) {
  const make = (entity) => {
    const t = tableName(entity);
    // Lê até "limit" linhas, paginando de 1000 em 1000.
    async function fetchRows({ query, sort, limit = 5000, skip = 0, fields }) {
      const out = []; let from = skip;
      while (out.length < limit) {
        const n = Math.min(PAGE, limit - out.length);
        let qb = sb.from(t).select(fields?.length ? fields.join(',') : '*');
        qb = applySort(applyQuery(qb, query), sort).range(from, from + n - 1);
        const { data, error, status } = await qb;
        if (error) throw fail(error, status);
        out.push(...data); if (data.length < n) break; from += n;
      }
      return out;
    }
    const api = {
      async filter(query = {}, a, b, c) {
        // filter(query, {limit, cursor, sort}) -> {items, has_more, next_cursor}
        if (a && typeof a === 'object') {
          const limit = a.limit || 50, skip = Number(a.cursor || a.skip || 0);
          const rows = await fetchRows({ query, sort: a.sort, limit: limit + 1, skip, fields: a.fields });
          return { items: rows.slice(0, limit), has_more: rows.length > limit, next_cursor: rows.length > limit ? String(skip + limit) : null };
        }
        return fetchRows({ query, sort: a, limit: b || 5000, skip: c || 0 });
      },
      async list(sort, limit, skip, fields) {
        if (typeof sort === 'number') { fields = skip; skip = limit; limit = sort; sort = undefined; }
        return fetchRows({ query: {}, sort, limit: limit || 5000, skip: skip || 0, fields });
      },
      async get(id) {
        const { data, error, status } = await sb.from(t).select('*').eq('id', id).maybeSingle();
        if (error) throw fail(error, status);
        if (!data) throw fail({ message: `${entity} não encontrado`, code: 'PGRST116' }, 404);
        return data;
      },
      async create(data) {
        const { data: r, error, status } = await sb.from(t).insert(clean(data)).select().single();
        if (error) throw fail(error, status); return r;
      },
      async bulkCreate(arr) {
        if (!arr?.length) return [];
        const { data, error, status } = await sb.from(t).insert(arr.map(clean)).select();
        if (error) throw fail(error, status); return data;
      },
      async update(id, data) {
        const { id: _i, created_date, created_by, created_by_id, ...rest } = clean(data);
        const { data: r, error, status } = await sb.from(t).update(rest).eq('id', id).select().single();
        if (error) throw fail(error, status); return r;
      },
      async bulkUpdate(items) {
        const out = [];
        for (let i = 0; i < items.length; i += 10) out.push(...await Promise.all(items.slice(i, i + 10).map(({ id, data, ...rest }) => api.update(id, data || rest))));
        return out;
      },
      async upsert(records, opts = {}) {
        const arr = Array.isArray(records) ? records : [records];
        const { data, error, status } = await sb.from(t).upsert(arr.map(clean), { onConflict: opts.key || 'id' }).select();
        if (error) throw fail(error, status); return data;
      },
      async delete(id) {
        const { error, status } = await sb.from(t).delete().eq('id', id);
        if (error) throw fail(error, status); return { success: true };
      },
      async count(query = {}) {
        const { count, error, status } = await applyQuery(sb.from(t).select('*', { count: 'exact', head: true }), query);
        if (error) throw fail(error, status); return count || 0;
      },
      async aggregate(spec) {
        const { data, error, status } = await sb.rpc('entity_aggregate', { p_table: t, p_spec: spec });
        if (error) throw fail(error, status); return data;
      },
      subscribe(cb) {
        const ch = sb.channel(`rt-${t}-${Math.random().toString(36).slice(2)}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => cb({
            type: { INSERT: 'create', UPDATE: 'update', DELETE: 'delete' }[p.eventType], id: (p.new?.id ?? p.old?.id), data: p.new || p.old,
          })).subscribe();
        return () => sb.removeChannel(ch);
      },
    };
    return api;
  };
  const cache = {};
  return new Proxy({}, { get: (_, name) => typeof name === 'string' ? (cache[name] ||= make(name)) : undefined });
}
