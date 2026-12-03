import { createClientFromRequest } from '../_shared/base44.ts';

const APP_URL = Deno.env.get('APP_URL') || 'https://SEU-SITE.vercel.app';
const TEMPLATES = {
  like: { subject: 'Lito — nova curtida', body: (n, link) => `${n} curtiu sua publicação na comunidade. Acesse: ${APP_URL}${link}` },
  comment: { subject: 'Lito — novo comentário', body: (n, link) => `${n} comentou sua publicação na comunidade. Acesse: ${APP_URL}${link}` },
  friend_request: { subject: 'Lito — nova solicitação de amizade', body: (n, link) => `${n} quer ser seu amigo(a) no Lito. Acesse: ${APP_URL}${link}` },
  friend_accepted: { subject: 'Lito — pedido de amizade aceito', body: (n, link) => `${n} aceitou seu pedido de amizade. Acesse: ${APP_URL}${link}` },
  message: { subject: 'Lito — nova mensagem', body: (n, link) => `${n} te enviou uma mensagem. Acesse: ${APP_URL}${link}` },
};

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let body;
    try { body = await req.json(); } catch (e) { body = {}; }
    const recipientId = body?.recipientId;
    const type = body?.type || 'notification';
    let link = body?.link || '/comunidade';
    if (!link.startsWith('/') || link.includes('//') || /\s/.test(link)) link = '/comunidade';
    if (!recipientId || recipientId === me.id) return Response.json({ ok: true, skipped: true });
    const tpl = TEMPLATES[type] || { subject: 'Lito — nova notificação', body: () => `Você tem uma nova notificação no Lito. Acesse: ${APP_URL}${link}` };
    const actor = me.full_name || 'Alguém';
    const svc = base44.asServiceRole;
    try {
      const [users, profs] = await Promise.all([
        svc.entities.User.filter({ id: recipientId }),
        svc.entities.StudentProfile.filter({ created_by_id: recipientId }),
      ]);
      const ru = users[0];
      const rp = profs[0];
      if (ru?.email && rp?.email_notifications !== false) {
        await svc.integrations.Core.SendEmail({ to: ru.email, subject: tpl.subject, body: tpl.body(actor, link) });
      }
    } catch (e) { console.error('email', e); }
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}