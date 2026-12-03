import { createClientFromRequest } from '../_shared/base44.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let body;
    try { body = await req.json(); } catch (e) { body = {}; }
    const recipientId = body?.recipientId;
    const content = (body?.content || '').trim();
    if (!recipientId || !content) return Response.json({ error: 'recipientId e content são obrigatórios' }, { status: 400 });
    if (recipientId === me.id) return Response.json({ error: 'Destinatário inválido' }, { status: 400 });
    const convoId = [me.id, recipientId].sort().join(':');
    const svc = base44.asServiceRole;
    let recipUsers, recipProfs;
    try {
      [recipUsers, recipProfs] = await Promise.all([
        svc.entities.User.filter({ id: recipientId }),
        svc.entities.StudentProfile.filter({ created_by_id: recipientId }),
      ]);
    } catch (e) {
      return Response.json({ error: 'Destinatário não encontrado' }, { status: 404 });
    }
    const ru = recipUsers[0];
    if (!ru) return Response.json({ error: 'Destinatário não encontrado' }, { status: 404 });
    const rp = recipProfs[0];
    const allow = rp?.allow_messages_from;
    if (allow === 'ninguem') return Response.json({ error: 'Este aluno não aceita mensagens' }, { status: 403 });
    if (allow === 'amigos') {
      const fr = await svc.entities.Friendship.filter({ $or: [{ user_a_id: me.id, user_b_id: recipientId }, { user_a_id: recipientId, user_b_id: me.id }] });
      if (!fr.length) return Response.json({ error: 'Este aluno só aceita mensagens de amigos' }, { status: 403 });
    }
    const msg = await base44.entities.Message.create({ conversation_id: convoId, sender_id: me.id, recipient_id: recipientId, content, read: false });
    await base44.entities.Notification.create({ recipient_id: recipientId, type: 'comment', text: `${me.full_name} te enviou uma mensagem`, link: '/mensagens', read: false });
    try {
      if (ru.email && rp?.email_notifications !== false) {
        await svc.integrations.Core.SendEmail({
          to: ru.email,
          subject: `Nova mensagem de ${me.full_name}`,
          body: `${me.full_name} te enviou uma mensagem no Lito:\n\n"${content}"\n\nAcesse ${Deno.env.get('APP_URL') || ''}/mensagens para responder.`,
        });
      }
    } catch (e) { console.error('email', e); }
    return Response.json({ ok: true, message: msg });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}