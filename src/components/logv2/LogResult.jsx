import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, TrendingUp, PartyPopper } from 'lucide-react';
import { logApi } from '@/lib/logV2';
import LogReview from '@/components/logv2/LogReview';

export default function LogResult({ subjectId, topicId, attemptId }) {
  const [r, setR] = useState(null);
  const [error, setError] = useState(null);
  const [showReview, setShowReview] = useState(false);
  const trail = `/trilhas/${subjectId}/${topicId}`;

  useEffect(() => {
    logApi.result(attemptId).then(setR).catch(() => setError('Não foi possível carregar o resultado.'));
  }, [attemptId]);

  if (error) return <div className="text-center py-20 text-muted-foreground">{error} <Link to={trail} className="text-primary font-bold">Voltar</Link></div>;
  if (!r) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  const improved = r.previous_percent !== null && r.percent > r.previous_percent;
  const btn = 'flex-1 text-center font-bold py-3.5 rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40';

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8">
      <div className="lito-card p-6 text-center">
        <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-3 ${r.passed ? 'bg-green-500/15 text-green-600' : 'bg-primary/15 text-primary'}`}>
          {r.passed ? <PartyPopper className="w-8 h-8" /> : <Target className="w-8 h-8" />}
        </div>
        <p className="text-xs text-muted-foreground mb-1">Nível {r.level} · Tentativa {r.attempt_number}</p>
        <h1 className="font-heading text-2xl font-extrabold mb-2">Você acertou {r.correct} de {r.total} questões ({r.percent}%).</h1>
        {improved && <p className="text-sm font-bold text-green-600 flex items-center justify-center gap-1 mb-2"><TrendingUp className="w-4 h-4" /> Você subiu de {r.previous_percent}% para {r.percent}%</p>}
        {r.passed ? (
          <p className="text-muted-foreground">
            {r.level < 3 ? 'Você atingiu o desempenho necessário para avançar.' : 'Você atingiu o desempenho necessário e concluiu esta trilha. Parabéns!'}
          </p>
        ) : (
          <p className="text-muted-foreground">Você ainda não atingiu os 75% necessários para avançar.</p>
        )}
      </div>

      {r.weak_skills.length > 0 && (
        <div className="mt-4 p-4 rounded-2xl border-2 border-orange-500/30 bg-orange-500/5">
          <p className="font-bold text-sm mb-2">Você apresentou maior dificuldade em:</p>
          <ul className="space-y-1">
            {r.weak_skills.map(s => <li key={s.skill_id} className="text-sm">• {s.name} <span className="text-muted-foreground">({s.correct}/{s.total})</span></li>)}
          </ul>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mt-5">
        {r.passed ? (
          r.level < 3
            ? <Link to={`${trail}/questoes?level=${r.level + 1}`} className={`${btn} bg-primary text-primary-foreground`}>Avançar para Nível {r.level + 1}</Link>
            : <Link to={trail} className={`${btn} bg-primary text-primary-foreground`}>Voltar para a trilha</Link>
        ) : (
          <>
            <button onClick={() => { setShowReview(true); setTimeout(() => document.getElementById('revisao')?.scrollIntoView({ behavior: 'smooth' }), 50); }} className={`${btn} border-2 border-border hover:bg-muted`}>Revisar conteúdo</button>
            <Link to={`${trail}/questoes?level=${r.level}`} className={`${btn} bg-primary text-primary-foreground`}>Tentar novamente</Link>
          </>
        )}
      </div>
      {r.passed && r.weak_skills.length > 0 && !showReview && (
        <button onClick={() => setShowReview(true)} className="w-full mt-2 py-3 text-sm font-bold text-primary">Revisar o que errei</button>
      )}
      <Link to={trail} className="block text-center mt-3 text-sm text-muted-foreground hover:text-foreground">Ver minha trilha e histórico</Link>

      {showReview && <LogReview weakSkills={r.weak_skills} wrongQuestions={r.wrong_questions} showResolution={r.show_resolution} />}
    </div>
  );
}