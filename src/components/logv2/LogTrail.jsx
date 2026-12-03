import React, { useEffect, useState, useCallback } from 'react';
import { logApi } from '@/lib/logV2';
import LogLevelCard from '@/components/logv2/LogLevelCard';
import LogSkillsPanel from '@/components/logv2/LogSkillsPanel';
import LogHistory from '@/components/logv2/LogHistory';

export default function LogTrail({ subjectId, topicId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [unlocking, setUnlocking] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await logApi.trail(topicId)); } catch { setError('Não foi possível carregar sua trilha. Verifique a conexão e tente de novo.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const unlockAll = async () => { setUnlocking(true); await logApi.adminUnlock(topicId); await load(); setUnlocking(false); };

  if (error) return <div className="mb-6 p-4 rounded-2xl border-2 border-destructive/40 text-sm">{error} <button onClick={load} className="font-bold text-primary ml-1">Tentar de novo</button></div>;
  if (!data) return <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  return (
    <>
      <section className="mb-6">
        <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
          <h2 className="font-heading font-extrabold text-lg">Progressão por níveis</h2>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg">Mínimo 75% para avançar</span>
        </div>
        <p className="text-sm text-muted-foreground mb-3">Cada tentativa tem 10 questões sorteadas e é avaliada sozinha. Ao atingir 75%, o próximo nível é liberado e nunca volta a ser bloqueado.</p>
        {data.is_admin && (
          <button onClick={unlockAll} disabled={unlocking} className="mb-3 text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/20 disabled:opacity-50">
            {unlocking ? 'Liberando...' : '🔓 Liberar os 3 níveis (somente admin)'}
          </button>
        )}
        <div className="space-y-3">
          {data.levels.map(lv => <LogLevelCard key={lv.level} lv={lv} subjectId={subjectId} topicId={topicId} />)}
        </div>
      </section>
      <LogSkillsPanel skills={data.skills} />
      <LogHistory levels={data.levels} />
    </>
  );
}