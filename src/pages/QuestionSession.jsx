import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, Check, X, Clock, Zap, ArrowRight, Flag } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { useStats } from '@/components/StatsProvider';
import { todayLocal } from '@/lib/dateUtils';
import { ERROR_REASON_OPTIONS, persistLevelResult } from '@/lib/learningEngine';
import { selectSessionQuestions, SESSION_SIZE } from '@/lib/sessionEngine';
import { isLogV2 } from '@/lib/logV2';
import LogAttemptRunner from '@/components/logv2/LogAttemptRunner';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function QuestionSession() {
  const { subjectId, topicId } = useParams();
  const [params] = useSearchParams();
  if (isLogV2(topicId)) {
    const level = parseInt(params.get('level') || '1', 10);
    return <LogAttemptRunner key={level} subjectId={subjectId} topicId={topicId} level={level} />;
  }
  return <LegacyQuestionSession />;
}

function LegacyQuestionSession() {
  const { subjectId, topicId } = useParams();
  const [params] = useSearchParams();
  const level = parseInt(params.get('level') || '1', 10);
  const navigate = useNavigate();
  const { addStudySession } = useStats();
  const [subject, setSubject] = useState(null);
  const [topic, setTopic] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [questionStart, setQuestionStart] = useState(Date.now());
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptsRecord, setAttemptsRecord] = useState([]);
  const [chosenReason, setChosenReason] = useState(null);
  const [wrongTimeSpent, setWrongTimeSpent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionId] = useState(() => `${topicId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    (async () => {
      try {
        const [s, t, allQ] = await Promise.all([
          base44.entities.Subject.get(subjectId),
          base44.entities.Topic.get(topicId),
          base44.entities.Question.filter({ topic_id: topicId }, { limit: 300 }),
        ]);
        setSubject(s);
        setTopic(t);
        const qList = allQ.items || allQ;
        const diffOrder = { facil: 0, medio: 1, dificil: 2 };
        const levelQs = qList.filter(q => (q.level || 1) === level);
        // Adaptive engine: only for levels with a skill-tagged question bank (e.g. Logaritmos).
        // Other trilhas keep the legacy behavior (all questions, fixed order).
        const taggedBank = qList.filter(q => q.level === level && q.skill);
        let sessionQs;
        if (taggedBank.length >= 8) {
          const att = await base44.entities.QuestionAttempt.filter({ topic_id: topicId });
          const attempts = (att.items || att).filter(a => (a.level || 1) === level);
          sessionQs = selectSessionQuestions({ bank: taggedBank, allAttempts: attempts, questions: taggedBank, size: SESSION_SIZE });
        } else {
          sessionQs = levelQs.sort((a, b) => (diffOrder[a.difficulty] || 1) - (diffOrder[b.difficulty] || 1));
        }
        setQuestions(sessionQs);
        setQuestionStart(Date.now());
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [subjectId, topicId]);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;
  if (questions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center">
        <p className="text-muted-foreground mb-4">Nenhuma questão disponível para este assunto ainda.</p>
        <button onClick={() => navigate(`/trilhas/${subjectId}/${topicId}`)} className="text-primary font-bold">← Voltar</button>
      </div>
    );
  }

  const q = questions[currentIdx];
  const isCorrect = confirmed && selected === q.correct_index;
  const isWrong = confirmed && selected !== q.correct_index;
  const progressPct = ((currentIdx + (confirmed ? 1 : 0)) / questions.length) * 100;

  // Guarda uma "foto" da questão junto do erro: assim o Caderno de erros sempre mostra o enunciado,
  // mesmo que a questão seja alterada, trocada ou removida do banco depois.
  const snapshotOf = (x) => ({
    statement: x.statement, supporting_text: x.supporting_text, options: x.options, correct_index: x.correct_index,
    explanation: x.explanation, topic_id: x.topic_id, subject_id: x.subject_id,
  });
  const persistAttempt = async (attempt) => {
    const withSnap = attempt.correct === false ? { ...attempt, question_snapshot: snapshotOf(q) } : attempt;
    try { await base44.entities.QuestionAttempt.create(withSnap); }
    catch (e) {
      console.error(e);
      // Se a coluna ainda não existir no banco, salva sem a foto para não perder o erro.
      try { await base44.entities.QuestionAttempt.create(attempt); } catch (e2) { console.error(e2); }
    }
  };

  const persistWrongAttempt = (reason) => {
    if (!isWrong || wrongTimeSpent === null) return;
    const attempt = {
      question_id: q.id,
      subject_id: q.subject_id || subjectId,
      area: q.area,
      topic_id: topicId,
      selected_index: selected,
      correct: false,
      confidence: 'chutei',
      time_spent: wrongTimeSpent,
      attempt_date: todayLocal(),
      error_reason: reason || null,
      level,
      session_id: sessionId,
    };
    setAttemptsRecord(a => [...a, attempt]);
    persistAttempt(attempt);
  };

  const handleConfirm = () => {
    if (selected === null) return;
    setConfirmed(true);
    const timeSpent = Math.round((Date.now() - questionStart) / 1000);
    const correct = selected === q.correct_index;
    if (correct) {
      setCorrectCount(c => c + 1);
      const attempt = {
        question_id: q.id,
        subject_id: q.subject_id || subjectId,
        area: q.area,
        topic_id: topicId,
        selected_index: selected,
        correct: true,
        confidence: 'certo_certeza',
        time_spent: timeSpent,
        attempt_date: todayLocal(),
        level,
        session_id: sessionId,
      };
      setAttemptsRecord(a => [...a, attempt]);
      persistAttempt(attempt);
      setWrongTimeSpent(null);
    } else {
      // Hold the wrong attempt until the user categorizes (or skips) at Next.
      setWrongTimeSpent(timeSpent);
    }
  };

  const advance = () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx(i => i + 1);
      setSelected(null);
      setConfirmed(false);
      setChosenReason(null);
      setWrongTimeSpent(null);
      setQuestionStart(Date.now());
    } else {
      const accuracy = questions.length > 0 ? correctCount / questions.length : 0;
      addStudySession({ xp: correctCount * 10, correct: correctCount, total: questions.length })
        .then(() => persistLevelResult(base44, { topicId, level, accuracy, correct: correctCount, total: questions.length, sessionId }))
        .then(() => navigate(`/trilhas/${subjectId}/${topicId}/resultado?s=${sessionId}&level=${level}`));
    }
  };

  const handleNext = () => { persistWrongAttempt(chosenReason); advance(); };
  const handleSkip = () => { persistWrongAttempt(null); advance(); };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <Breadcrumbs items={[
        { label: 'Aprender', to: '/trilhas' },
        { label: subject.name, to: `/trilhas/${subjectId}` },
        { label: topic.title, to: `/trilhas/${subjectId}/${topicId}` },
        { label: 'Questões' }
      ]} />

      {/* Progress */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(`/trilhas/${subjectId}/${topicId}`)} className="text-muted-foreground hover:text-foreground shrink-0">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground whitespace-nowrap">
          <Clock className="w-3.5 h-3.5" />
          {confirmed && `${Math.round((Date.now() - questionStart) / 1000)}s`}
        </div>
        <span className="text-sm font-bold text-muted-foreground whitespace-nowrap">{currentIdx + 1}/{questions.length}</span>
      </div>

      {/* Difficulty indicator */}
      <div className="mb-3 flex items-center gap-2">
        <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-muted">{q.difficulty === 'facil' ? 'Básica' : q.difficulty === 'dificil' ? 'Avançada' : 'Intermediária'}</span>
        {q.area && <span className="text-xs text-muted-foreground">{q.area}</span>}
      </div>

      {/* Question */}
      <h2 className="font-heading text-lg md:text-xl font-extrabold mb-4 leading-relaxed">{q.statement}</h2>

      {q.supporting_text && (
        <div className="bg-muted/40 rounded-2xl p-4 mb-4 text-sm text-muted-foreground italic border-l-4 border-primary/30 whitespace-pre-line">
          {q.supporting_text}
        </div>
      )}

      {/* Options */}
      <div className="space-y-2.5 mb-5">
        {q.options.map((opt, i) => {
          const isSel = selected === i;
          const isCorr = i === q.correct_index;
          let style = 'border-border bg-card hover:border-primary/50';
          if (confirmed) {
            if (isCorr) style = 'border-green-500 bg-green-500/10';
            else if (isSel) style = 'border-red-500 bg-red-500/10';
            else style = 'border-border bg-card opacity-50';
          } else if (isSel) {
            style = 'border-primary bg-primary/5';
          }
          return (
            <button key={i} onClick={() => !confirmed && setSelected(i)} disabled={confirmed}
              className={`w-full text-left p-3.5 rounded-2xl border-2 font-medium transition-all flex items-start gap-3 ${style}`}>
              <span className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center font-bold text-sm ${isSel && !confirmed ? 'bg-primary text-primary-foreground' : confirmed && isCorr ? 'bg-green-500 text-white' : confirmed && isSel ? 'bg-red-500 text-white' : 'bg-muted text-muted-foreground'}`}>
                {LETTERS[i]}
              </span>
              <span className="flex-1 pt-0.5">{opt}</span>
              {confirmed && isCorr && <Check className="w-5 h-5 text-green-500 shrink-0" />}
              {confirmed && isSel && !isCorr && <X className="w-5 h-5 text-red-500 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Feedback / Confirm */}
      {confirmed && (
        <div className="space-y-4">
          <div className={`rounded-2xl p-4 ${isCorrect ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
            <div className="flex items-center gap-2 mb-2">
              {isCorrect ? <Check className="w-5 h-5 text-green-500" /> : <X className="w-5 h-5 text-red-500" />}
              <p className="font-bold">{isCorrect ? 'Acertou!' : 'Resposta incorreta'}</p>
              {!isCorrect && <span className="text-sm text-muted-foreground">Correta: {LETTERS[q.correct_index]}</span>}
            </div>
            {q.explanation && <p className="text-sm text-muted-foreground leading-relaxed">{q.explanation}</p>}
            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border/50 text-xs">
              <span className="flex items-center gap-1 text-muted-foreground"><Clock className="w-3.5 h-3.5" /> {Math.round((Date.now() - questionStart) / 1000)}s</span>
              <span className="flex items-center gap-1 text-yellow-500 font-bold"><Zap className="w-3.5 h-3.5" /> +{isCorrect ? 10 : 0} XP</span>
            </div>
          </div>

          {/* Error categorization for wrong answers */}
          {isWrong && (
            <div className="bg-card border-2 border-violet-300/40 rounded-2xl p-4">
              <p className="font-bold text-sm mb-1">O que aconteceu?</p>
              <p className="text-xs text-muted-foreground mb-3">Seu diagnóstico entra no seu Caderno de erros e ajusta suas próximas recomendações.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ERROR_REASON_OPTIONS.map(r => (
                  <button key={r.id} onClick={() => setChosenReason(r.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border-2 text-sm font-medium text-left transition-all ${chosenReason === r.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'}`}>
                    <span className="text-lg shrink-0">{r.emoji}</span>
                    <span className="flex-1">{r.label}</span>
                    {chosenReason === r.id && <Check className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isWrong ? (
            <div className="flex flex-col sm:flex-row gap-2">
              <button onClick={handleNext} disabled={!chosenReason}
                className="flex-1 bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {currentIdx + 1 < questions.length ? 'Próxima questão' : 'Ver relatório'} <ArrowRight className="w-5 h-5" />
              </button>
              <button onClick={handleSkip}
                className="px-4 py-4 rounded-2xl border-2 border-border font-bold text-sm text-muted-foreground hover:bg-muted transition-all">
                Pular
              </button>
            </div>
          ) : (
            <button onClick={handleNext}
              className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all flex items-center justify-center gap-2">
              {currentIdx + 1 < questions.length ? 'Próxima questão' : 'Ver relatório'} <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      )}

      {!confirmed && (
        <button onClick={handleConfirm} disabled={selected === null}
          className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
          <Flag className="w-5 h-5" /> Confirmar resposta
        </button>
      )}
    </div>
  );
}