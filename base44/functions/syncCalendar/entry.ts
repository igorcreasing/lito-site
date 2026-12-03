import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { getAccessToken, listEvents, sessionToEvent, createEvent, spDate, spTime } from '../../shared/googleCalendar.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const accessToken = await getAccessToken(base44);

    const evRes = await listEvents(accessToken, 90);
    if (!evRes.ok) return Response.json({ error: evRes.error }, { status: 502 });
    const gEvents = evRes.items.filter(e => e.start?.dateTime);
    const gIds = new Set(gEvents.map(e => e.id));

    const sessions = await base44.entities.StudySession.filter({ created_by_id: me.id });
    const byEventId = {};
    sessions.forEach(s => { if (s.google_event_id) byEventId[s.google_event_id] = s; });

    let pushed = 0, imported = 0, removed = 0;

    // Google -> Lito: import new events
    for (const ev of gEvents) {
      if (!byEventId[ev.id]) {
        const start = new Date(ev.start.dateTime);
        const end = new Date(ev.end?.dateTime || ev.start.dateTime);
        const dur = Math.max(15, Math.round((end - start) / 60000));
        try {
          await base44.entities.StudySession.create({
            title: ev.summary || 'Evento do Google Agenda',
            date: spDate(ev.start.dateTime),
            time: spTime(ev.start.dateTime),
            duration_min: dur,
            description: ev.description || '',
            google_event_id: ev.id,
            synced_google: true,
          });
          imported++;
        } catch (e) {}
      }
    }

    // Lito <- Google: remove imported sessions whose event was deleted in Google
    for (const s of sessions) {
      if (s.google_event_id && !gIds.has(s.google_event_id)) {
        try { await base44.entities.StudySession.delete(s.id); removed++; } catch (e) {}
      }
    }

    // Lito -> Google: push sessions not yet in Google
    for (const s of sessions) {
      if (!s.google_event_id) {
        const event = sessionToEvent({
          title: s.title,
          date: s.date,
          time: s.time,
          durationMin: s.duration_min,
          description: s.description,
          email: me.email,
        });
        const { ok, data } = await createEvent(accessToken, event);
        if (ok) {
          try { await base44.entities.StudySession.update(s.id, { google_event_id: data.id, synced_google: true }); pushed++; } catch (e) {}
        }
      }
    }

    return Response.json({ ok: true, pushed, imported, removed });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}