import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/ds/PageHeader';
import Loader from '@/components/ds/Loader';
import { GraduationCap, Search, ClipboardList, CalendarDays, Award } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import VestibularCard from '@/components/vestibulares/VestibularCard';
import { Link, useNavigate } from 'react-router-dom';
import CutScorePanel from '@/components/vestibulares/CutScorePanel';
import { vestStatus } from '@/lib/vestibularUtils';

const TABS = [
  { key: 'inscricoes', label: 'Próximas inscrições', icon: ClipboardList },
  { key: 'notas', label: 'Notas de corte', icon: Award },
];

export default function Vestibulares() {
  const navigate = useNavigate();
  const [vestibulares, setVestibulares] = useState([]);
  const [scores, setScores] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('inscricoes');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        const [v, c, s, p] = await Promise.all([
          base44.entities.Vestibular.list('-registration_end', 200),
          base44.entities.CutScore.list('-year', 200),
          base44.entities.StudySession.filter({ created_by_id: u.id }),
          base44.entities.StudentProfile.filter({ created_by_id: u.id }),
        ]);
        setVestibulares(v);
        setScores(c);
        setSessions(s.filter(x => x.subject_name === 'Vestibular'));
        setProfile(p[0] || null);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const addedKeys = useMemo(() => {
    const set = new Set();
    sessions.forEach(s => set.add(`${s.title}|${s.date}`));
    return set;
  }, [sessions]);

  const refreshSessions = useCallback(async () => {
    try {
      const u = await base44.auth.me();
      const s = await base44.entities.StudySession.filter({ created_by_id: u.id });
      setSessions(s.filter(x => x.subject_name === 'Vestibular'));
    } catch (e) { console.error(e); }
  }, []);

  const onToggle = useCallback(async ({ vestibularId, date, title }) => {
    const existing = sessions.find(s => s.title === title && s.date === date);
    try {
      if (existing) {
        navigate('/calendario');
        return;
      } else {
        const v = vestibulares.find(v => v.id === vestibularId);
        await base44.entities.StudySession.create({
          title,
          date,
          subject_name: 'Vestibular',
          description: v?.official_url ? `Site oficial: ${v.official_url}` : '',
          duration_min: 0,
        });
        setFeedback('Evento adicionado ao seu calendário.');
      }
      await refreshSessions();
      setTimeout(() => setFeedback(''), 2500);
    } catch (e) { setFeedback('Erro ao atualizar calendário.'); console.error(e); }
  }, [sessions, vestibulares, refreshSessions, navigate]);

  const onSetGoal = useCallback(async (v) => {
    try {
      let p = profile;
      if (!p) p = await base44.entities.StudentProfile.create({ target_university: v.institution });
      else p = await base44.entities.StudentProfile.update(p.id, { target_university: v.institution });
      setProfile(p);
      setFeedback(`${v.institution} definida como sua meta de universidade.`);
      setTimeout(() => setFeedback(''), 2500);
    } catch (e) { console.error(e); setFeedback('Erro ao definir meta.'); }
  }, [profile]);

  const states = useMemo(() => [...new Set(vestibulares.map(v => v.state).filter(Boolean))].sort(), [vestibulares]);
  const types = useMemo(() => [...new Set(vestibulares.map(v => v.exam_type).filter(Boolean))].sort(), [vestibulares]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return vestibulares
      .map(v => ({ v, status: vestStatus(v) }))
      .filter(({ v }) => !term || v.institution?.toLowerCase().includes(term) || v.exam_name?.toLowerCase().includes(term))
      .filter(({ v }) => stateFilter === 'all' || v.state === stateFilter)
      .filter(({ v }) => typeFilter === 'all' || v.exam_type === typeFilter)
      .filter(({ status }) => statusFilter === 'all' || status === statusFilter)
      .sort((a, b) => (a.v.registration_end || '9999') > (b.v.registration_end || '9999') ? 1 : -1);
  }, [vestibulares, search, stateFilter, typeFilter, statusFilter]);

  if (loading) return <Loader label="Carregando vestibulares..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Vestibulares', to: '/vestibulares' }]} />
      <PageHeader icon={GraduationCap} eyebrow="Vestibulares" title="Inscrições, prazos e notas de corte" subtitle="Acompanhe os principais processos seletivos em um só lugar." />

      {feedback && <div className="bg-primary/10 text-primary text-sm font-bold rounded-xl p-3 mb-4">{feedback}</div>}

      <Link to="/calendario" className="lito-btn-soft mb-5"><CalendarDays className="w-4 h-4" /> Abrir calendário de estudos</Link>

      {/* As datas e ações de agendamento continuam nos cartões abaixo. */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl mb-5 overflow-x-auto scrollbar-hide">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-colors ${tab === key ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
            <Icon className="w-4 h-4" />{label}
          </button>
        ))}
      </div>

      {tab === 'inscricoes' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-5">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar instituição ou processo" className="input pl-9" />
            </div>
            <select value={stateFilter} onChange={e => setStateFilter(e.target.value)} className="input">
              <option value="all">Todos os estados</option>
              {states.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="input">
              <option value="all">Todos os tipos</option>
              {types.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide">
            {[['all', 'Todos'], ['aberta', 'Abertas'], ['proxima', 'Próximas'], ['encerrada', 'Encerradas']].map(([v, l]) => (
              <button key={v} onClick={() => setStatusFilter(v)}
                className={`px-3 py-1.5 rounded-lg font-bold text-xs whitespace-nowrap ${statusFilter === v ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{l}</button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="bg-card border-2 border-dashed border-border rounded-2xl p-10 text-center">
              <ClipboardList className="w-10 h-10 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm font-bold mb-1">Nenhum vestibular cadastrado</p>
              <p className="text-xs text-muted-foreground">As inscrições aparecerão aqui assim que forem cadastradas com fontes oficiais.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map(({ v }) => (
                <VestibularCard key={v.id} v={v} addedKeys={addedKeys} onToggle={onToggle} onSetGoal={onSetGoal} isGoal={profile?.target_university === v.institution} />
              ))}
            </div>
          )}
        </>
      )}



      {tab === 'notas' && <CutScorePanel scores={scores} />}
    </div>
  );
}