import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { getAccessToken, deleteEvent } from '../../shared/googleCalendar.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let body = {};
    try { body = await req.json(); } catch (e) {}
    if (!body?.event_id) return Response.json({ ok: true });
    const accessToken = await getAccessToken(base44);
    const { ok } = await deleteEvent(accessToken, body.event_id);
    return Response.json({ ok });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}