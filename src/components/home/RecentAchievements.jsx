import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import SectionHeader from '@/components/ds/SectionHeader';
import AchievementIcon from '@/components/AchievementIcon';

export default function RecentAchievements({ userId }) {
  const [list, setList] = useState(null);
  useEffect(() => {
    const load = async (retry) => {
      try {
      const r = await base44.entities.UserAchievement.filter({ created_by_id: userId }, { sort: '-earned_date', limit: 4 });
      const earned = r.items || r;
      const ids = earned.map(e => e.achievement_id);
      const achs = ids.length ? (await base44.entities.Achievement.filter({ id: { $in: ids } }, { limit: 4 })).items : [];
      setList(ids.map(id => achs.find(a => a.id === id)).filter(Boolean));
      } catch (e) {
        // Limite de requisições: tenta de novo uma vez após alguns segundos.
        if (retry) setTimeout(() => load(false), 4000); else setList([]);
      }
    };
    const t = setTimeout(() => load(true), 800);
    return () => clearTimeout(t);
  }, [userId]);

  return (
    <section className="lito-card p-5 h-full">
      <SectionHeader title="Conquistas" icon={Award} to="/conquistas" linkLabel="Ver todas" />
      {list === null ? <div className="h-24 rounded-2xl bg-muted animate-pulse" /> : list.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">Conclua seu primeiro nível para ganhar a primeira conquista.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {list.map(a => (
            <Link key={a.id} to="/conquistas" className="flex flex-col items-center text-center gap-1.5 p-3 rounded-2xl bg-muted/50 hover:bg-secondary transition-colors">
              <div className="w-12 h-12 rotate-45 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md">
                <span className="-rotate-45 text-primary-foreground"><AchievementIcon name={a.icon} className="w-6 h-6" /></span>
              </div>
              <p className="text-xs font-bold leading-tight mt-1 line-clamp-2">{a.name}</p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}