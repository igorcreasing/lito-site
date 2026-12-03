import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/ds/PageHeader';
import { Link } from 'react-router-dom';
import { Trophy, Flame, Zap, Crown, Medal } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import SocialTabs from '@/components/SocialTabs';

export default function Ranking() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('xp');

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.functions.invoke('getRanking', {});
        setData(res?.data ?? res);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  const ranking = data?.ranking || [];
  const sorted = tab === 'xp'
    ? [...ranking].sort((a, b) => (b.total_xp || 0) - (a.total_xp || 0))
    : [...ranking].sort((a, b) => (b.streak_days || 0) - (a.streak_days || 0));
  const myRank = data?.myRank;
  const total = data?.total || sorted.length;
  const podium = sorted.slice(0, 3);
  const rest = sorted.slice(3);
  const medalColor = ['text-yellow-500', 'text-slate-400', 'text-amber-600'];

  const Avatar = ({ r, size }) => (
    <div
      className={`${size} rounded-full flex items-center justify-center font-bold shrink-0 overflow-hidden bg-primary/20 text-primary ${r.is_me ? 'ring-2 ring-primary' : ''}`}
      style={r.photo_url ? { backgroundImage: `url(${r.photo_url})`, backgroundSize: 'cover', backgroundPosition: 'center' } : null}
    >
      {!r.photo_url && (r.full_name?.[0] || 'A').toUpperCase()}
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Ranking', to: '/ranking' }]} />
      <PageHeader icon={Trophy} eyebrow="Comunidade" title="Ranking global" subtitle="Competição saudável: veja quem mais se dedica e suba no ranking!" />

      <SocialTabs />

      <div className="flex gap-2 mb-4">
        <button onClick={() => setTab('xp')} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-sm transition-all ${tab === 'xp' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
          <Zap className="w-4 h-4" /> Mais XP
        </button>
        <button onClick={() => setTab('streak')} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-sm transition-all ${tab === 'streak' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
          <Flame className="w-4 h-4" /> Maior sequência
        </button>
      </div>

      {myRank ? (
        <div className="bg-primary/10 border-2 border-primary/30 rounded-2xl p-3 mb-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-extrabold">{myRank}</span>
          <p className="text-sm font-bold">Você está em <span className="text-primary">{myRank}º</span> lugar de {total} estudantes</p>
        </div>
      ) : (
        <div className="bg-muted/40 border-2 border-border rounded-2xl p-3 mb-4 text-sm text-muted-foreground">
          Você ainda não entrou no ranking. Estude para aparecer aqui!
        </div>
      )}

      {podium.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">Nenhum estudante no ranking ainda.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 mb-4 items-end">
            {[1, 0, 2].map(i => {
              const r = podium[i];
              if (!r) return <div key={i} />;
              const place = i + 1;
              const h = place === 1 ? 'h-28' : 'h-20';
              const icon = place === 1 ? <Crown className="w-5 h-5 text-yellow-500" /> : <Medal className={`w-5 h-5 ${medalColor[place - 1]}`} />;
              return (
                <div key={r.id} className="flex flex-col items-center">
                  <Link to={`/perfil/${r.id}`}><Avatar r={r} size="w-12 h-12" /></Link>
                  <p className="font-bold text-xs mt-1 truncate max-w-full text-center">{r.is_me ? 'Você' : r.full_name}</p>
                  <p className="text-[10px] text-muted-foreground">Nível {r.level}</p>
                  <div className={`${h} w-full rounded-t-2xl mt-1 flex flex-col items-center justify-center ${place === 1 ? 'bg-yellow-400/20 border-2 border-b-0 border-yellow-400/40' : 'bg-muted border-2 border-b-0 border-border'}`}>
                    {icon}
                    <span className="font-extrabold text-sm">{place}º</span>
                    <span className="text-[10px] font-bold">{tab === 'xp' ? `${r.total_xp} XP` : `${r.streak_days} dias`}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            {rest.map((r, idx) => (
              <Link key={r.id} to={`/perfil/${r.id}`} className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all ${r.is_me ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40'}`}>
                <span className="w-7 text-center font-extrabold text-sm text-muted-foreground">{idx + 4}</span>
                <Avatar r={r} size="w-9 h-9" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{r.is_me ? 'Você' : r.full_name}{r.username && <span className="text-muted-foreground font-normal"> @{r.username}</span>}</p>
                  <p className="text-xs text-muted-foreground">Nível {r.level}{r.is_friend ? ' · Amigo' : ''}</p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-sm">{tab === 'xp' ? r.total_xp : r.streak_days}</p>
                  <p className="text-[10px] text-muted-foreground">{tab === 'xp' ? 'XP' : 'dias'}</p>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}