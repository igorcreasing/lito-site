const CONNECTOR_ID = '6a9b1e37902e877e1bc39740';

export async function getAccessToken(base44) {
  const conn = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
  return conn.accessToken;
}

// Returns the São Paulo UTC offset string for a given date (e.g. '-03:00' or '-02:00' during DST).
export function spOffsetStr(dateStr) {
  const d = new Date(dateStr + 'T12:00:00Z');
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', timeZoneName: 'longOffset' }).formatToParts(d);
  const off = parts.find(p => p.type === 'timeZoneName')?.value || 'GMT-03:00';
  const m = off.match(/GMT([+-])(\d{2}):(\d{2})/);
  return m ? `${m[1]}${m[2]}:${m[3]}` : '-03:00';
}

export function sessionToEvent({ title, date, time, durationMin, description, email }) {
  const t = time || '19:00';
  const off = spOffsetStr(date);
  const start = new Date(`${date}T${t}:00${off}`);
  const end = new Date(start.getTime() + (durationMin || 60) * 60000);
  return {
    summary: title,
    description: description || '',
    start: { dateTime: start.toISOString(), timeZone: 'America/Sao_Paulo' },
    end: { dateTime: end.toISOString(), timeZone: 'America/Sao_Paulo' },
    attendees: email ? [{ email }] : [],
    reminders: { useDefault: true },
  };
}

export async function createEvent(accessToken, body) {
  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=all', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function deleteEvent(accessToken, eventId) {
  const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return { ok: res.ok, status: res.status };
}

export async function updateEvent(accessToken, eventId, body) {
  const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}?sendUpdates=all`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function listEvents(accessToken, days = 90) {
  const timeMin = new Date().toISOString();
  const timeMax = new Date(Date.now() + days * 86400000).toISOString();
  const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&timeMin=${timeMin}&timeMax=${timeMax}&maxResults=250`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, error: data.error?.message };
  return { ok: true, items: data.items || [] };
}

export function spDate(iso) {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}
export function spTime(iso) {
  return new Date(iso).toLocaleTimeString('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
}