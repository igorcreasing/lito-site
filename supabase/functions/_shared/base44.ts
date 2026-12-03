// Compatibilidade com o SDK do Base44 dentro das Edge Functions do Supabase.
// Permite manter o código das funções quase idêntico: createClientFromRequest(req) devolve
// { auth, entities, asServiceRole: { entities, integrations, connectors }, integrations }.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { makeEntities } from './entities.js';

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// Envolve o handler: CORS + erros em JSON.
export function serve(handler: (req: Request) => Promise<Response> | Response) {
  Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    try {
      const res = await handler(req);
      const h = new Headers(res.headers); Object.entries(CORS).forEach(([k, v]) => h.set(k, v));
      return new Response(res.body, { status: res.status, headers: h });
    } catch (e) {
      return new Response(JSON.stringify({ error: String((e as Error)?.message || e) }), { status: 500, headers: { ...CORS, 'Content-Type': 'application/json' } });
    }
  });
}

const httpErr = (m: string, status: number) => Object.assign(new Error(m), { status });

// ---------- IA (Gemini) ----------
async function InvokeLLM({ prompt, response_json_schema }: { prompt: string; response_json_schema?: unknown }) {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw httpErr('GEMINI_API_KEY não configurada', 500);
  const model = Deno.env.get('LLM_MODEL') || 'gemini-3.5-flash-lite';
  const text = response_json_schema
    ? `${prompt}\n\nResponda SOMENTE com JSON válido que siga este esquema:\n${JSON.stringify(response_json_schema)}`
    : prompt;
  const body: Record<string, unknown> = { contents: [{ role: 'user', parts: [{ text }] }] };
  if (response_json_schema) body.generationConfig = { responseMimeType: 'application/json' };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!r.ok) throw httpErr(`Falha na IA (${r.status}): ${(await r.text()).slice(0, 200)}`, 502);
  const j = await r.json();
  const out = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
  if (!response_json_schema) return out;
  return JSON.parse(out.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim());
}

// ---------- E-mail (Resend) ----------
async function SendEmail({ to, subject, body, from_name }: { to: string; subject: string; body: string; from_name?: string }) {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) { console.log('[SendEmail] RESEND_API_KEY ausente: e-mail não enviado para', to); return { skipped: true }; }
  const from = Deno.env.get('RESEND_FROM') || 'Lito <onboarding@resend.dev>';
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: from_name ? from.replace(/^[^<]*</, `${from_name} <`) : from, to: [to], subject, html: body }),
  });
  if (!r.ok) { console.error('[SendEmail] falha', r.status, await r.text()); return { skipped: true, error: r.status }; }
  return await r.json();
}

export function createClientFromRequest(req: Request) {
  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const authHeader = req.headers.get('Authorization') ?? '';
  const userSb = createClient(url, anon, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false, autoRefreshToken: false } });
  const svcSb = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const integrations = { Core: { InvokeLLM, SendEmail } };
  const auth = {
    async me() {
      const { data, error } = await userSb.auth.getUser();
      if (error || !data?.user) throw httpErr('Não autenticado', 401);
      const u = data.user;
      const { data: prof } = await svcSb.from('profiles').select('*').eq('id', u.id).maybeSingle();
      return { ...prof, id: u.id, email: u.email, full_name: prof?.full_name || u.user_metadata?.full_name || u.email?.split('@')[0], role: prof?.role || 'user' };
    },
    async isAuthenticated() { const { data } = await userSb.auth.getUser(); return !!data?.user; },
  };
  return {
    auth, integrations,
    entities: makeEntities(userSb),
    asServiceRole: { entities: makeEntities(svcSb), integrations, connectors: {} },
  };
}
