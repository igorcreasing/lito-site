import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, StickyNote, Highlighter, BookOpen, Lightbulb, AlertTriangle, Sparkles, Star, ArrowRight, GraduationCap, X, Clock } from 'lucide-react';
import LessonReader from '@/components/lesson/LessonReader';
import Breadcrumbs from '@/components/Breadcrumbs';
import HighlightableText from '@/components/HighlightableText';
import InlineMiniQuestion from '@/components/InlineMiniQuestion';
import NotesPanel from '@/components/NotesPanel';

export default function AprenderConteudo() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [subject, setSubject] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notesOpen, setNotesOpen] = useState(false);
  const [highlights, setHighlights] = useState([]);

  useEffect(() => {
    const stored = localStorage.getItem(`aprender_hl_${topicId}`);
    if (stored) setHighlights(JSON.parse(stored));
  }, [topicId]);

  useEffect(() => {
    (async () => {
      try {
        const t = await base44.entities.Topic.get(topicId);
        setTopic(t);
        if (t.subject_id) {
          const s = await base44.entities.Subject.get(t.subject_id);
          setSubject(s);
        }
        if (!t.long_content_url) {
          const qs = await base44.entities.Question.filter({ topic_id: topicId }, { sort: '-created_date', limit: 3 });
          setQuestions(qs.items);
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [topicId]);

  const addHighlight = (text) => {
    if (!text || highlights.includes(text)) return;
    const updated = [...highlights, text];
    setHighlights(updated);
    localStorage.setItem(`aprender_hl_${topicId}`, JSON.stringify(updated));
  };

  const removeHighlight = (text) => {
    const updated = highlights.filter(h => h !== text);
    setHighlights(updated);
    localStorage.setItem(`aprender_hl_${topicId}`, JSON.stringify(updated));
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;
  if (!topic) return <div className="text-center py-20 text-muted-foreground">Conteúdo não encontrado</div>;

  if (topic.long_content_url) {
    return (
      <>
        <LessonReader topic={topic} header={
          <>
            <Breadcrumbs items={[{ label: 'Aprender', to: '/aprender' }, subject ? { label: subject.name, to: '/aprender' } : null, { label: topic.title }].filter(Boolean)} />
            <button onClick={() => navigate('/aprender')} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3" data-no-print>
              <ChevronLeft className="w-4 h-4" /> Voltar para {subject?.name || 'Aprender'}
            </button>
            <div className="bg-card border-2 border-border rounded-2xl p-5 md:p-6 mb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h1 className="font-heading text-2xl md:text-3xl font-extrabold mb-2">{topic.title}</h1>
                  {topic.description && <p className="text-muted-foreground leading-relaxed">{topic.description}</p>}
                  <div className="flex flex-wrap gap-2 mt-3 text-xs">
                    {topic.study_time && <span className="px-2.5 py-1 rounded-lg bg-muted font-bold flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {topic.study_time}</span>}
                    {topic.prerequisites && <span className="px-2.5 py-1 rounded-lg bg-muted">Pré-requisito: {topic.prerequisites}</span>}
                  </div>
                </div>
                <button onClick={() => setNotesOpen(true)} data-no-print className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/10 text-primary font-bold text-sm hover:bg-primary/20 transition-colors">
                  <StickyNote className="w-4 h-4" /> Anotar
                </button>
              </div>
            </div>
          </>
        } />
        <NotesPanel open={notesOpen} onClose={() => setNotesOpen(false)} topicId={topicId} />
      </>
    );
  }

  const sections = [
    { id: 'summary', icon: BookOpen, title: 'Resumo', text: topic.summary },
    { id: 'deep_theory', icon: BookOpen, title: 'Teoria aprofundada', text: topic.deep_theory },
    { id: 'examples', icon: Lightbulb, title: 'Exemplos resolvidos', text: topic.examples },
    { id: 'common_mistakes', icon: AlertTriangle, title: 'Erros mais comuns', text: topic.common_mistakes, accent: 'orange' },
    { id: 'curiosities', icon: Sparkles, title: 'Curiosidades', text: topic.curiosities, accent: 'purple' },
    { id: 'review_summary', icon: Star, title: 'Mini revisão', text: topic.review_summary },
  ].filter(s => s.text);

  const inlineQs = questions.slice(0, 3);
  const items = [];
  sections.forEach((s, i) => {
    items.push({ type: 'section', ...s });
    const slotIdx = Math.floor(i / 2);
    if (i % 2 === 1 && slotIdx < inlineQs.length) {
      items.push({ type: 'question', q: inlineQs[slotIdx], key: `q${slotIdx}` });
    }
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 relative">
      <Breadcrumbs items={[
        { label: 'Aprender', to: '/aprender' },
        subject ? { label: subject.name, to: '/aprender' } : null,
        { label: topic.title }
      ].filter(Boolean)} />

      <button onClick={() => navigate('/aprender')} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3">
        <ChevronLeft className="w-4 h-4" /> Voltar para {subject?.name || 'Aprender'}
      </button>

      <div className="bg-card border-2 border-border rounded-2xl p-5 md:p-6 mb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="font-heading text-2xl md:text-3xl font-extrabold mb-2">{topic.title}</h1>
            {topic.description && <p className="text-muted-foreground">{topic.description}</p>}
          </div>
          <button onClick={() => setNotesOpen(true)} className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/10 text-primary font-bold text-sm hover:bg-primary/20 transition-colors">
            <StickyNote className="w-4 h-4" /> Anotar
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2 bg-yellow-400/10 text-yellow-700 dark:text-yellow-500 px-4 py-2.5 rounded-xl text-sm mb-4 border border-yellow-400/30">
        <Highlighter className="w-4 h-4 shrink-0 mt-0.5" />
        <span className="font-medium">Selecione qualquer trecho do texto para grifar com o marca-texto.</span>
      </div>

      {highlights.length > 0 && (
        <div className="bg-card border-2 border-yellow-400/30 rounded-2xl p-4 mb-4">
          <p className="text-xs font-bold uppercase text-muted-foreground mb-2">Trechos grifados ({highlights.length})</p>
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {highlights.map((h, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <span className="flex-1 line-clamp-2 bg-yellow-200/40 dark:bg-yellow-500/20 px-1.5 rounded">{h}</span>
                <button onClick={() => removeHighlight(h)} className="text-muted-foreground hover:text-destructive shrink-0" aria-label="Remover grifo">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {items.map((item) => {
          if (item.type === 'question') return <InlineMiniQuestion key={item.key} question={item.q} />;
          return <SectionCard key={item.id} icon={item.icon} title={item.title} text={item.text} accent={item.accent} highlights={highlights} onHighlight={addHighlight} />;
        })}

        {sections.length === 0 && (
          <div className="bg-card border-2 border-dashed border-border rounded-2xl p-8 text-center">
            <p className="text-muted-foreground">O conteúdo aprofundado deste assunto ainda está sendo preparado. Volte em breve!</p>
          </div>
        )}
      </div>

      <div className="sticky bottom-4 md:bottom-2 mt-8 z-30">
        <Link to={`/trilhas/${topic.subject_id}/${topic.id}`}
          className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_4px_0_hsl(88_50%_30%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(88_50%_30%)] transition-all">
          <GraduationCap className="w-5 h-5" /> Continuar para a trilha <ArrowRight className="w-5 h-5" />
        </Link>
      </div>

      <NotesPanel open={notesOpen} onClose={() => setNotesOpen(false)} topicId={topicId} />
    </div>
  );
}

function SectionCard({ icon: Icon, title, text, accent, highlights, onHighlight }) {
  const colorMap = { orange: 'border-orange-500/30 bg-orange-500/5', purple: 'border-purple-500/30 bg-purple-500/5' };
  const iconColorMap = { orange: 'text-orange-500', purple: 'text-purple-500' };
  return (
    <div className={`bg-card border-2 ${colorMap[accent] || 'border-border'} rounded-2xl p-5 md:p-6`}>
      <h2 className="font-bold flex items-center gap-2 mb-3">
        <Icon className={`w-5 h-5 ${iconColorMap[accent] || 'text-primary'}`} /> {title}
      </h2>
      <HighlightableText text={text} highlights={highlights} onHighlight={onHighlight} />
    </div>
  );
}