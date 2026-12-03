import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, Sparkles, Clock, FileText, Check, AlertCircle, ListChecks } from 'lucide-react';
import { reconcileAchievements } from '@/lib/achievementSync';

export default function EssayEditor() {
  const { themeId } = useParams();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(null);
  const [existing, setExisting] = useState(null);
  const [content, setContent] = useState('');
  const [thesis, setThesis] = useState('');
  const [argument1, setArgument1] = useState('');
  const [argument2, setArgument2] = useState('');
  const [intervention, setIntervention] = useState('');
  const [showPlan, setShowPlan] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timer, setTimer] = useState(0);
  const [timerOn, setTimerOn] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const t = await base44.entities.EssayTheme.get(themeId);
        setTheme(t);
        const u = await base44.auth.me();
        const drafts = await base44.entities.Essay.filter({ theme_id: themeId, created_by_id: u.id });
        if (drafts.length > 0) {
          const d = drafts[drafts.length - 1];
          setExisting(d);
          setContent(d.content || '');
          setThesis(d.thesis || '');
          setArgument1(d.argument_1 || '');
          setArgument2(d.argument_2 || '');
          setIntervention(d.intervention || '');
          if (d.status === 'reviewed' && d.feedback) {
            try { setFeedback(JSON.parse(d.feedback)); } catch (e) {}
          }
        }
      } catch (e) { setError(e.message); }
      finally { setLoading(false); }
    })();
  }, [themeId]);

  useEffect(() => {
    if (!timerOn) return;
    const id = setInterval(() => setTimer(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [timerOn]);

  const wordCount = useMemo(() => content.trim() ? content.trim().split(/\s+/).length : 0, [content]);
  const lineEst = useMemo(() => Math.ceil(content.length / 60), [content]);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;
  if (!theme) return <div className="text-center py-20 text-muted-foreground">Tema não encontrado</div>;

  const save = async (status) => {
    setSaving(true); setError(null);
    try {
      const data = { theme_id: themeId, theme_title: theme.title, content, thesis, argument_1: argument1, argument_2: argument2, intervention, word_count: wordCount, status };
      if (existing) await base44.entities.Essay.update(existing.id, data);
      else {
        const created = await base44.entities.Essay.create(data);
        setExisting(created);
      }
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const analyze = async () => {
    if (wordCount < 80) { setError('Escreva ao menos ~80 palavras antes de solicitar a análise.'); return; }
    setAnalyzing(true); setError(null); setFeedback(null);
    try {
      await save('submitted');
      await reconcileAchievements();
      const response = await base44.functions.invoke('essayFeedback', { essayContent: content, themeTitle: theme.title });
      const result = response.data || response;
      if (result.error) throw new Error(result.error);
      setFeedback(result);
      // persist feedback
      if (existing) await base44.entities.Essay.update(existing.id, {
        status: 'reviewed',
        feedback: JSON.stringify(result),
        estimated_score: result.total_estimate || 0
      });
    } catch (e) { setError(e.message || 'Falha ao analisar a redação. Tente novamente.'); }
    finally { setAnalyzing(false); }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 md:py-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <button onClick={() => navigate('/redacao')} className="flex items-center gap-1 text-muted-foreground hover:text-foreground"><ChevronLeft className="w-5 h-5" /> Redação</button>
        <button onClick={() => setTimerOn(t => !t)} className="flex items-center gap-1.5 text-sm font-bold bg-muted px-3 py-1.5 rounded-xl hover:bg-muted/80">
          <Clock className="w-4 h-4" /> {Math.floor(timer/60)}:{String(timer%60).padStart(2,'0')}
        </button>
      </div>

      {/* Theme card */}
      <div className="bg-card border-2 border-border rounded-2xl p-5 mb-4">
        <div className="flex items-center gap-2 mb-2">
          {theme.axis && <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary">{theme.axis}</span>}
        </div>
        <h1 className="font-heading font-extrabold text-xl mb-2">{theme.title}</h1>
        {theme.description && <p className="text-sm text-muted-foreground mb-3">{theme.description}</p>}
        {theme.motivational_texts && (
          <details className="text-sm">
            <summary className="cursor-pointer font-bold text-primary flex items-center gap-1"><FileText className="w-4 h-4" /> Textos motivadores</summary>
            <div className="mt-2 p-3 bg-muted/40 rounded-xl text-muted-foreground italic whitespace-pre-wrap border-l-4 border-primary/30">{theme.motivational_texts}</div>
          </details>
        )}
        {theme.recommended_repertoire && (
          <details className="text-sm mt-2">
            <summary className="cursor-pointer font-bold text-primary flex items-center gap-1"><Sparkles className="w-4 h-4" /> Repertórios recomendados</summary>
            <p className="mt-2 p-3 bg-muted/40 rounded-xl text-muted-foreground">{theme.recommended_repertoire}</p>
          </details>
        )}
      </div>

      {/* Plan */}
      <details open={showPlan} className="mb-4 bg-card border-2 border-border rounded-2xl">
        <summary className="cursor-pointer p-4 font-bold flex items-center gap-2"><ListChecks className="w-5 h-5 text-primary" /> Planejamento (opcional)</summary>
        <div className="px-4 pb-4 space-y-2">
          <PlanField label="Sua tese (posição)" value={thesis} onChange={setThesis} placeholder="Ex: A delegação de funções públicas a entes privados, embora necessária, demanda maior fiscalização estatal." />
          <PlanField label="Argumento 1" value={argument1} onChange={setArgument1} placeholder="Seu primeiro argumento com repertório." />
          <PlanField label="Argumento 2" value={argument2} onChange={setArgument2} placeholder="Seu segundo argumento." />
          <PlanField label="Proposta de intervenção" value={intervention} onChange={setIntervention} placeholder="Agente + ação + meio + finalidade + detalhamento." />
        </div>
      </details>

      {/* Editor */}
      <div className="bg-card border-2 border-border rounded-2xl p-4 mb-4">
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Escreva sua redação aqui..."
          className="w-full min-h-[280px] bg-transparent outline-none resize-y font-body text-base leading-relaxed"
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
          <span>{wordCount} palavras · ~{lineEst} linhas</span>
          <span>CONTAGEM APROXIMADA · não oficial</span>
        </div>
      </div>

      {error && <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 text-red-500 text-sm mb-3"><AlertCircle className="w-4 h-4 shrink-0" /> {error}</div>}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <button onClick={() => save('draft')} disabled={saving} className="flex-1 border-2 border-border font-bold py-3.5 rounded-2xl hover:bg-muted transition-all flex items-center justify-center gap-2">
          <Save className="w-5 h-5" /> Salvar rascunho
        </button>
        <button onClick={analyze} disabled={analyzing} className="flex-1 bg-primary text-primary-foreground font-bold py-3.5 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all flex items-center justify-center gap-2 disabled:opacity-60">
          {analyzing ? <><div className="w-4 h-4 border-2 border-primary-foreground/40 border-t-primary-foreground rounded-full animate-spin" /> Analisando...</> : <><Sparkles className="w-5 h-5" /> Analisar com IA</>}
        </button>
      </div>

      {/* Feedback */}
      {feedback && (
        <div className="space-y-4">
          <div className="bg-card border-2 border-primary/40 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-heading font-extrabold text-lg flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary" /> Análise da redação</h2>
              <span className="text-2xl font-extrabold text-primary">{feedback.total_estimate ?? '—'}</span>
            </div>
            <p className="text-xs text-muted-foreground mb-4">Nota estimada (não oficial). Pode conter variações em relação a um corretor humano.</p>
            <div className="space-y-3">
              {(feedback.competency_scores || []).map((c, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold">{c.label || `Competência ${i+1}`}</span>
                    <span className="text-sm font-extrabold" style={{ color: c.color || '#58CC02' }}>{c.score}/200</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden mb-1">
                    <div className="h-full rounded-full" style={{ width: `${(c.score/200)*100}%`, backgroundColor: c.color || '#58CC02' }} />
                  </div>
                  {c.comment && <p className="text-xs text-muted-foreground">{c.comment}</p>}
                </div>
              ))}
            </div>
            {feedback.general_feedback && (
              <div className="mt-4 p-3 bg-muted/40 rounded-xl text-sm"><p className="font-bold mb-1">Feedback geral</p><p className="text-muted-foreground">{feedback.general_feedback}</p></div>
            )}
          </div>

          {(feedback.strengths?.length > 0) && (
            <div className="bg-green-500/5 border-2 border-green-500/30 rounded-2xl p-4">
              <h3 className="font-bold text-green-600 mb-2 flex items-center gap-1"><Check className="w-4 h-4" /> Pontos fortes</h3>
              <ul className="space-y-1 text-sm text-muted-foreground">{feedback.strengths.map((s,i) => <li key={i} className="flex gap-2"><span className="text-green-500">•</span>{s}</li>)}</ul>
            </div>
          )}

          {(feedback.issues?.length > 0) && (
            <div className="bg-card border-2 border-border rounded-2xl p-4">
              <h3 className="font-bold mb-3 flex items-center gap-1"><AlertCircle className="w-4 h-4 text-orange-500" /> Pontos para melhorar</h3>
              <div className="space-y-3">
                {feedback.issues.map((issue, i) => (
                  <div key={i} className="p-3 rounded-xl bg-muted/40">
                    <span className="text-xs font-bold uppercase text-orange-500">{issue.type}</span>
                    {issue.excerpt && <p className="text-sm italic mt-1 text-muted-foreground">"{issue.excerpt}"</p>}
                    {issue.problem && <p className="text-sm mt-1.5"><span className="font-bold">Problema:</span> {issue.problem}</p>}
                    {issue.suggestion && <p className="text-sm mt-1 text-primary"><span className="font-bold">Sugestão:</span> {issue.suggestion}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PlanField({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="text-xs font-bold text-muted-foreground uppercase">{label}</label>
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full mt-1 p-2.5 rounded-xl border-2 border-border bg-background text-sm resize-y min-h-[60px] outline-none focus:border-primary" />
    </div>
  );
}