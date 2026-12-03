import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Lock } from 'lucide-react';
import { Image } from '@/components/ui/image';
import ProgressBar from '@/components/ds/ProgressBar';

const HERO_IMG = '/img/28cf3e4cbc.png';

export default function ContinueHero({ next }) {
  return (
    <div className="relative overflow-hidden rounded-3xl lito-hero text-white min-h-[260px] flex">
      <Image src={HERO_IMG} alt="" className="absolute inset-0 w-full h-full opacity-90" focalPointX={0.75} />
      <div className="absolute inset-0 bg-gradient-to-r from-[hsl(var(--hero-from))] via-[hsl(var(--hero-from)/0.75)] to-transparent" />
      <div className="relative p-6 md:p-8 flex flex-col justify-end max-w-md">
        {next ? (
          <>
            <span className="lito-chip bg-white/20 backdrop-blur w-fit mb-3"><Sparkles className="w-3.5 h-3.5" /> Continuar estudando</span>
            <p className="font-semibold text-white/80">{next.subject.name}</p>
            <h2 className="lito-title text-3xl md:text-4xl leading-tight">{next.topic.title}</h2>
            <p className="font-semibold mt-1">Nível {next.level} — {next.levelName}</p>
            <div className="mt-4 mb-5">
              {next.mastered ? <p className="text-sm font-semibold">Conteúdo dominado! Revise quando quiser.</p> : (
                <>
                  <div className="flex justify-between text-xs font-semibold text-white/85 mb-1.5">
                    <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> 75% para desbloquear o próximo nível</span>
                    <span>{next.bestPct == null ? 'sem tentativa' : `melhor: ${next.bestPct}%`}</span>
                  </div>
                  <div className="bg-white/25 rounded-full"><ProgressBar value={next.bestPct || 0} marker={75} className="h-2 bg-white/10" /></div>
                </>
              )}
            </div>
            <Link to={next.to} className="lito-btn bg-white text-primary w-fit hover:gap-3">{next.inProgress ? 'Retomar tentativa' : 'Continuar'} <ArrowRight className="w-4 h-4" /></Link>
          </>
        ) : (
          <>
            <span className="lito-chip bg-white/20 backdrop-blur w-fit mb-3"><Sparkles className="w-3.5 h-3.5" /> Sua jornada começa aqui</span>
            <h2 className="lito-title text-3xl md:text-4xl leading-tight">Escolha sua primeira trilha</h2>
            <p className="text-white/85 mt-2 mb-5">Estude o conteúdo, responda os níveis e construa sua base para o ENEM, peça por peça.</p>
            <Link to="/aprender" className="lito-btn bg-white text-primary w-fit">Explorar trilhas <ArrowRight className="w-4 h-4" /></Link>
          </>
        )}
      </div>
    </div>
  );
}