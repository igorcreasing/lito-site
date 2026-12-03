// Mantém o nome "base44" para não precisar mexer nas telas, mas agora tudo roda no Supabase.
import { supabase } from './supabaseClient';
import { makeEntities } from './compat/entities';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const isRetryable = (e) => { const s = e?.status; return !s || s === 429 || s >= 500; };
const httpError = (message, status) => Object.assign(new Error(message), { status });

async function withRetry(fn, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await fn(); } catch (e) { last = e; if (!isRetryable(e) || i === tries - 1) throw e; await sleep(400 * (i + 1) ** 2); }
  }
  throw last;
}

// Envolve cada método de entidade com retentativa em falhas temporárias.
const rawEntities = makeEntities(supabase);
const entities = new Proxy({}, { get: (_, name) => {
  if (typeof name !== 'string') return undefined;
  const e = rawEntities[name];
  return new Proxy(e, { get: (t, m) => (typeof t[m] === 'function' && m !== 'subscribe') ? (...a) => withRetry(() => t[m](...a)) : t[m] });
} });

let sessionUser = null;
const auth = {
  async me() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw httpError('Não autenticado', 401);
    const u = session.user;
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', u.id).maybeSingle();
    sessionUser = { ...prof, id: u.id, email: u.email, full_name: prof?.full_name || u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0], role: prof?.role || 'user' };
    return sessionUser;
  },
  async isAuthenticated() { const { data: { session } } = await supabase.auth.getSession(); return !!session; },
  async updateMe(data) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw httpError('Não autenticado', 401);
    const { id, email, role, created_date, ...rest } = data || {};
    const { data: r, error } = await supabase.from('profiles').update(rest).eq('id', session.user.id).select().single();
    if (error) throw httpError(error.message, 400);
    return r;
  },
  async logout(redirectUrl) { await supabase.auth.signOut(); sessionUser = null; if (redirectUrl) window.location.href = typeof redirectUrl === 'string' ? redirectUrl : '/'; },
  redirectToLogin(returnTo) { window.location.href = `/login${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`; },
  async loginWithProvider(provider, returnTo = '/') {
    const redirectTo = /^https?:/.test(returnTo) ? returnTo : window.location.origin + returnTo;
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
    if (error) throw httpError(error.message, 400);
  },
  async loginViaEmailPassword(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw httpError(error.message, error.status || 400);
    return { access_token: data.session?.access_token, user: data.user };
  },
  async register({ email, password, ...meta }) {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: window.location.origin } });
    if (error) throw httpError(error.message, error.status || 400);
    return data;
  },
  async verifyOtp({ email, otpCode, token }) {
    const { data, error } = await supabase.auth.verifyOtp({ email, token: otpCode || token, type: 'signup' });
    if (error) throw httpError(error.message, error.status || 400);
    return { access_token: data.session?.access_token };
  },
  async resendOtp(email) { const { error } = await supabase.auth.resend({ type: 'signup', email: typeof email === 'object' ? email.email : email }); if (error) throw httpError(error.message, 400); },
  async resetPasswordRequest(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(typeof email === 'object' ? email.email : email, { redirectTo: window.location.origin + '/reset-password' });
    if (error) throw httpError(error.message, 400);
  },
  // O link de recuperação do Supabase já traz uma sessão temporária; basta trocar a senha.
  async resetPassword({ newPassword }) { const { error } = await supabase.auth.updateUser({ password: newPassword }); if (error) throw httpError(error.message, 400); },
  setToken() {}, // sessão já é gerenciada pelo Supabase
};

const functions = {
  async invoke(name, body) {
    const { data, error } = await supabase.functions.invoke(name, { body: body ?? {} });
    if (error) {
      let payload = null, status = error.context?.status;
      try { payload = await error.context?.json?.(); } catch (_) { /* sem corpo */ }
      throw Object.assign(new Error(payload?.error || payload?.message || error.message), { status, data: payload });
    }
    return { data };
  },
};

const integrations = {
  Core: {
    async UploadFile({ file }) {
      const { data: { session } } = await supabase.auth.getSession();
      const path = `${session?.user?.id || 'anon'}/${Date.now()}-${(file.name || 'arquivo').replace(/[^\w.-]+/g, '_')}`;
      const { error } = await supabase.storage.from('uploads').upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw httpError(error.message, 400);
      return { file_url: supabase.storage.from('uploads').getPublicUrl(path).data.publicUrl };
    },
    SendEmail: (p) => functions.invoke('send-email', p).then(r => r.data),
    InvokeLLM: (p) => functions.invoke('invoke-llm', p).then(r => r.data),
  },
};

// Google Agenda/Drive via conectores do Base44 não existem mais: o Calendário continua funcionando, sem sincronizar.
const connectors = {
  async connectAppUser() { throw httpError('Sincronização com o Google Agenda indisponível nesta versão.', 501); },
  async disconnectAppUser() { return {}; },
};

export const base44 = { entities, auth, functions, integrations, connectors, supabase };
export default base44;
