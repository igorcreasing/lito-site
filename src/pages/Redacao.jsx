import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Pen, ArrowRight, BookOpen, Award, Clock, Sparkles } from 'lucide-react';
import PageHeader from '@/components/ds/PageHeader';
import StatCard from '@/components/ds/StatCard';
import SectionHeader from '@/components/ds/SectionHeader';
import EmptyState from '@/components/ds/EmptyState';
import Loader from '@/components/ds/Loader';
import ThemeCard from '@/components/redacao/ThemeCard';

const axisColors = {
  'Educação': '#1CB0F6', 'Saúde': '#FF4B4B', 'Tecnologia': '#CE82FF', 'Meio ambiente': '#58CC02',
  'Direitos humanos': '#FF9600', 'Trabalho': '#1CB0F6', 'Cultura': '#CE82FF', 'Desigualdade': '#FF4B4B',
  'Segurança': '#FF9600', 'Cidadania': '#58CC02', 'Comunicação': '#1CB0F6', 'Ciência': '#58CC02',
  'Urbanização': '#FF9600', 'Povos tradicionais': '#CE82FF', 'Inclusão': '#FF4B4B', 'Democracia': '#1CB0F6'
};

export default function Redacao() {
  const [themes, setThemes] = useState([]);
  const [essays, setEssays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        const [t, e] = await Promise.all([
          base44.entities.EssayTheme.list('order', 50),
          base44.entities.Essay.filter({ created_by_id: u.id })
        ]);
        setThemes(t);
        setEssays(e);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Loader label="Carregando redações..." />;

  const reviewed = essays.filter(e => e.status === 'reviewed');
  const avgScore = reviewed.length > 0 ? Math.round(reviewed.reduce((s, e) => s + (e.estimated_score || 0), 0) / reviewed.length) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <PageHeader icon={Pen} eyebrow="Redação" title="Escreva, analise e evolua" subtitle="Receba análise pelas 5 competências do ENEM e melhore a cada versão." />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        <StatCard icon={Pen} label="Redações escritas" value={essays.length} tone="primary" />
        <StatCard icon={Award} label="Analisadas" value={reviewed.length} tone="success" />
        <StatCard icon={Sparkles} label="Nota estimada média" value={avgScore || '—'} tone="warning" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 order-2 lg:order-1">
          <SectionHeader title="Banco de temas" icon={BookOpen} />
          <p className="text-sm text-muted-foreground -mt-2 mb-4">Escolha um tema para começar uma nova redação.</p>
          {themes.length === 0 ? (
            <EmptyState icon={BookOpen} title="Nenhum tema disponível ainda" description="Os temas aparecerão aqui assim que forem publicados." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {themes.map(t => <ThemeCard key={t.id} theme={t} color={axisColors[t.axis] || '#888'} />)}
            </div>
          )}
        </section>

        <aside className="order-1 lg:order-2">
          <SectionHeader title="Suas redações" icon={Clock} />
          {essays.length === 0 ? (
            <EmptyState icon={Pen} title="Nenhuma redação ainda" description="Escolha um tema ao lado e escreva sua primeira redação." />
          ) : (
            <div className="lito-card p-2 space-y-1">
              {essays.slice().reverse().map(e => (
                <Link key={e.id} to={`/redacao/${e.theme_id}`} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-secondary transition-colors group">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0"><Pen className="w-4 h-4" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate">{e.theme_title || 'Tema'}</p>
                    <p className="text-xs text-muted-foreground">{e.word_count || 0} palavras</p>
                  </div>
                  {e.status === 'reviewed'
                    ? <span className="lito-chip bg-success/10 text-success">{e.estimated_score}</span>
                    : <span className="lito-chip bg-muted text-muted-foreground">Rascunho</span>}
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}