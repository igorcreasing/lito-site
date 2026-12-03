import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Search, BookOpen, PlayCircle, FileText, Loader2 } from 'lucide-react';

const GROUPS = [
  { key: 'topics', label: 'Tópicos', icon: BookOpen },
  { key: 'videos', label: 'Vídeos', icon: PlayCircle },
  { key: 'exams', label: 'Provas antigas', icon: FileText },
];

export default function GlobalSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [res, setRes] = useState({ topics: [], videos: [], exams: [] });
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setError('');
    const term = q.trim();
    if (term.length < 2) { setLoading(false); setRes({ topics: [], videos: [], exams: [] }); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
      const safe = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = { title: { $regex: safe, $options: 'i' } };
      const opts = { limit: 5, fields: ['title', 'subject_id', 'year', 'file_url', 'youtube_url'] };
      const [topics, videos, exams] = await Promise.all([
        base44.entities.Topic.filter(rx, opts),
        base44.entities.VideoLesson.filter(rx, opts),
        base44.entities.PastExam.filter(rx, opts),
      ]);
      if (active) {
        setRes({ topics: topics.items, videos: videos.items, exams: exams.items });
      }
      } catch (err) {
        if (active) setError('Não foi possível buscar. Tente novamente.');
      } finally {
        if (active) setLoading(false);
      }
    }, 300);
    return () => { active = false; clearTimeout(t); };
  }, [q]);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (key, item) => {
    setOpen(false); setQ('');
    if (key === 'topics') navigate(`/trilhas/${item.subject_id}/${item.id}`);
    else if (key === 'videos') window.open(item.youtube_url, '_blank');
    else if (item.file_url) window.open(item.file_url, '_blank');
    else navigate('/simulados');
  };

  const total = res.topics.length + res.videos.length + res.exams.length;

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <input value={q} onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        placeholder="Buscar tópicos, vídeos ou provas..."
        className="w-full pl-10 pr-4 py-2 rounded-2xl bg-muted/70 border border-transparent focus:border-primary focus:bg-card outline-none text-sm transition-colors" />
      {open && q.trim().length >= 2 && (
        <div className="absolute top-full mt-2 left-0 right-0 lito-card p-2 z-50 max-h-[70vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Buscando...</div>
          ) : error ? <p role="alert" className="text-sm text-destructive text-center py-6">{error}</p> : total === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Nada encontrado para "{q}".</p>
          ) : GROUPS.map(g => res[g.key].length > 0 && (
            <div key={g.key} className="mb-1">
              <p className="lito-eyebrow text-muted-foreground px-2 pt-2 pb-1">{g.label}</p>
              {res[g.key].map(item => (
                <button key={item.id} onClick={() => go(g.key, item)} className="w-full flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-muted text-left text-sm">
                  <g.icon className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate font-medium">{item.title}</span>
                  {item.year && <span className="ml-auto text-xs text-muted-foreground">{item.year}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}