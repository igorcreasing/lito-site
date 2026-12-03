import { createClientFromRequest } from 'npm:@base44/sdk@0.8.48';

// Lista os PDFs de provas do Google Drive (conta compartilhada do builder) e os
// agrupa por ano extraído do nome do arquivo (ex.: "ENEM 2023 - Dia 1.pdf" -> 2023).
const YEAR_RE = /\b(20\d{2})\b/;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let accessToken;
    try {
      ({ accessToken } = await base44.asServiceRole.connectors.getConnection('googledrive'));
    } catch (e) {
      return Response.json({ connected: false, exams: [] });
    }

    const auth = { Authorization: `Bearer ${accessToken}` };
    const fields = 'files(id,name,webViewLink,webContentLink,modifiedTime),nextPageToken';
    const q = "mimeType='application/pdf' and trashed=false";
    const base = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(fields)}&pageSize=200&orderBy=modifiedTime desc`;

    let url = base;
    const files = [];
    let pages = 0;
    while (url && pages < 2) {
      const res = await fetch(url, { headers: auth });
      if (!res.ok) return Response.json({ connected: true, exams: [], error: 'drive_api_error' });
      const data = await res.json();
      (data.files || []).forEach(f => files.push(f));
      url = data.nextPageToken ? `${base}&pageToken=${data.nextPageToken}` : null;
      pages++;
    }

    const exams = files
      .map(f => {
        const m = (f.name || '').match(YEAR_RE);
        if (!m) return null;
        const year = Number(m[1]);
        if (year < 2000 || year > 2030) return null;
        return {
          id: f.id,
          year,
          name: (f.name || '').replace(/\.pdf$/i, ''),
          previewUrl: `https://drive.google.com/file/d/${f.id}/preview`,
          downloadUrl: f.webContentLink || `https://drive.google.com/uc?export=download&id=${f.id}`,
          modifiedTime: f.modifiedTime,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.year - a.year || (a.name || '').localeCompare(b.name || ''));

    return Response.json({ connected: true, exams });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}