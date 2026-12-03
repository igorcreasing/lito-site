import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Flag, CheckCircle2, Loader2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { logApi } from '@/lib/logV2';
import { useStats } from '@/components/StatsProvider';
import LogQuestionView from '@/components/logv2/LogQuestionView';

// Fluxo: escolher alternativa → confirmar (corrigida e gravada no servidor) → ver explicação → próxima.
export default function LogAttemptRunner({ subjectId, topicId, level }) {
  const navigate = useNavigate();
  const { addStudySession } = useStats();
  const [attempt, setAttempt] = useState(null);
  const [choice, setChoice] = useState({});
  const [feedback, setFeedback] = useState({});
  const [idx, setIdx] = useState(0);
  const [error, setError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const finishingRef = useRef(false);
  const back = `/trilhas/${subjectId}/${topicId}`;

  useEffect(() => {
    logApi.start(topicId, level).then(r => {
      const a = r.attempt;
      setChoice(Object.fromEntries(a.questions.map(q => [q.position, q.answer])));
      setFeedback(Object.fromEntries(a.questions.filter(q => q.feedback).map(q => [q.position, q.feedback])));
      const first = a.questions.findIndex(q => !q.feedback);
      setIdx(first >= 0 ? first : a.questions.length - 1);
      setAttempt(a);
    }).catch(e => setError(e?.response?.status === 403 ? 'Este nível ainda está bloqueado. Atinja 75% no nível anterior para liberar.' : 'Não foi possível carregar a tentativa. Verifique sua conexão e tente novamente.'));
  }, [topicId, level]);

  const confirm = async () => {
    const pos = attempt.questions[idx].position;
    setChecking(true);
    try {
      const r = await logApi.check(attempt.id, pos, choice[pos]);
      setFeedback(f => ({ ...f, [pos]: r.feedback }));
    } catch { setError('Não foi possível confirmar a resposta. Verifique sua conexão e tente novamente.'); }
    setChecking(false);
  };

  const pendingCount = attempt ? attempt.questions.filter(q => !feedback[q.position]).length : 0;

  const finish = async () => {
    if (finishingRef.current) return;
    finishingRef.current = true; setFinishing(true); setConfirmOpen(false);
    try {
      const f = await logApi.finish(attempt.id, []);
      if (!f.already) {
        const r = await logApi.result(attempt.id);
        await addStudySession({ xp: r.correct * 10, correct: r.correct, total: r.total });
      }
      navigate(`/trilhas/${subjectId}/${topicId}/resultado?a=${attempt.id}`);
    } catch {
      setError('Não conseguimos finalizar agora. Suas respostas confirmadas estão salvas — tente novamente.');
      finishingRef.current = false; setFinishing(false);
    }
  };

  if (error) return (
    <div className="max-w-2xl mx-auto px-4 py-10 text-center">
      <p className="text-muted-foreground mb-4">{error}</p>
      <button onClick={() => navigate(back)} className="text-primary font-bold">← Voltar para a trilha</button>
    </div>
  );
  if (!attempt) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  const q = attempt.questions[idx];
  const total = attempt.questions.length;
  const done = total - pendingCount;
  const fb = feedback[q.position];
  const isLast = idx === total - 1;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => navigate(back)} className="text-muted-foreground hover:text-foreground" aria-label="Sair (sua tentativa fica salva)"><ChevronLeft className="w-5 h-5" /></button>
        <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden" role="progressbar" aria-valuenow={done} aria-valuemax={total}>
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <span className="text-xs font-bold text-muted-foreground">{done}/{total}</span>
      </div>
      <p className="text-xs text-muted-foreground mb-4">Nível {level} · Tentativa {attempt.attempt_number}</p>

      <div className="flex flex-wrap gap-1.5 mb-5" aria-label="Ir para a questão">
        {attempt.questions.map((qq, i) => {
          const f = feedback[qq.position];
          const color = f ? (f.correct ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive') : 'bg-muted text-muted-foreground';
          return <button key={qq.position} onClick={() => setIdx(i)} className={`w-9 h-9 rounded-lg text-sm font-bold border-2 ${i === idx ? 'border-primary' : 'border-transparent'} ${color}`}>{i + 1}</button>;
        })}
      </div>

      <LogQuestionView question={q} index={idx} total={total} answer={choice[q.position] ?? null} feedback={fb}
        onSelect={(v) => setChoice(c => ({ ...c, [q.position]: v }))} />

      <div className="flex gap-2 mt-6">
        <button onClick={() => setIdx(i => i - 1)} disabled={idx === 0} className="px-4 py-3.5 rounded-2xl border-2 border-border font-bold disabled:opacity-40 flex items-center gap-1"><ChevronLeft className="w-5 h-5" /> Anterior</button>
        {!fb ? (
          <button onClick={confirm} disabled={checking || choice[q.position] === null || choice[q.position] === undefined} className="flex-1 lito-btn-primary py-3.5">
            {checking ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />} Confirmar resposta
          </button>
        ) : !isLast ? (
          <button onClick={() => setIdx(i => i + 1)} className="flex-1 lito-btn-primary py-3.5">Próxima <ChevronRight className="w-5 h-5" /></button>
        ) : (
          <button onClick={() => (pendingCount > 0 ? setConfirmOpen(true) : finish())} disabled={finishing} className="flex-1 lito-btn-primary py-3.5">
            <Flag className="w-5 h-5" /> {finishing ? 'Finalizando…' : 'Ver resultado'}
          </button>
        )}
      </div>
      {!isLast && (
        <button onClick={() => (pendingCount > 0 ? setConfirmOpen(true) : finish())} disabled={finishing} className="w-full mt-2 py-3 rounded-2xl text-sm font-bold text-muted-foreground hover:bg-muted disabled:opacity-50">
          {finishing ? 'Finalizando…' : 'Finalizar tentativa'}
        </button>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Finalizar tentativa?</AlertDialogTitle>
            <AlertDialogDescription>Faltam {pendingCount} {pendingCount === 1 ? 'questão' : 'questões'} sem resposta confirmada; {pendingCount === 1 ? 'ela contará' : 'elas contarão'} como erro. Finalizar mesmo assim?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar e responder</AlertDialogCancel>
            <AlertDialogAction onClick={finish}>Finalizar mesmo assim</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}