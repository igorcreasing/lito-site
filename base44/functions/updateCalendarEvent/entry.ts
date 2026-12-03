import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { getAccessToken, sessionToEvent, updateEvent } from '../../shared/googleCalendar.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let body = {};
    try { body = await req.json(); } catch (e) {}
    if (!body?.event_id) return Response.json({ error: 'event_id obrigatório' }, { status: 400 });
    const accessToken = await getAccessToken(base44);
    const event = sessionToEvent({
      title: body.title,
      date: body.date,
      time: body.time || '19:00',
      durationMin: Number(body.duration_min) || 60,
      description: body.description || '',
      email: me.email,
    });
    const { ok, status, data } = await updateEvent(accessToken, body.event_id, event);
    if (!ok) return Response.json({ error: data.error?.message || 'Falha ao atualizar evento' }, { status });
    return Response.json({ ok: true, event_id: data.id, html_link: data.htmlLink });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}