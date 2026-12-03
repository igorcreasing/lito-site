import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/ds/PageHeader';
import { useNavigate } from 'react-router-dom';
import { User, Palette, Bell, Shield, LogOut, Save, Type } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState('');
  const [fontScale, setFontScale] = useState('padrao');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [privacyStats, setPrivacyStats] = useState('todos');
  const [allowMessages, setAllowMessages] = useState('todos');
  const [allowFriendRequests, setAllowFriendRequests] = useState('todos');
  const [profileVisibility, setProfileVisibility] = useState('todos');
  const [showInRanking, setShowInRanking] = useState(true);
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [emailStudyReminders, setEmailStudyReminders] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        setUser(u);
        setFullName(u.full_name || '');
        const profiles = await base44.entities.StudentProfile.filter({ created_by_id: u.id });
        if (profiles.length > 0) {
          const p = profiles[0];
          setProfile(p);
          setFontScale(p.subtitle_size || 'padrao');
          setReduceMotion(p.reduce_motion || false);
          setUsername(p.username || '');
          setBio(p.bio || '');
          setPrivacyStats(p.privacy_stats || 'todos');
          setAllowMessages(p.allow_messages_from || 'todos');
          setAllowFriendRequests(p.allow_friend_requests || 'todos');
          setProfileVisibility(p.profile_visibility || 'todos');
          setShowInRanking(p.show_in_ranking !== false);
          setEmailNotifs(p.email_notifications !== false);
          setEmailStudyReminders(p.email_study_reminders !== false);
        }
      } catch (e) { console.error(e); }
    })();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
    document.documentElement.style.fontSize = fontScale === 'padrao' ? '16px' : fontScale === 'grande' ? '18px' : '20px';
  }, [reduceMotion, fontScale]);

  const save = async () => {
    setSaving(true); setSavedMsg('');
    try {
      await base44.auth.updateMe({ full_name: fullName });
      const data = { subtitle_size: fontScale, reduce_motion: reduceMotion, username, bio, privacy_stats: privacyStats, allow_messages_from: allowMessages, allow_friend_requests: allowFriendRequests, profile_visibility: profileVisibility, show_in_ranking: showInRanking, email_notifications: emailNotifs, email_study_reminders: emailStudyReminders };
      if (profile) await base44.entities.StudentProfile.update(profile.id, data);
      else { const created = await base44.entities.StudentProfile.create(data); setProfile(created); }
      setSavedMsg('Salvo com sucesso!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (e) { setSavedMsg('Erro ao salvar: ' + e.message); }
    finally { setSaving(false); }
  };

  const logout = async () => {
    await base44.auth.logout();
    window.location.href = '/';
  };

  return (
    <div className="max-w-3xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <PageHeader variant="plain" icon={User} eyebrow="Conta" title="Configurações" subtitle="Perfil, privacidade, notificações e aparência." />

      {/* Profile */}
      <Section icon={User} title="Perfil">
        <Field label="Nome">
          <input value={fullName} onChange={e => setFullName(e.target.value)} className="input" />
        </Field>
        {user?.email && <Field label="E-mail"><input value={user.email} disabled className="input opacity-60" /></Field>}
        <Field label="Nome de usuário">
          <input value={username} onChange={e => setUsername(e.target.value)} className="input" placeholder="@seu_usuario" />
        </Field>
        <Field label="Biografia (opcional)">
          <textarea value={bio} onChange={e => setBio(e.target.value)} className="input min-h-[80px] resize-y" placeholder="Conte um pouco sobre você e seus objetivos" />
        </Field>
      </Section>

      {/* Appearance */}
      <Section icon={Palette} title="Aparência">
        <Field label="Tema">
          <div className="flex gap-2">
            <button onClick={() => theme !== 'light' && toggleTheme()} className={`flex-1 p-3 rounded-xl border-2 font-bold text-sm ${theme === 'light' ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}>☀️ Claro</button>
            <button onClick={() => theme !== 'dark' && toggleTheme()} className={`flex-1 p-3 rounded-xl border-2 font-bold text-sm ${theme === 'dark' ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}>🌙 Escuro</button>
          </div>
        </Field>
        <Field label="Tamanho do texto">
          <div className="flex gap-2">
            {[['padrao','Padrão'],['grande','Grande'],['extra','Extra']].map(([v,l]) => (
              <button key={v} onClick={() => setFontScale(v)} className={`flex-1 p-3 rounded-xl border-2 font-bold text-sm ${fontScale === v ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}>{l}</button>
            ))}
          </div>
        </Field>
        <label className="flex items-center justify-between p-3 rounded-xl border-2 border-border">
          <span className="font-medium text-sm flex items-center gap-2"><Type className="w-4 h-4" /> Reduzir animações</span>
          <button onClick={() => setReduceMotion(r => !r)} className={`w-11 h-6 rounded-full transition-colors ${reduceMotion ? 'bg-primary' : 'bg-muted'}`}>
            <span className={`block w-5 h-5 bg-white rounded-full shadow transition-transform ${reduceMotion ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </label>
      </Section>

      {/* Notifications */}
      <Section icon={Bell} title="Notificações">
        <label className="flex items-center justify-between p-3 rounded-xl border-2 border-border">
          <span className="font-medium text-sm">Receber e-mails de atividade (amizade, mensagens, comunidade)</span>
          <button onClick={() => setEmailNotifs(v => !v)} className={`w-11 h-6 rounded-full transition-colors ${emailNotifs ? 'bg-primary' : 'bg-muted'}`}>
            <span className={`block w-5 h-5 bg-white rounded-full shadow transition-transform ${emailNotifs ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </label>
        <label className="flex items-center justify-between p-3 rounded-xl border-2 border-border">
          <span className="font-medium text-sm">Receber lembrete diário de estudo por e-mail</span>
          <button onClick={() => setEmailStudyReminders(v => !v)} className={`w-11 h-6 rounded-full transition-colors ${emailStudyReminders ? 'bg-primary' : 'bg-muted'}`}>
            <span className={`block w-5 h-5 bg-white rounded-full shadow transition-transform ${emailStudyReminders ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </label>
        <p className="text-[11px] text-muted-foreground">O lembrete diário chega pela manhã para quem ainda não estudou no dia.</p>
      </Section>

      {/* Privacy */}
      <Section icon={Shield} title="Privacidade">
        <Field label="Quem pode ver suas estatísticas">
          <PrivacySelect value={privacyStats} onChange={setPrivacyStats} />
        </Field>
        <Field label="Quem pode enviar mensagens">
          <PrivacySelect value={allowMessages} onChange={setAllowMessages} />
        </Field>
        <Field label="Quem pode enviar solicitações de amizade">
          <FriendRequestSelect value={allowFriendRequests} onChange={setAllowFriendRequests} />
        </Field>
        <Field label="Quem pode ver seu perfil">
          <PrivacySelect value={profileVisibility} onChange={setProfileVisibility} />
        </Field>
        <label className="flex items-center justify-between p-3 rounded-xl border-2 border-border">
          <span className="font-medium text-sm">Aparecer em rankings públicos</span>
          <button onClick={() => setShowInRanking(r => !r)} className={`w-11 h-6 rounded-full transition-colors ${showInRanking ? 'bg-primary' : 'bg-muted'}`}>
            <span className={`block w-5 h-5 bg-white rounded-full shadow transition-transform ${showInRanking ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </label>
      </Section>

      {/* Account */}
      <Section icon={Shield} title="Conta">
        <button onClick={logout} className="w-full p-3 rounded-xl border-2 border-border font-bold text-sm text-destructive hover:bg-destructive/10 transition-colors flex items-center justify-center gap-2">
          <LogOut className="w-4 h-4" /> Sair da conta
        </button>
        <button className="w-full p-3 rounded-xl border-2 border-border font-bold text-sm text-muted-foreground hover:bg-muted transition-colors">
          Excluir minha conta
        </button>
      </Section>

      {savedMsg && <p className="text-sm font-bold text-primary text-center mt-4">{savedMsg}</p>}

      <button onClick={save} disabled={saving} className="w-full mt-4 bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all flex items-center justify-center gap-2 disabled:opacity-60">
        <Save className="w-5 h-5" /> {saving ? 'Salvando...' : 'Salvar alterações'}
      </button>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <div className="bg-card border-2 border-border rounded-2xl p-4 mb-4">
      <h2 className="font-bold text-sm uppercase text-muted-foreground mb-3 flex items-center gap-2"><Icon className="w-4 h-4" /> {title}</h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-xs font-bold text-muted-foreground block mb-1">{label}</label>
      {children}
    </div>
  );
}

function PrivacySelect({ value, onChange }) {
  const opts = [['todos', 'Todos'], ['amigos', 'Apenas amigos'], ['ninguem', 'Ninguém']];
  return (
    <div className="flex gap-2">
      {opts.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)} className={`flex-1 p-2.5 rounded-xl border-2 font-bold text-sm ${value === v ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}>{l}</button>
      ))}
    </div>
  );
}

function FriendRequestSelect({ value, onChange }) {
  const opts = [['todos', 'Todos'], ['ninguem', 'Ninguém']];
  return (
    <div className="flex gap-2">
      {opts.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)} className={`flex-1 p-2.5 rounded-xl border-2 font-bold text-sm ${value === v ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}>{l}</button>
      ))}
    </div>
  );
}