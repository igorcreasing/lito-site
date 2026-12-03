import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useNavigate } from 'react-router-dom';
import { BookX, Check, RotateCcw, NotebookPen, ChevronDown, ChevronUp, X as XIcon } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { ERROR_REASON_OPTIONS, errorReasonLabel, errorReasonEmoji, buildErrorProfile } from '@/lib/learningEngine';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function CadernoErros() {
  const [attempts, setAttempts] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingId, setSavingId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        const [allAttempts, allTopics, allSubjects] = await Promise.all([
          base44.entities.QuestionAttempt.filter({ created_by_id: u.id }),
          base44.entities.Topic.list('order', 500),
          base44.entities.Subject.list('order', 100),
        ]);
        const wrongAll = allAttempts
          .filter(a => a.correct === false && !a.reviewed)
          .sort((a, b) => (b.attempt_date || '').localeCompare(a.attempt_date || ''));

        // Busca apenas as questões que aparecem nas tentativas erradas (antes só as 500 mais recentes
        // eram carregadas, e as demais apareciam como "questão removida do banco").
        const ids = [...new Set(wrongAll.map(a => a.question_id).filter(Boolean))];
        const found = [];
        for (let i = 0; i < ids.length; i += 80) {
          const chunk = ids.slice(i, i + 80);
          const res = await base44.entities.Question.filter({ id: { $in: chunk } });
          found.push(...(Array.isArray(res) ? res : (res?.items || [])));
        }
        
        // Questões que realmente não existem mais não podem ser resolvidas: não entram no caderno.
        // Mostra SEMPRE os erros. Se a questão não existir mais no banco, o cartão mostra um aviso, mas o erro continua na lista.
        const wrong = wrongAll;
        setAttempts(wrong);
        setQuestions(found);
        setTopics(allTopics);
        setSubjects(allSubjects);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const questionById = useMemo(() => Object.fromEntries(questions.map(q => [q.id, q])), [questions]);
  const topicById = useMemo(() => Object.fromEntries(topics.map(t => [t.id, t])), [topics]);
  const subjectById = useMemo(() => Object.fromEntries(subjects.map(s => [s.id, s])), [subjects]);

  const infoFor = (a) => {
    // 1º a questão atual do banco; 2º a "foto" salva junto do erro (nunca depende de a questão existir).
    const q = questionById[a.question_id] || a.question_snapshot || null;
    const tid = (q && q.topic_id) || a.topic_id;
    const topic = tid ? topicById[tid] : null;
    const subject = topic ? subjectById[topic.subject_id] : null;
    return { q, topic, subject };
  };

  const profile = useMemo(() => buildErrorProfile({ attempts }), [attempts]);

  const saveNote = async (attemptId, note) => {
    setSavingId(attemptId);
    try {
      await base44.entities.QuestionAttempt.update(attemptId, { personal_note: note });
      setAttempts(prev => prev.map(a => a.id === attemptId ? { ...a, personal_note: note } : a));
      setNoteDraft('');
    } catch (e) { console.error(e); }
    setSavingId(null);
  };

  const markMastered = async (attemptId) => {
    setSavingId(attemptId);
    try {
      await base44.entities.QuestionAttempt.update(attemptId, { reviewed: true });
      setAttempts(prev => prev.filter(a => a.id !== attemptId));
      setExpandedId(null);
    } catch (e) { console.error(e); }
    setSavingId(null);
  };

  // Um único botão: abre o assunto da questão na trilha para treinar questões desse tema.
  const retry = (attempt) => {
    const { topic, subject } = infoFor(attempt);
    const subjectId = subject?.id || topic?.subject_id || attempt.subject_id;
    if (topic && subjectId) navigate(`/trilhas/${subjectId}/${topic.id}`);
    else navigate('/aprender');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Caderno de Erros', to: '/caderno-de-erros' }]} />

      <div className="flex items-center gap-2 mb-1">
        <BookX className="w-7 h-7 text-primary" />
        <h1 className="font-heading text-2xl md:text-3xl font-extrabold">Caderno de Erros</h1>
      </div>
      <p className="text-muted-foreground mb-1">Suas questões erradas reunidas automaticamente.</p>
      <p className="text-sm text-muted-foreground">Quanto mais você categoriza e anota, mais assertivas ficam suas recomendações.</p>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>
      ) : attempts.length === 0 ? (
        <div className="bg-card border-2 border-dashed border-border rounded-2xl p-8 text-center mt-6">
          <Check className="w-10 h-10 text-emerald-500/50 mx-auto mb-3" />
          <p className="font-bold mb-1">Você está sem erros registrados 🎉</p>
          <p className="text-sm text-muted-foreground mb-4">Conforme você errar questões na trilha, elas aparecem aqui automaticamente — já com o motivo que você categorizou e o seu padrão de erro.</p>
          <Link to="/aprender" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-[0_3px_0_hsl(244_70%_52%)] active:translate-y-0.5">
            Ir para as trilhas <ChevronDown className="w-4 h-4 rotate-[-90deg]" />
          </Link>
        </div>
      ) : (
        <>
          {profile.items.length > 0 && (
            <div className="bg-card border-2 border-violet-300/30 rounded-2xl p-5 mt-5 mb-4">
              <p className="text-[11px] font-bold uppercase text-muted-foreground mb-3">Seu perfil de erros</p>
              <div className="space-y-3">
                {profile.items.map(item => (
                  <div key={item.id} className="flex items-center gap-3">
                    <span className="text-lg shrink-0">{item.emoji}</span>
                    <span className="text-sm font-medium flex-1">{item.label}</span>
                    <div className="flex-1 max-w-[180px] h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-violet-500" style={{ width: `${item.pct}%` }} />
                    </div>
                    <span className="text-xs font-bold text-muted-foreground w-12 text-right">{item.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 mt-5">
            {attempts.map(a => {
              const { q, topic, subject } = infoFor(a);
              const expansion = expandedId === a.id;
              return (
                <div key={a.id} className="bg-card border-2 border-border rounded-2xl">
                  <button
                    onClick={() => { setExpandedId(expansion ? null : a.id); setNoteDraft(a.personal_note || ''); }}
                    className="w-full text-left p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                        <XIcon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm line-clamp-2">{(q && q.statement) || 'Enunciado não carregado'}</p>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap text-xs text-muted-foreground">
                          {subject && (
                            <span className="px-2 py-0.5 rounded-md font-bold" style={{ backgroundColor: subject.color + '20', color: subject.color }}>
                              {subject.name}
                            </span>
                          )}
                          {topic && <span className="font-bold text-foreground">· {topic.title}</span>}
                          <span>· {a.attempt_date || '—'}</span>
                          {a.error_reason && (
                            <span className="flex items-center gap-1 ml-auto text-violet-600 font-bold">
                              {errorReasonEmoji(a.error_reason)} {errorReasonLabel(a.error_reason)}
                            </span>
                          )}
                        </div>
                      </div>
                      {expansion ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
                    </div>
                  </button>

                  {expansion && (
                    <div className="px-4 pb-4 pt-1 border-t border-border space-y-3">
                      {q && (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30">
                              <p className="text-[11px] font-bold uppercase text-red-500 mb-1">Sua resposta (errada)</p>
                              <p className="text-sm">{q.options?.[a.selected_index] || '—'}</p>
                            </div>
                            <div className="p-2.5 rounded-xl bg-green-500/10 border border-green-500/30">
                              <p className="text-[11px] font-bold uppercase text-green-500 mb-1">Resposta correta</p>
                              <p className="text-sm">{q.options?.[q.correct_index] || '—'}</p>
                            </div>
                          </div>
                          {q.explanation && (
                            <div className="p-3 rounded-xl bg-muted/40 border border-border">
                              <p className="text-[11px] font-bold uppercase text-muted-foreground mb-1">Explicação</p>
                              <p className="text-sm text-muted-foreground leading-relaxed">{q.explanation}</p>
                            </div>
                          )}
                        </>
                      )}

                      {a.personal_note && !noteDraft && (
                        <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
                          <p className="text-[11px] font-bold uppercase text-primary mb-1 flex items-center gap-1"><NotebookPen className="w-3.5 h-3.5" /> Sua anotação</p>
                          <p className="text-sm">{a.personal_note}</p>
                        </div>
                      )}

                      <div>
                        <p className="text-[11px] font-bold uppercase text-muted-foreground mb-1.5 flex items-center gap-1"><NotebookPen className="w-3.5 h-3.5" /> {a.personal_note ? 'Atualizar anotação' : 'Adicionar anotação'}</p>
                        <textarea
                          value={noteDraft}
                          onChange={e => setNoteDraft(e.target.value)}
                          placeholder="Anote o que travou nesta questão, qual parte do raciocínio você perdeu..."
                          className="w-full p-3 rounded-xl border-2 border-border bg-background text-sm focus:border-primary outline-none min-h-[80px]"
                        />
                        <div className="flex justify-end mt-2">
                          <button onClick={() => saveNote(a.id, noteDraft)} disabled={savingId === a.id || !noteDraft.trim()}
                            className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold disabled:opacity-50 flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5" /> Salvar anotação
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <button onClick={() => retry(a)} className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border-2 border-border text-xs font-bold hover:bg-muted transition-colors">
                          <RotateCcw className="w-3.5 h-3.5" /> Praticar este assunto
                        </button>
                        <button onClick={() => markMastered(a.id)} disabled={savingId === a.id}
                          className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border-2 border-emerald-500/30 text-xs font-bold text-emerald-600 hover:bg-emerald-500/5 disabled:opacity-50 transition-colors">
                          <Check className="w-3.5 h-3.5" /> Dominado
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}