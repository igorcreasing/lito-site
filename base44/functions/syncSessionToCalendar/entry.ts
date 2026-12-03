import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { getAccessToken, sessionToEvent, createEvent } from '../../shared/googleCalendar.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const accessToken = await getAccessToken(base44);
    const event = sessionToEvent({
      title: body?.title || 'Estudo no Lito',
      date: body?.date,
      time: body?.time || '19:00',
      durationMin: Number(body?.duration_min) || 60,
      description: body?.description || '',
      email: me.email,
    });
    const { ok, status, data } = await createEvent(accessToken, event);
    if (!ok) return Response.json({ error: data.error?.message || 'Falha ao criar evento' }, { status });
    if (body?.session_id) {
      try { await base44.entities.StudySession.update(body.session_id, { google_event_id: data.id, synced_google: true }); } catch (e) {}
    }
    return Response.json({ ok: true, event_id: data.id, html_link: data.htmlLink });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}