import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Flame, Gem, Award, Clock, BookOpen, Pen, FileText, Layers, Target, TrendingUp, Calendar, Settings as SettingsIcon, Boxes, Camera, X, Users } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { useStats } from '@/components/StatsProvider';
import UserAvatar from '@/components/UserAvatar';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { buildTopicStats } from '@/lib/learningEngine';
import { todayLocal, localDateString } from '@/lib/dateUtils';
import { reconcileAchievements } from '@/lib/achievementSync';
import { propagateProfilePhoto } from '@/lib/profileSync';
import AchievementIcon from '@/components/AchievementIcon';
import PhotoCropper from '@/components/PhotoCropper';

const WEEK_DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const FRAME_STYLES = {
  'Moldura Básica': 'border-2 border-slate-300',
  'Moldura Acadêmica': 'border-4 border-primary shadow-[0_0_0_3px_hsl(var(--primary)/0.15)]',
  'Moldura Galáxia': 'border-4 border-violet-400 shadow-[0_0_18px_rgba(168,85,247,0.45)]',
  'Moldura Neon': 'border-2 border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.55)]',
  'Moldura Papel': 'border-4 border-amber-200 shadow-[0_4px_12px_rgba(180,140,80,0.25)]',
  'Moldura Ciência': 'border-4 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.4)]',
  'Moldura ENEM Master': 'border-4 border-amber-500 shadow-[0_0_22px_rgba(251,191,36,0.55)]',
  'Moldura Maratona — 30 dias': 'border-4 border-amber-500 shadow-[0_0_18px_rgba(245,158,11,0.5)]',
  'Moldura Redação Master': 'border-4 border-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.45)]',
  'Moldura Matemática Dominada': 'border-4 border-blue-500 shadow-[0_0_16px_rgba(59,130,246,0.5)]',
};

const BANNER_STYLES = {
  'Banner Galáxia': 'bg-gradient-to-br from-violet-500/10 via-fuchsia-500/10 to-indigo-500/10',
  'Banner Neon': 'bg-gradient-to-br from-cyan-500/10 to-blue-500/10',
  'Banner Papel': 'bg-gradient-to-br from-amber-200/20 to-amber-100/10',
};

export default function Perfil() {
  const { stats } = useStats();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [progress, setProgress] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [essays, setEssays] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [earned, setEarned] = useState([]);
  const [items, setItems] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [cropperFile, setCropperFile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editCourse, setEditCourse] = useState('');
  const [editUniversity, setEditUniversity] = useState('');
  const [editScore, setEditScore] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        setUser(u);
        await reconcileAchievements();
        const [p, prog, att, es, ach, usrAch, usrItems, subs, tops, qs] = await Promise.all([
          base44.entities.StudentProfile.filter({ created_by_id: u.id }),
          base44.entities.UserProgress.filter({ created_by_id: u.id }),
          base44.entities.QuestionAttempt.filter({ created_by_id: u.id }),
          base44.entities.Essay.filter({ created_by_id: u.id }),
          base44.entities.Achievement.list('-created_date', 500),
          base44.entities.UserAchievement.filter({ created_by_id: u.id }),
          base44.entities.UserItem.filter({ created_by_id: u.id }),
          base44.entities.Subject.list('order', 50),
          base44.entities.Topic.list('order', 200),
          base44.entities.Question.list('-created_date', 500),
        ]);
        setProfile(p[0] || null);
        setProgress(prog);
        setAttempts(att);
        setEssays(es);
        setAchievements(ach);
        setEarned(usrAch.map(a => a.achievement_id));
        setItems(usrItems);
        setSubjects(subs);
        setTopics(tops);
        setQuestions(qs);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const onPhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropperFile(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const onCropConfirm = async (croppedFile) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: croppedFile });
      let p = profile;
      if (!p) p = await base44.entities.StudentProfile.create({ photo_url: file_url });
      else p = await base44.entities.StudentProfile.update(p.id, { photo_url: file_url });
      setProfile(p);
      await propagateProfilePhoto(user, file_url);
      window.dispatchEvent(new Event('lito-profile-updated'));
    } catch (err) { console.error(err); }
    finally { setUploading(false); setCropperFile(null); }
  };

  const openEdit = () => {
    setEditCourse(profile?.target_course || '');
    setEditUniversity(profile?.target_university || '');
    setEditScore(profile?.target_score || '');
    setEditing(true);
  };

  const saveEdit = async () => {
    try {
      const data = { target_course: editCourse, target_university: editUniversity, target_score: editScore ? Number(editScore) : null };
      let p = profile;
      if (!p) p = await base44.entities.StudentProfile.create(data);
      else p = await base44.entities.StudentProfile.update(p.id, data);
      setProfile(p);
      setEditing(false);
    } catch (err) { console.error(err); }
  };

  const removePhoto = async () => {
    if (!profile) return;
    try {
      setProfile(await base44.entities.StudentProfile.update(profile.id, { photo_url: '' }));
      await propagateProfilePhoto(user, '');
    }
    catch (err) { console.error(err); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  const today = todayLocal();
  const studiedDays = {};
  [...progress, ...attempts].forEach(r => { if (r.last_studied_date || r.attempt_date) studiedDays[r.last_studied_date || r.attempt_date] = true; });
  const weekData = WEEK_DAYS.map((day, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return { day, studied: !!studiedDays[localDateString(d)] };
  });
  const daysStudied = Object.keys(studiedDays).length;

  const accuracy = stats?.total_questions > 0 ? Math.round((stats.total_correct / stats.total_questions) * 100) : 0;
  const joinedDate = user?.created_date ? new Date(user.created_date).toLocaleDateString('pt-BR') : '—';

  const equippedFrame = items.find(it => it.category === 'moldura' && it.equipped);
  const equippedBanner = items.find(it => it.category === 'banner' && it.equipped);
  const equippedAvatar = items.find(it => it.category === 'avatar' && it.equipped);
  const equippedMascote = items.find(it => it.category === 'mascote' && it.equipped);
  const frameClass = equippedFrame ? (FRAME_STYLES[equippedFrame.item_title] || 'border-2 border-primary/40') : 'border-2 border-transparent';
  const bannerClass = equippedBanner ? (BANNER_STYLES[equippedBanner.item_title] || '') : '';
  const equippedCount = items.filter(it => it.equipped).length;

  const topicStats = buildTopicStats({ questions, attempts });
  const dominated = topics.filter(t => topicStats[t.id]?.status === 'dominio').length;
  const completedTrails = progress.filter(p => p.status === 'completed').length;
  const studySeconds = attempts.reduce((s, a) => s + (a.time_spent || 0), 0);
  const studyHours = Math.round((studySeconds / 3600) * 10) / 10;
  const studyDates = Array.from(new Set([...progress.map(p => p.last_studied_date), ...attempts.map(a => a.attempt_date)].filter(Boolean))).sort();
  let bestStreak = 0, curRun = 0, prevDate = null;
  studyDates.forEach(d => {
    if (prevDate) { const diff = (new Date(d) - new Date(prevDate)) / 86400000; curRun = diff === 1 ? curRun + 1 : 1; } else curRun = 1;
    bestStreak = Math.max(bestStreak, curRun); prevDate = d;
  });
  const subjectAccuracy = subjects.map(s => {
    const sAtt = attempts.filter(a => { const q = questions.find(qx => qx.id === a.question_id); return a.subject_id === s.id || (q && q.subject_id === s.id); });
    const total = sAtt.length; const correct = sAtt.filter(a => a.correct).length;
    return { name: s.name, color: s.color, total, acc: total > 0 ? Math.round(correct / total * 100) : 0 };
  }).filter(x => x.total > 0);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Meu Perfil', to: '/perfil' }]} />

      {/* Header */}
      <div className={`bg-card border-2 border-border rounded-3xl p-5 md:p-6 mb-4 ${bannerClass}`}>
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <UserAvatar user={user} profile={profile} items={items} size="md" />
            <button onClick={() => fileRef.current?.click()} disabled={uploading} title="Trocar foto"
              className="absolute z-20 -top-1 -left-1 w-7 h-7 rounded-full bg-card border-2 border-border flex items-center justify-center shadow-sm hover:text-primary disabled:opacity-50 transition-colors">
              <Camera className="w-3.5 h-3.5" />
            </button>
            {profile?.photo_url && (
              <button onClick={removePhoto} title="Remover foto"
                className="absolute z-20 bottom-0 -left-1 w-7 h-7 rounded-full bg-card border-2 border-border flex items-center justify-center shadow-sm hover:text-red-500 transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={onPhotoChange} className="hidden" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-heading text-xl font-extrabold">{user?.full_name || 'Aluno'}</h1>
            {profile?.username && <p className="text-sm text-muted-foreground font-bold">@{profile.username}</p>}
            <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
            {profile?.bio && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{profile.bio}</p>}
            {profile?.target_course && <p className="text-xs text-muted-foreground mt-1">🎯 {profile.target_course}</p>}
            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
              <span className="flex items-center gap-1 bg-orange-500/10 text-orange-500 px-2 py-1 rounded-lg font-bold"><Flame className="w-3.5 h-3.5" /> {stats?.streak_days ?? 0} dias</span>
              <span className="flex items-center gap-1 bg-yellow-400/10 text-yellow-500 px-2 py-1 rounded-lg font-bold"><Gem className="w-3.5 h-3.5" /> {stats?.total_xp ?? 0} XP</span>
              <span className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-1 rounded-lg font-bold">Nível {stats?.level ?? 1}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
          <h3 className="text-xs font-bold uppercase text-muted-foreground">Objetivos</h3>
          <button onClick={openEdit} className="text-xs font-bold text-primary hover:underline flex items-center gap-1"><Pen className="w-3 h-3" /> Editar</button>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-2">
          <Info label="Curso desejado" value={profile?.target_course || '—'} />
          <Info label="Universidade" value={profile?.target_university || '—'} />
          <Info label="Nota-alvo" value={profile?.target_score ? `${profile.target_score} pontos` : '—'} />
          <Info label="Membro desde" value={joinedDate} />
        </div>
        {equippedCount > 0 && (
          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between flex-wrap gap-2">
            <p className="text-xs text-muted-foreground font-bold flex items-center gap-1.5"><Boxes className="w-3.5 h-3.5" /> {equippedCount} {equippedCount === 1 ? 'item equipado' : 'itens equipados'}</p>
            <Link to="/loja" className="text-xs font-bold text-primary hover:underline flex items-center gap-1">Personalizar <Gem className="w-3.5 h-3.5" /></Link>
          </div>
        )}
      </div>

      {/* Activity stats */}
      <h2 className="font-heading font-extrabold text-lg mb-3">Resumo geral</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatCard icon={Calendar} value={daysStudied} label="Dias estudados" color="text-orange-500" bg="bg-orange-500/10" />
        <StatCard icon={TrendingUp} value={stats?.total_questions ?? 0} label="Questões respondidas" color="text-blue-500" bg="bg-blue-500/10" />
        <StatCard icon={Target} value={`${accuracy}%`} label="Taxa de acerto" color="text-green-500" bg="bg-green-500/10" />
        <StatCard icon={Pen} value={essays.length} label="Redações escritas" color="text-red-500" bg="bg-red-500/10" />
        <StatCard icon={Layers} value={earned.length} label="Conquistas" color="text-purple-500" bg="bg-purple-500/10" />
        <StatCard icon={BookOpen} value={progress.filter(p => p.status === 'completed').length} label="Lições concluídas" color="text-primary" bg="bg-primary/10" />
        <StatCard icon={FileText} value={0} label="Simulados" color="text-teal-500" bg="bg-teal-500/10" />
        <StatCard icon={Flame} value={stats?.streak_days ?? 0} label="Sequência atual" color="text-orange-500" bg="bg-orange-500/10" />
        <StatCard icon={Award} value={dominated} label="Matérias dominadas" color="text-emerald-500" bg="bg-emerald-500/10" />
        <StatCard icon={BookOpen} value={completedTrails} label="Trilhas concluídas" color="text-primary" bg="bg-primary/10" />
        <StatCard icon={Clock} value={`${studyHours}h`} label="Horas estudadas" color="text-blue-500" bg="bg-blue-500/10" />
        <StatCard icon={TrendingUp} value={bestStreak} label="Maior sequência" color="text-orange-500" bg="bg-orange-500/10" />
      </div>

      {/* Weekly activity mini chart */}
      <div className="bg-card border-2 border-border rounded-2xl p-4 mb-4">
        <h3 className="font-bold mb-3 text-sm">Atividade recente</h3>
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={weekData.map(d => ({ day: d.day, atividade: d.studied ? 1 : 0 }))}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} domain={[0, 1]} ticks={[0, 1]} />
            <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }} />
            <Bar dataKey="atividade" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} name="Estudou?" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Progress by subject */}
      {subjectAccuracy.length > 0 && (
        <div className="bg-card border-2 border-border rounded-2xl p-4 mb-4">
          <h3 className="font-bold mb-3 text-sm">Progresso por matéria</h3>
          <div className="space-y-3">
            {subjectAccuracy.map(s => (
              <div key={s.name}>
                <div className="flex items-center justify-between mb-1 text-xs">
                  <span className="font-bold">{s.name}</span>
                  <span className="text-muted-foreground">{s.acc}% · {s.total} questões</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${s.acc}%`, backgroundColor: s.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Achievements preview */}
      <Link to="/conquistas" className="block bg-card border-2 border-border hover:border-primary/40 rounded-2xl p-4 mb-4 transition-colors">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm flex items-center gap-1.5"><Award className="w-4 h-4 text-yellow-500" /> Conquistas</h3>
          <span className="text-xs font-bold text-primary">Ver todas →</span>
        </div>
        {earned.length ? (
          <div className="grid grid-cols-4 gap-2">
            {achievements.filter(a => earned.includes(a.id)).slice(0, 8).map(a => (
              <div key={a.id} className="flex flex-col items-center p-2 rounded-xl text-center">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-1 bg-primary text-primary-foreground">
                  <AchievementIcon name={a.icon} className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-bold leading-tight line-clamp-2">{a.name}</span>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-muted-foreground">Continue estudando para desbloquear sua primeira conquista.</p>}
      </Link>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <Link to="/desempenho" className="flex items-center gap-3 p-4 rounded-2xl border-2 border-border bg-card hover:border-primary/40 transition-all">
          <TrendingUp className="w-5 h-5 text-blue-500" />
          <span className="font-bold text-sm">Desempenho</span>
        </Link>
        <Link to="/comunidade" className="flex items-center gap-3 p-4 rounded-2xl border-2 border-border bg-card hover:border-primary/40 transition-all">
          <Users className="w-5 h-5 text-blue-500" />
          <span className="font-bold text-sm">Comunidade</span>
        </Link>
        <Link to="/configuracoes" className="flex items-center gap-3 p-4 rounded-2xl border-2 border-border bg-card hover:border-primary/40 transition-all">
          <SettingsIcon className="w-5 h-5 text-muted-foreground" />
          <span className="font-bold text-sm">Configurações</span>
        </Link>
        <Link to="/trilhas" className="flex items-center gap-3 p-4 rounded-2xl border-2 border-border bg-card hover:border-primary/40 transition-all">
          <BookOpen className="w-5 h-5 text-primary" />
          <span className="font-bold text-sm">Continuar trilha</span>
        </Link>
        <Link to="/loja" className="flex items-center gap-3 p-4 rounded-2xl border-2 border-amber-400/40 bg-amber-400/5 hover:border-amber-400 transition-all">
          <Gem className="w-5 h-5 text-amber-500" />
          <span className="font-bold text-sm flex-1">Loja de Gemas</span>
          <span className="text-xs font-bold text-amber-500">{stats?.gem_balance ?? 0} 💎</span>
        </Link>
        <Link to="/inventario" className="flex items-center gap-3 p-4 rounded-2xl border-2 border-border bg-card hover:border-primary/40 transition-all">
          <Boxes className="w-5 h-5 text-primary" />
          <span className="font-bold text-sm">{items.length} {items.length === 1 ? 'Item' : 'Itens'}</span>
        </Link>
      </div>

      {cropperFile && (
        <PhotoCropper file={cropperFile} onConfirm={onCropConfirm} onClose={() => setCropperFile(null)} />
      )}
      {editing && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={() => setEditing(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative bg-card border-2 border-border rounded-2xl p-5 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <h3 className="font-heading font-extrabold text-lg mb-3">Editar objetivos</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Curso desejado</label>
                <input value={editCourse} onChange={e => setEditCourse(e.target.value)} className="input" placeholder="Ex.: Medicina" />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Universidade</label>
                <input value={editUniversity} onChange={e => setEditUniversity(e.target.value)} className="input" placeholder="Ex.: USP" />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Nota-alvo (pontos)</label>
                <input type="number" value={editScore} onChange={e => setEditScore(e.target.value)} className="input" min="0" max="1000" placeholder="Ex.: 700" />
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setEditing(false)} className="flex-1 py-3 rounded-xl border-2 border-border font-bold text-sm hover:bg-muted">Cancelar</button>
              <button onClick={saveEdit} className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm">Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <p className="text-[10px] uppercase font-bold text-muted-foreground">{label}</p>
      <p className="text-sm font-bold">{value}</p>
    </div>
  );
}

function StatCard({ icon: Icon, value, label, color, bg }) {
  return (
    <div className="bg-card border-2 border-border rounded-2xl p-4">
      <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center mb-2`}>
        <Icon className={`w-4.5 h-4.5 ${color}`} />
      </div>
      <p className="text-xl font-extrabold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}