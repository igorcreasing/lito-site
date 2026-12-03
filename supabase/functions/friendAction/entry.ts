import { createClientFromRequest } from '../_shared/base44.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let body;
    try { body = await req.json(); } catch (e) { body = {}; }
    const action = body?.action;
    const target = body?.targetUserId;
    if (!action || !target) return Response.json({ error: 'action e targetUserId são obrigatórios' }, { status: 400 });
    if (target === me.id) return Response.json({ error: 'Você não pode adicionar a si mesmo' }, { status: 400 });

    const svc = base44.asServiceRole;
    let myProfs, tUsers, tProfs;
    try {
      [myProfs, tUsers, tProfs] = await Promise.all([
        svc.entities.StudentProfile.filter({ created_by_id: me.id }),
        svc.entities.User.filter({ id: target }),
        svc.entities.StudentProfile.filter({ created_by_id: target }),
      ]);
    } catch (e) {
      return Response.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }
    const tUser = tUsers[0];
    if (!tUser) return Response.json({ error: 'Usuário não encontrado' }, { status: 404 });
    const myName = me.full_name || 'Aluno';
    const myPhoto = myProfs[0]?.photo_url || '';
    const tName = tUser.full_name || 'Aluno';
    const tPhoto = tProfs[0]?.photo_url || '';

    if (action === 'send') {
      const existing = await svc.entities.Friendship.filter({ $or: [{ user_a_id: me.id, user_b_id: target }, { user_a_id: target, user_b_id: me.id }] });
      if (existing.length) return Response.json({ ok: true, status: 'already_friends' });
      const pending = await svc.entities.FriendshipRequest.filter({ $or: [{ from_user_id: me.id, to_user_id: target, status: 'pending' }, { from_user_id: target, to_user_id: me.id, status: 'pending' }] });
      if (pending.length) return Response.json({ ok: true, status: 'pending' });
      const allow = tProfs[0]?.allow_friend_requests;
      if (allow === 'ninguem') return Response.json({ error: 'Este aluno não aceita solicitações de amizade' }, { status: 403 });
      if (allow === 'amigos') {
        const fr = await svc.entities.Friendship.filter({ $or: [{ user_a_id: me.id, user_b_id: target }, { user_a_id: target, user_b_id: me.id }] });
        if (!fr.length) return Response.json({ error: 'Este aluno só aceita solicitações de amizade de amigos' }, { status: 403 });
      }
      await svc.entities.FriendshipRequest.create({ from_user_id: me.id, from_name: myName, from_photo_url: myPhoto, to_user_id: target, to_name: tName, to_photo_url: tPhoto, status: 'pending' });
      await svc.entities.Notification.create({ recipient_id: target, type: 'friend', text: `${myName} enviou uma solicitação de amizade`, link: '/amigos', read: false });
      if (tUser.email && tProfs[0]?.email_notifications !== false) {
        try { await svc.integrations.Core.SendEmail({ to: tUser.email, subject: 'Nova solicitação de amizade no Lito', body: `${myName} quer ser seu amigo no Lito! Acesse ${Deno.env.get('APP_URL') || ''}/amigos para aceitar.` }); } catch (e) { console.error('email', e); }
      }
      return Response.json({ ok: true, status: 'sent' });
    }

    if (action === 'accept') {
      const reqs = await svc.entities.FriendshipRequest.filter({ from_user_id: target, to_user_id: me.id, status: 'pending' });
      if (!reqs.length) return Response.json({ error: 'Sem solicitação pendente' }, { status: 404 });
      await svc.entities.FriendshipRequest.update(reqs[0].id, { status: 'accepted' });
      const [a, b] = [me.id, target].sort();
      await svc.entities.Friendship.create({
        user_a_id: a, user_b_id: b,
        user_a_name: a === me.id ? myName : tName, user_b_name: b === me.id ? myName : tName,
        user_a_photo_url: a === me.id ? myPhoto : tPhoto, user_b_photo_url: b === me.id ? myPhoto : tPhoto,
      });
      await svc.entities.Notification.create({ recipient_id: target, type: 'friend', text: `${myName} aceitou sua solicitação de amizade`, link: '/amigos', read: false });
      if (tUser.email && tProfs[0]?.email_notifications !== false) {
        try { await svc.integrations.Core.SendEmail({ to: tUser.email, subject: `${myName} aceitou sua solicitação de amizade`, body: `${myName} aceitou sua solicitação de amizade! Vocês agora são amigos no Lito.` }); } catch (e) { console.error('email', e); }
      }
      return Response.json({ ok: true, status: 'accepted' });
    }

    if (action === 'decline') {
      const reqs = await svc.entities.FriendshipRequest.filter({ $or: [{ from_user_id: me.id, to_user_id: target }, { from_user_id: target, to_user_id: me.id }], status: 'pending' });
      await Promise.all(reqs.map(r => svc.entities.FriendshipRequest.delete(r.id)));
      return Response.json({ ok: true, status: 'declined' });
    }

    if (action === 'remove') {
      const fs = await svc.entities.Friendship.filter({ $or: [{ user_a_id: me.id, user_b_id: target }, { user_a_id: target, user_b_id: me.id }] });
      await Promise.all(fs.map(f => svc.entities.Friendship.delete(f.id)));
      return Response.json({ ok: true, status: 'removed' });
    }

    return Response.json({ error: 'Ação inválida' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}