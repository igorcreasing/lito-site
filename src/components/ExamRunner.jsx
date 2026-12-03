import React, { useState, useEffect } from 'react';
import { X, Play, Pause, Timer, Flag, Clock, AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import { useStats } from '@/components/StatsProvider';

const fmt = (sec) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const PRESETS = [
  { label: '5h30 (ENEM)', min: 330 },
  { label: '4h30', min: 270 },
  { label: '2h', min: 120 },
];

export default function ExamRunner({ exam, subject, onClose }) {
  const [allotted, setAllotted] = useState(330);
  const [remaining, setRemaining] = useState(330 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(null);
  const { addStudySession } = useStats();

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setRemaining(r => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && remaining === 0) {
      setRunning(false);
      setDone({ used: allotted * 60, within: false, timedOut: true });
      addStudySession({ xp: 80, correct: 0, total: 0, gemReason: 'simulado_concluido', activityType: 'exam' });
    }
  }, [running, remaining, allotted]);

  const applyAllotted = (min) => {
    setAllotted(min);
    setRemaining(min * 60);
    setRunning(false);
    setDone(null);
  };
  const reset = () => { setRunning(false); setRemaining(allotted * 60); setDone(null); };
  const finish = () => {
    setRunning(false);
    setDone({ used: allotted * 60 - remaining, within: remaining > 0, timedOut: false });
    addStudySession({ xp: 80, correct: 0, total: 0, gemReason: 'simulado_concluido', activityType: 'exam' });
  };

  const color = subject?.color || '#3b82f6';
  const usedSec = allotted * 60 - remaining;
  const progress = Math.min(100, (usedSec / (allotted * 60)) * 100);

  return (
    <div className="fixed inset-0 z-[70] bg-background flex flex-col">
      <div className="flex items-center gap-3 px-4 py-3 border-b-2 border-border bg-card flex-wrap">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold shrink-0" style={{ backgroundColor: color }}>
          <span className="text-xs">{exam.year}</span>
        </div>
        <div className="flex-1 min-w-[160px]">
          <h2 className="font-bold text-sm truncate">{exam.title}</h2>
          <p className="text-xs text-muted-foreground">{subject?.name || 'ENEM'} · {exam.year}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-extrabold text-lg tabular-nums ${remaining === 0 ? 'bg-red-500/15 text-red-500' : running ? 'bg-primary/10 text-primary' : 'bg-muted text-foreground'}`}>
            <Clock className="w-4 h-4" />
            {fmt(remaining)}
          </div>
          {!done && (running ? (
            <button onClick={() => setRunning(false)} className="px-3 py-2 rounded-xl border-2 border-border font-bold text-sm flex items-center gap-1.5 hover:bg-muted"><Pause className="w-4 h-4" /> Pausar</button>
          ) : (
            <button onClick={() => setRunning(true)} className="px-3 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center gap-1.5"><Play className="w-4 h-4" /> Iniciar</button>
          ))}
          {!done && <button onClick={finish} disabled={usedSec === 0} className="px-3 py-2 rounded-xl bg-emerald-500 text-white font-bold text-sm flex items-center gap-1.5 disabled:opacity-50"><Flag className="w-4 h-4" /> Concluir</button>}
          <button onClick={onClose} className="w-9 h-9 rounded-xl hover:bg-muted flex items-center justify-center" title="Fechar"><X className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-muted/30 flex-wrap text-xs">
        <Timer className="w-4 h-4 text-muted-foreground" />
        <span className="text-muted-foreground font-bold">Tempo real:</span>
        {PRESETS.map(opt => (
          <button key={opt.min} onClick={() => applyAllotted(opt.min)} className={`px-2.5 py-1 rounded-lg font-bold ${allotted === opt.min ? 'bg-primary text-primary-foreground' : 'bg-card border-2 border-border hover:bg-muted'}`}>{opt.label}</button>
        ))}
        <label className="flex items-center gap-1 ml-1">
          <span className="text-muted-foreground">Personalizado:</span>
          <input type="number" min="10" value={allotted} onChange={e => applyAllotted(Math.max(10, Number(e.target.value) || 10))} className="w-16 px-2 py-1 rounded-lg border-2 border-border bg-card font-bold" />
          <span className="text-muted-foreground">min</span>
        </label>
        <button onClick={reset} className="ml-auto px-2.5 py-1 rounded-lg border-2 border-border font-bold hover:bg-muted flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Reiniciar</button>
        <span className="text-muted-foreground">Progresso: {Math.round(progress)}%</span>
      </div>

      <div className="flex-1 overflow-hidden bg-muted/20">
        {exam.file_url ? (
          <iframe src={exam.file_url} title={exam.title} className="w-full h-full border-0" />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            <div className="text-center"><AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-50" /><p>Arquivo da prova indisponível.</p></div>
          </div>
        )}
      </div>

      {done && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/50">
          <div className="bg-card border-2 border-border rounded-2xl p-6 max-w-sm w-full text-center">
            {done.within ? <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" /> : <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />}
            <h3 className="font-heading text-xl font-extrabold mb-1">{done.timedOut ? 'Tempo esgotado!' : done.within ? 'Você concluiu a tempo!' : 'Concluído fora do tempo'}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {done.timedOut ? 'O tempo de prova acabou antes de você finalizar.' : `Tempo usado: ${fmt(done.used)} de ${fmt(allotted * 60)}.`}
            </p>
            <div className="flex gap-2">
              <button onClick={reset} className="flex-1 py-2.5 rounded-xl border-2 border-border font-bold text-sm hover:bg-muted">Refazer</button>
              <button onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm">Sair</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}