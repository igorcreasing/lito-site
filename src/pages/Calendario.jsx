import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { ChevronLeft, ChevronRight, Plus, Clock, Flame, Trash2, X, BookOpen, Calendar as CalendarIcon, CalendarPlus, Check, Loader2, RefreshCw, Pencil } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { todayLocal, localDateString } from '@/lib/dateUtils';
import CalendarScheduleButton from '@/components/CalendarScheduleButton';
import { useStats } from '@/components/StatsProvider';

const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function Calendario() {
  const [attempts, setAttempts] = useState([]);
  const [progress, setProgress] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const { stats } = useStats();
  const [cursor, setCursor] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', subject_name: '', date: '', time: '19:00', duration_min: 60, description: '' });
  const [loading, setLoading] = useState(true);
  const [gcalConnected, setGcalConnected] = useState(false);
  const [gcalChecking, setGcalChecking] = useState(true);
  const [gcalSyncing, setGcalSyncing] = useState(null);
  const [fullSyncing, setFullSyncing] = useState(false);
  const [autoSynced, setAutoSynced] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [formMode, setFormMode] = useState('create');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const u = await base44.auth.me();
      const [a, p, s, subs, q] = await Promise.all([
        base44.entities.QuestionAttempt.filter({ created_by_id: u.id }),
        base44.entities.UserProgress.filter({ created_by_id: u.id }),
        base44.entities.StudySession.filter({ created_by_id: u.id }),
        base44.entities.Subject.list('order', 50),
        base44.entities.Question.list('-created_date', 500),
      ]);
      setAttempts(a); setProgress(p); setSessions(s); setSubjects(subs); setQuestions(q);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const GCAL_ID = '6a9b1e37902e877e1bc39740';
  const checkGCal = async () => {
    try { const r = await base44.functions.invoke('checkCalendarConnection', {}); const d = r?.data ?? r; setGcalConnected(!!d?.connected); }
    catch (e) { setGcalConnected(false); }
    finally { setGcalChecking(false); }
  };
  useEffect(() => { checkGCal(); }, []);
  const runFullSync = async (silent = false) => {
    setFullSyncing(true);
    try {
      const r = await base44.functions.invoke('syncCalendar', {});
      const d = r?.data ?? r;
      await load();
      if (!silent) { setSyncMsg(`Sincronizado: ${d?.imported || 0} importados · ${d?.pushed || 0} enviados · ${d?.removed || 0} removidos`); setTimeout(() => setSyncMsg(''), 4000); }
    } catch (e) {
      if (!silent) { setSyncMsg('Erro na sincronização — tente reconectar o Google Agenda'); setTimeout(() => setSyncMsg(''), 5000); }
    } finally {
      setFullSyncing(false); setAutoSynced(true);
    }
  };
  useEffect(() => { if (gcalConnected && !autoSynced) runFullSync(true); }, [gcalConnected]);
  const handleConnectGCal = async () => {
    try {
      const url = await base44.connectors.connectAppUser(GCAL_ID);
      const popup = window.open(url, '_blank');
      const timer = setInterval(() => { if (!popup || popup.closed) { clearInterval(timer); setTimeout(checkGCal, 800); } }, 500);
    } catch (e) { console.error(e); }
  };
  const handleDisconnectGCal = async () => {
    try { await base44.connectors.disconnectAppUser(GCAL_ID); setGcalConnected(false); } catch (e) { console.error(e); }
  };
  const handleReconnectGCal = async () => {
    try { await base44.connectors.disconnectAppUser(GCAL_ID); } catch (e) {}
    setGcalConnected(false);
    handleConnectGCal();
  };
  const syncOne = async (s) => {
    setGcalSyncing(s.id);
    setSyncMsg('');
    try { await base44.functions.invoke('syncSessionToCalendar', { session_id: s.id, title: s.title, date: s.date, time: s.time, duration_min: s.duration_min, description: s.description }); load(); }
    catch (e) { setSyncMsg('Não foi possível sincronizar. Reconecte o Google Agenda se persistir.'); setTimeout(() => setSyncMsg(''), 5000); }
    finally { setGcalSyncing(null); }
  };

  const subjectById = Object.fromEntries(subjects.map(s => [s.id, s]));
  const qById = Object.fromEntries(questions.map(q => [q.id, q]));
  const dayInfo = {};
  const addStudy = (date, subjectName, seconds = 0) => {
    if (!date) return;
    if (!dayInfo[date]) dayInfo[date] = { studied: true, subjects: {}, count: 0, minutes: 0 };
    dayInfo[date].count++;
    if (subjectName) dayInfo[date].subjects[subjectName] = (dayInfo[date].subjects[subjectName] || 0) + 1;
    if (seconds) dayInfo[date].minutes += seconds;
  };
  attempts.forEach(a => {
    const q = qById[a.question_id];
    const sub = subjectById[a.subject_id || q?.subject_id];
    addStudy(a.attempt_date, sub?.name, a.time_spent || 0);
  });
  progress.forEach(p => { if (p.last_studied_date) addStudy(p.last_studied_date, subjectById[p.subject_id]?.name); });

  const sessionByDate = {};
  sessions.forEach(s => { (sessionByDate[s.date] = sessionByDate[s.date] || []).push(s); });

  const todayStr = todayLocal();
  const streak = stats?.streak_days ?? 0;

  const year = cursor.getFullYear(), month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day));

  const openCreate = () => {
    setForm({ title: '', subject_name: '', date: '', time: '19:00', duration_min: 60, description: '' });
    setFormMode('create'); setEditingId(null); setShowForm(true);
  };
  const openEdit = (s) => {
    setForm({ title: s.title || '', subject_name: s.subject_name || '', date: s.date || '', time: s.time || '19:00', duration_min: s.duration_min || 60, description: s.description || '' });
    setFormMode('edit'); setEditingId(s.id); setShowForm(true);
  };
  const saveSession = async () => {
    if (!form.title.trim() || !form.date) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title, subject_name: form.subject_name, date: form.date, time: form.time,
        duration_min: Number(form.duration_min) || 60, description: form.description,
      };
      if (formMode === 'edit' && editingId) {
        const prev = sessions.find(x => x.id === editingId);
        await base44.entities.StudySession.update(editingId, payload);
        if (gcalConnected && prev?.google_event_id) {
          try { await base44.functions.invoke('updateCalendarEvent', { event_id: prev.google_event_id, ...payload }); } catch (e) { console.error(e); }
        }
      } else {
        const created = await base44.entities.StudySession.create(payload);
        if (gcalConnected) {
          try { await base44.functions.invoke('syncSessionToCalendar', { session_id: created.id, ...payload }); } catch (e) { setSyncMsg('Não foi possível sincronizar com o Google Agenda.'); setTimeout(() => setSyncMsg(''), 5000); }
        }
      }
      setForm({ title: '', subject_name: '', date: '', time: '19:00', duration_min: 60, description: '' });
      setShowForm(false); load();
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };
  const deleteSession = async (s) => {
    if (s.google_event_id && gcalConnected) {
      try { await base44.functions.invoke('deleteCalendarEvent', { event_id: s.google_event_id }); } catch (e) { console.error(e); }
    }
    await base44.entities.StudySession.delete(s.id); load();
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  const selInfo = selectedDay ? dayInfo[selectedDay] : null;
  const selSessions = selectedDay ? (sessionByDate[selectedDay] || []) : [];
  const upcoming = sessions.filter(s => s.date >= todayStr).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Calendário', to: '/calendario' }]} />
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-7 h-7 text-primary" />
          <h1 className="font-heading text-2xl md:text-3xl font-extrabold">Calendário de Estudos</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 bg-orange-500/10 text-orange-500 px-3 py-1.5 rounded-xl font-bold text-sm"><Flame className="w-4 h-4" /> {streak} dias</span>
          <button onClick={openCreate} className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> Agendar</button>
        </div>
      </div>

      <div className="bg-card border-2 border-border rounded-2xl p-4 mb-4 flex items-center gap-3 flex-wrap">
        <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center"><CalendarPlus className="w-5 h-5" /></div>
        <div className="flex-1 min-w-[160px]">
          <p className="font-bold text-sm">Sincronização com Google Agenda</p>
          <p className="text-xs text-muted-foreground">{gcalChecking ? 'Verificando...' : gcalConnected ? 'Conectado — sincronização bidirecional ativa' : 'Não conectado'}</p>
          {syncMsg && <p className="text-[11px] text-primary font-bold mt-0.5">{syncMsg}</p>}
        </div>
        {gcalChecking ? <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /> : gcalConnected ? (
          <div className="flex items-center gap-2">
            <button onClick={() => runFullSync(false)} disabled={fullSyncing} className="px-3 py-2 rounded-xl border-2 border-border font-bold text-sm hover:bg-muted flex items-center gap-1.5 disabled:opacity-50">
              {fullSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Sincronizar
            </button>
            <button onClick={handleReconnectGCal} className="px-3 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-sm">Reconectar</button>
            <button onClick={handleDisconnectGCal} className="px-3 py-2 rounded-xl border-2 border-border font-bold text-sm hover:bg-muted">Desconectar</button>
          </div>
        ) : (
          <button onClick={handleConnectGCal} className="px-3 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-sm">Conectar</button>
        )}
      </div>

      <div className="bg-card border-2 border-border rounded-2xl p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="w-9 h-9 rounded-xl hover:bg-muted flex items-center justify-center"><ChevronLeft className="w-5 h-5" /></button>
          <h2 className="font-heading font-extrabold text-lg capitalize">{cursor.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h2>
          <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="w-9 h-9 rounded-xl hover:bg-muted flex items-center justify-center"><ChevronRight className="w-5 h-5" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WD.map(w => <div key={w} className="text-[11px] font-bold text-muted-foreground py-1">{w}</div>)}
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const ds = localDateString(d);
            const info = dayInfo[ds];
            const hasSession = !!(sessionByDate[ds]?.length);
            const today = ds === todayStr;
            return (
              <button key={i} onClick={() => setSelectedDay(ds)} className={`relative aspect-square rounded-xl text-sm font-bold flex flex-col items-center justify-center border-2 transition-colors
                ${selectedDay === ds ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-muted'}
                ${info?.studied ? 'bg-emerald-500/15 text-emerald-600' : 'text-foreground'}
                ${today ? 'ring-2 ring-primary/40' : ''}`}>
                {d.getDate()}
                <div className="flex gap-0.5 mt-0.5">
                  {info?.studied && <span className="w-1 h-1 rounded-full bg-emerald-500" />}
                  {hasSession && <span className="w-1 h-1 rounded-full bg-primary" />}
                </div>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3 mt-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Estudou</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary" /> Sessão agendada</span>
        </div>
      </div>

      {selectedDay && (
        <div className="bg-card border-2 border-border rounded-2xl p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold capitalize">{new Date(selectedDay + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
            <button onClick={() => setSelectedDay(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
          </div>
          {selInfo ? (
            <>
              <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                <div className="bg-muted/40 rounded-xl p-2"><p className="font-extrabold">{selInfo.count}</p><p className="text-[10px] text-muted-foreground">Atividades</p></div>
                <div className="bg-muted/40 rounded-xl p-2"><p className="font-extrabold">{Math.round(selInfo.minutes / 3600 * 10) / 10}h</p><p className="text-[10px] text-muted-foreground">Tempo</p></div>
                <div className="bg-muted/40 rounded-xl p-2"><p className="font-extrabold">{Object.keys(selInfo.subjects).length}</p><p className="text-[10px] text-muted-foreground">Matérias</p></div>
              </div>
              {Object.keys(selInfo.subjects).length > 0 && (
                <div className="space-y-1.5 mb-2">
                  <p className="text-xs font-bold text-muted-foreground uppercase">Matérias estudadas</p>
                  {Object.entries(selInfo.subjects).map(([name, count]) => (
                    <div key={name} className="flex items-center gap-2 text-sm"><BookOpen className="w-4 h-4 text-primary" /> <span className="flex-1">{name}</span><span className="text-xs text-muted-foreground">{count}</span></div>
                  ))}
                </div>
              )}
            </>
          ) : <p className="text-sm text-muted-foreground mb-2">Nenhum registro de estudo neste dia.</p>}
          {selSessions.length > 0 && (
            <div className="space-y-1.5 mt-3 pt-3 border-t border-border">
              <p className="text-xs font-bold text-muted-foreground uppercase">Sessões agendadas</p>
              {selSessions.map(s => (
                <div key={s.id} className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-primary" /> <span className="flex-1">{s.title}{s.time ? ` · ${s.time}` : ''}{s.duration_min ? ` · ${s.duration_min}min` : ''}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEdit(s)} className="text-muted-foreground hover:text-primary"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => deleteSession(s)} className="text-muted-foreground hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="bg-card border-2 border-border rounded-2xl p-4">
        <h3 className="font-bold mb-3">Próximas sessões</h3>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma sessão agendada. Clique em "Agendar".</p>
        ) : (
          <div className="space-y-2">
            {upcoming.map(s => (
              <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl border-2 border-border flex-wrap">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-extrabold text-xs leading-tight text-center">
                  {new Date(s.date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </div>
                <div className="flex-1 min-w-[140px]">
                  <p className="font-bold text-sm truncate">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{s.subject_name || 'Geral'} · {s.time || '--:--'} · {s.duration_min}min</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {gcalConnected ? (
                    s.synced_google ? (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> No Google Agenda</span>
                    ) : (
                      <button onClick={() => syncOne(s)} disabled={gcalSyncing === s.id} className="px-3 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center gap-1 disabled:opacity-50">
                        {gcalSyncing === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarPlus className="w-3.5 h-3.5" />} Sincronizar
                      </button>
                    )
                  ) : (
                    <CalendarScheduleButton title={`Estudar ${s.title}`} description={s.description || s.subject_name || 'Sessão de estudo no Lito'} durationMin={s.duration_min || 60} date={s.date} time={s.time} className="!py-2 !px-3 text-xs" />
                  )}
                  <button onClick={() => openEdit(s)} className="w-8 h-8 rounded-xl border-2 border-border flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-primary" title="Editar"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => deleteSession(s)} className="w-8 h-8 rounded-xl border-2 border-border flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-red-500" title="Excluir"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative bg-card border-2 border-border rounded-2xl p-5 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-extrabold text-lg">{formMode === 'edit' ? 'Editar sessão' : 'Agendar sessão'}</h3>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Título (ex: Matemática - Funções)" className="input" />
              <select value={form.subject_name} onChange={e => setForm(f => ({ ...f, subject_name: e.target.value }))} className="input">
                <option value="">Matéria (opcional)</option>
                {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="input" />
                <input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} className="input" />
              </div>
              <input type="number" min="15" value={form.duration_min} onChange={e => setForm(f => ({ ...f, duration_min: e.target.value }))} placeholder="Duração (min)" className="input" />
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Descrição (opcional)" className="input min-h-[60px] resize-y" />
              <button onClick={saveSession} disabled={(!form.title || !form.date) || saving} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold disabled:opacity-50 flex items-center justify-center gap-2">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} {formMode === 'edit' ? 'Salvar alterações' : 'Confirmar agendamento'}
              </button>
              <p className="text-[11px] text-muted-foreground text-center">Sessões conectadas ao Google Agenda são sincronizadas automaticamente.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}