import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Flame, Gem, Award, TrendingUp, Target, Pen, Layers, BookOpen, ArrowLeft, Lock, UserPlus, MessageCircle } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import UserAvatar from '@/components/UserAvatar';

export default function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.functions.invoke('getPublicProfile', { userId });
        setData(res.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [userId]);

  const doAction = async (action) => {
    setActing(true);
    try {
      await base44.functions.invoke('friendAction', { action, targetUserId: userId });
      const res = await base44.functions.invoke('getPublicProfile', { userId });
      setData(res.data);
    } catch (e) { console.error(e); }
    finally { setActing(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;
  if (!data || data.error) return (
    <div className="max-w-2xl mx-auto px-4 py-10 text-center">
      <p className="text-muted-foreground">Não foi possível carregar este perfil.</p>
      <button onClick={() => navigate(-1)} className="mt-3 text-primary font-bold">Voltar</button>
    </div>
  );

  const { user, profile, stats, items = [], private: isPrivate, friendship } = data;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: user?.full_name || 'Perfil', to: `/perfil/${userId}` }]} />
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground mb-3">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      <div className="bg-card border-2 border-border rounded-3xl p-5 md:p-6 mb-4">
        <div className="flex items-start gap-4">
          <UserAvatar user={user} profile={profile} items={items} size="md" />
          <div className="flex-1 min-w-0">
            <h1 className="font-heading text-xl font-extrabold">{user?.full_name || 'Aluno'}</h1>
            {profile?.username && <p className="text-sm text-muted-foreground font-bold">@{profile.username}</p>}
            {profile?.bio && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{profile.bio}</p>}
            {profile?.target_course && <p className="text-xs text-muted-foreground mt-1">🎯 {profile.target_course}</p>}
            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
              <span className="flex items-center gap-1 bg-orange-500/10 text-orange-500 px-2 py-1 rounded-lg font-bold"><Flame className="w-3.5 h-3.5" /> {stats?.streak_days ?? 0} dias</span>
              <span className="flex items-center gap-1 bg-yellow-400/10 text-yellow-500 px-2 py-1 rounded-lg font-bold"><Gem className="w-3.5 h-3.5" /> {stats?.total_xp ?? 0} XP</span>
              <span className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-1 rounded-lg font-bold">Nível {stats?.level ?? 1}</span>
            </div>
          </div>
        </div>
        {(profile?.target_university || profile?.target_score || profile?.school_year) && (
          <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-border">
            {profile?.target_university && <div><p className="text-[10px] uppercase font-bold text-muted-foreground">Universidade</p><p className="text-sm font-bold">{profile.target_university}</p></div>}
            {profile?.target_score && <div><p className="text-[10px] uppercase font-bold text-muted-foreground">Nota-alvo</p><p className="text-sm font-bold">{profile.target_score} pontos</p></div>}
            {profile?.school_year && <div><p className="text-[10px] uppercase font-bold text-muted-foreground">Série</p><p className="text-sm font-bold">{profile.school_year}</p></div>}
            {user?.created_date && <div><p className="text-[10px] uppercase font-bold text-muted-foreground">Membro desde</p><p className="text-sm font-bold">{new Date(user.created_date).toLocaleDateString('pt-BR')}</p></div>}
          </div>
        )}
      </div>

      {/* Friend / message actions */}
      {friendship && friendship !== 'self' && (
        <div className="flex flex-wrap gap-2 mb-4">
          {friendship === 'none' && <button onClick={() => doAction('send')} disabled={acting} className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center gap-1.5 disabled:opacity-50"><UserPlus className="w-4 h-4" /> Adicionar amigo</button>}
          {friendship === 'pending_out' && <span className="px-4 py-2.5 rounded-xl bg-muted text-muted-foreground font-bold text-sm">Solicitação enviada</span>}
          {friendship === 'pending_in' && <>
            <button onClick={() => doAction('accept')} disabled={acting} className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm disabled:opacity-50">Aceitar</button>
            <button onClick={() => doAction('decline')} disabled={acting} className="px-4 py-2.5 rounded-xl border-2 border-border font-bold text-sm text-muted-foreground hover:text-red-500 disabled:opacity-50">Recusar</button>
          </>}
          {friendship === 'friends' && <>
            <Link to={`/mensagens?u=${userId}`} className="px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-bold text-sm flex items-center gap-1.5"><MessageCircle className="w-4 h-4" /> Mensagem</Link>
            <button onClick={() => doAction('remove')} disabled={acting} className="px-4 py-2.5 rounded-xl border-2 border-border font-bold text-sm text-muted-foreground hover:text-red-500 disabled:opacity-50">Remover amigo</button>
          </>}
        </div>
      )}
      {friendship === 'self' && (
        <div className="mb-4"><Link to="/perfil" className="px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-bold text-sm inline-block">Editar meu perfil</Link></div>
      )}

      {isPrivate ? (
        <div className="bg-card border-2 border-dashed border-border rounded-2xl p-8 text-center">
          <Lock className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
          <p className="font-bold">Perfil privado</p>
          <p className="text-sm text-muted-foreground">Este estudante optou por não exibir seu perfil.</p>
        </div>
      ) : (
        <>
          <h2 className="font-heading font-extrabold text-lg mb-3">Desempenho</h2>
          {stats ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <StatCard icon={Flame} value={stats.streak_days} label="Sequência" color="text-orange-500" bg="bg-orange-500/10" />
              <StatCard icon={TrendingUp} value={stats.total_questions} label="Questões" color="text-blue-500" bg="bg-blue-500/10" />
              <StatCard icon={Target} value={`${stats.accuracy}%`} label="Taxa de acerto" color="text-green-500" bg="bg-green-500/10" />
              <StatCard icon={Pen} value={stats.essays_count} label="Redações" color="text-red-500" bg="bg-red-500/10" />
              <StatCard icon={Layers} value={stats.achievements_count} label="Conquistas" color="text-purple-500" bg="bg-purple-500/10" />
              <StatCard icon={BookOpen} value={stats.completed_lessons} label="Lições concluídas" color="text-primary" bg="bg-primary/10" />
              <StatCard icon={Gem} value={stats.total_xp} label="XP total" color="text-yellow-500" bg="bg-yellow-400/10" />
              <StatCard icon={Award} value={stats.level} label="Nível" color="text-primary" bg="bg-primary/10" />
            </div>
          ) : (
            <div className="bg-card border-2 border-dashed border-border rounded-2xl p-6 text-center text-sm text-muted-foreground">As estatísticas deste estudante são privadas.</div>
          )}
          <div className="bg-card border-2 border-border rounded-2xl p-4 text-center">
            <p className="text-xs text-muted-foreground">Amigos, mensagens e comparação de desempenho chegam em breve.</p>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, value, label, color, bg }) {
  return (
    <div className="bg-card border-2 border-border rounded-2xl p-4">
      <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center mb-2`}><Icon className={`w-5 h-5 ${color}`} /></div>
      <p className="text-xl font-extrabold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}