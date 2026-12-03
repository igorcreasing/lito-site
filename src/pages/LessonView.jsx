import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useParams, useNavigate } from 'react-router-dom';
import { Check, X, ArrowRight, Trophy } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { useStats } from '@/components/StatsProvider';
import { todayLocal } from '@/lib/dateUtils';
import { reconcileAchievements } from '@/lib/achievementSync';

export default function LessonView() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const { addStudySession } = useStats();
  const [lesson, setLesson] = useState(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const l = await base44.entities.Lesson.get(lessonId);
        setLesson(l);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [lessonId]);

  const questions = lesson?.questions || [];

  const handleAnswer = (index) => {
    if (showResult) return;
    setSelectedAnswer(index);
    setShowResult(true);
    if (index === questions[currentQ].correct_index) {
      setCorrectCount(c => c + 1);
    }
  };

  const nextQuestion = async () => {
    if (currentQ + 1 < questions.length) {
      setCurrentQ(c => c + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      const xp = Math.round((correctCount / questions.length) * (lesson.xp_reward || 10));
      setEarnedXp(xp);
      await addStudySession({ xp, correct: correctCount, total: questions.length });

      try {
        const user = await base44.auth.me();
        const existing = await base44.entities.UserProgress.filter({
          lesson_id: lessonId, created_by_id: user.id
        });
        const status = correctCount / questions.length >= 0.6 ? 'completed' : 'in_progress';
        const today = todayLocal();
        if (existing.length > 0) {
          await base44.entities.UserProgress.update(existing[0].id, {
            status, score: correctCount, xp_earned: xp,
            questions_answered: questions.length, correct_answers: correctCount,
            last_studied_date: today
          });
        } else {
          await base44.entities.UserProgress.create({
            lesson_id: lessonId, subject_id: lesson.subject_id,
            status, score: correctCount, xp_earned: xp,
            questions_answered: questions.length, correct_answers: correctCount,
            last_studied_date: today
          });
        }
        // Agora que o progresso foi gravado, confere as conquistas (antes elas eram checadas ANTES e só liberavam na próxima vez).
        await reconcileAchievements().catch(() => {});
      } catch (e) { console.error(e); }

      setFinished(true);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;
  if (!lesson) return <div className="text-center py-20 text-muted-foreground">Lição não encontrada</div>;

  if (finished) {
    return (
      <div className="max-w-md mx-auto px-4 py-10 text-center">
        <div className="w-24 h-24 rounded-full bg-yellow-400/20 flex items-center justify-center mx-auto mb-6">
          <Trophy className="w-12 h-12 text-yellow-500" />
        </div>
        <h2 className="font-heading text-2xl font-extrabold mb-2">Lição concluída! 🎉</h2>
        <p className="text-muted-foreground mb-6">
          Você acertou {correctCount} de {questions.length} questões
        </p>
        <div className="bg-card border-2 border-border rounded-2xl p-6 mb-6 flex justify-around">
          <div>
            <p className="text-2xl font-extrabold text-yellow-500">+{earnedXp}</p>
            <p className="text-xs text-muted-foreground uppercase font-bold">XP</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-primary">
              {Math.round((correctCount / questions.length) * 100)}%
            </p>
            <p className="text-xs text-muted-foreground uppercase font-bold">Acerto</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/')}
          className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all"
        >
          Continuar trilha
        </button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-10 text-center">
        <p className="text-muted-foreground mb-4">Esta lição ainda não tem questões.</p>
        <button onClick={() => navigate('/')} className="text-primary font-bold">← Voltar para trilha</button>
      </div>
    );
  }

  const q = questions[currentQ];
  const progressPct = ((currentQ + (showResult ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: 'Lição' }]} />
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => navigate('/')} className="text-muted-foreground hover:text-foreground" aria-label="Sair da lição">
          <X className="w-6 h-6" />
        </button>
        <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>
        <span className="text-sm font-bold text-muted-foreground whitespace-nowrap">
          {currentQ + 1}/{questions.length}
        </span>
      </div>

      <h2 className="font-heading text-xl md:text-2xl font-extrabold mb-6">{q.question}</h2>

      <div className="space-y-3 mb-6">
        {q.options.map((option, i) => {
          const isSelected = selectedAnswer === i;
          const isCorrect = i === q.correct_index;
          let style = 'border-border bg-card hover:border-primary/50';
          if (showResult) {
            if (isCorrect) style = 'border-green-500 bg-green-500/10';
            else if (isSelected) style = 'border-red-500 bg-red-500/10';
            else style = 'border-border bg-card opacity-50';
          }
          return (
            <button
              key={i}
              onClick={() => handleAnswer(i)}
              disabled={showResult}
              className={`w-full text-left p-4 rounded-2xl border-2 font-medium transition-all ${style}`}
            >
              <div className="flex items-center justify-between">
                <span>{option}</span>
                {showResult && isCorrect && <Check className="w-5 h-5 text-green-500" />}
                {showResult && isSelected && !isCorrect && <X className="w-5 h-5 text-red-500" />}
              </div>
            </button>
          );
        })}
      </div>

      {showResult && (
        <div className="space-y-4">
          {q.explanation && (
            <div className="bg-muted/50 rounded-2xl p-4 text-sm">
              <p className="font-bold mb-1">💡 Explicação</p>
              <p className="text-muted-foreground">{q.explanation}</p>
            </div>
          )}
          <button
            onClick={nextQuestion}
            className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all flex items-center justify-center gap-2"
          >
            {currentQ + 1 < questions.length ? 'Continuar' : 'Finalizar'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}