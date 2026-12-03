import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Youtube, Search, Play } from 'lucide-react';

export default function Videos() {
  const [videos, setVideos] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [v, s] = await Promise.all([
          base44.entities.VideoLesson.list('-created_date', 100),
          base44.entities.Subject.list('order', 50)
        ]);
        setVideos(v);
        setSubjects(s);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const getYouTubeId = (url) => {
    if (!url) return null;
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([^&\n?#]+)/);
    return match ? match[1] : null;
  };

  const filtered = videos.filter(v => {
    const matchSubject = selectedSubject === 'all' || v.subject_id === selectedSubject;
    const matchSearch = !search || v.title.toLowerCase().includes(search.toLowerCase());
    return matchSubject && matchSearch;
  });

  const getSubject = (id) => subjects.find(s => s.id === id);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-10">
      <h1 className="font-heading text-2xl md:text-3xl font-extrabold mb-2">Vídeo Aulas 🎬</h1>
      <p className="text-muted-foreground mb-6">Vídeos selecionados para potencializar seus estudos</p>

      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar vídeo aula..."
          className="w-full pl-12 pr-4 py-3 rounded-2xl border-2 border-border bg-card focus:border-primary outline-none font-medium"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-4 scrollbar-hide">
        <button
          onClick={() => setSelectedSubject('all')}
          className={`px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${
            selectedSubject === 'all' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
          }`}
        >
          Todas
        </button>
        {subjects.map(s => (
          <button
            key={s.id}
            onClick={() => setSelectedSubject(s.id)}
            className={`px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${
              selectedSubject === s.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(video => {
          const ytId = getYouTubeId(video.youtube_url);
          const subject = getSubject(video.subject_id);
          return (
            <div key={video.id} className="rounded-2xl border-2 border-border bg-card overflow-hidden hover:shadow-lg transition-all">
              {ytId ? (
                <div className="aspect-video bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}`}
                    title={video.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <a href={video.youtube_url} target="_blank" rel="noopener noreferrer"
                  className="aspect-video bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors">
                  <Play className="w-12 h-12 text-muted-foreground fill-muted-foreground" />
                </a>
              )}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  {subject && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md text-white"
                      style={{ backgroundColor: subject.color }}>
                      {subject.name}
                    </span>
                  )}
                  {video.duration && (
                    <span className="text-xs text-muted-foreground">⏱ {video.duration}</span>
                  )}
                </div>
                <h3 className="font-bold mb-1">{video.title}</h3>
                {video.channel && (
                  <p className="text-xs text-muted-foreground">📺 {video.channel}</p>
                )}
                {video.description && (
                  <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{video.description}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Youtube className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Nenhum vídeo encontrado</p>
        </div>
      )}
    </div>
  );
}