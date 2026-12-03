import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Send, MessageCircle, Pencil, Trash2, Eraser } from 'lucide-react';
import PageHeader from '@/components/ds/PageHeader';
import Loader from '@/components/ds/Loader';
import Breadcrumbs from '@/components/Breadcrumbs';
import SocialTabs from '@/components/SocialTabs';
import { Image } from '@/components/ui/image';

const convoId = (a, b) => [a, b].sort().join(':');

export default function Mensagens() {
  const [params, setParams] = useSearchParams();
  const [me, setMe] = useState(null);
  const [friends, setFriends] = useState([]);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [clearMap, setClearMap] = useState({});
  const endRef = useRef(null);

  const clearHistory = async () => {
    if (!me || !selectedId || !window.confirm('Apagar o histórico desta conversa só para você? A outra pessoa continuará vendo as mensagens.')) return;
    const now = new Date().toISOString();
    const existing = clearMap[convoId(me.id, selectedId)];
    if (existing) await base44.entities.ConversationClear.update(existing.id, { cleared_at: now });
    else await base44.entities.ConversationClear.create({ other_user_id: selectedId, cleared_at: now });
    load();
  };
  const selectedId = params.get('u');

  const load = async () => {
    try {
      const u = await base44.auth.me(); setMe(u);
      const fs = await base44.entities.Friendship.filter({});
      setFriends(fs.map(f => f.user_a_id === u.id ? { id: f.user_b_id, name: f.user_b_name, photo: f.user_b_photo_url } : { id: f.user_a_id, name: f.user_a_name, photo: f.user_a_photo_url }));
      const [msgs, clears] = await Promise.all([
        base44.entities.Message.list('-created_date', 1000),
        base44.entities.ConversationClear.filter({ created_by_id: u.id }),
      ]);
      const cut = {};
      clears.forEach(c => { cut[convoId(u.id, c.other_user_id)] = c; });
      setClearMap(cut);
      setMessages(msgs.filter(m => !cut[m.conversation_id] || (m.created_date || '') > cut[m.conversation_id].cleared_at));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    const unsub = base44.entities.Message.subscribe(() => { load(); });
    return unsub;
  }, []);

  const conversationMessages = selectedId && me ? messages.filter(m => m.conversation_id === convoId(me.id, selectedId)).sort((a, b) => (a.created_date || '').localeCompare(b.created_date || '')) : [];

  const lastMsg = (friendId) => {
    if (!me) return null;
    const cid = convoId(me.id, friendId);
    return messages.filter(m => m.conversation_id === cid).sort((a, b) => (b.created_date || '').localeCompare(a.created_date || ''))[0];
  };
  const unreadFrom = (friendId) => me ? messages.filter(m => m.conversation_id === convoId(me.id, friendId) && m.recipient_id === me.id && !m.read).length : 0;

  useEffect(() => {
    if (!selectedId || !me) return;
    const unread = messages.filter(m => m.conversation_id === convoId(me.id, selectedId) && m.recipient_id === me.id && !m.read);
    unread.forEach(m => base44.entities.Message.update(m.id, { read: true }).catch(() => {}));
  }, [selectedId, me, messages.length]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [conversationMessages.length]);

  const send = async () => {
    const text = draft.trim();
    if (!text || !selectedId || !me) return;
    setSending(true);
    try {
      await base44.functions.invoke('sendMessage', { recipientId: selectedId, content: text });
      setDraft(''); load();
    } catch (e) { console.error(e); }
    finally { setSending(false); }
  };

  const deleteMsg = async (id) => {
    try { await base44.entities.Message.delete(id); load(); } catch (e) { console.error(e); }
  };

  const saveEdit = async (id) => {
    const text = editDraft.trim();
    if (!text) return;
    try { await base44.entities.Message.update(id, { content: text }); setEditingId(null); load(); } catch (e) { console.error(e); }
  };

  if (loading) return <Loader label="Carregando mensagens..." />;

  const selectedFriend = friends.find(f => f.id === selectedId);
  const filteredFriends = friends.filter(f => f.name?.toLowerCase().includes(searchQ.toLowerCase()));

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Mensagens', to: '/mensagens' }]} />
      <PageHeader icon={MessageCircle} eyebrow="Comunidade" title="Mensagens" subtitle="Converse com seus amigos de estudo." />

      <SocialTabs />

      <div className="grid md:grid-cols-[300px_1fr] gap-4 h-[70vh]">
        <div className={`bg-card border-2 border-border rounded-2xl overflow-hidden flex flex-col ${selectedId ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-2 border-b border-border">
            <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Buscar amigo..." className="w-full px-3 py-2 rounded-xl border-2 border-border bg-background text-sm outline-none focus:border-primary" />
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredFriends.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6 px-3">Você não tem amigos ainda. Adicione alguém em Amigos.</p>
            ) : filteredFriends.map(f => {
              const last = lastMsg(f.id);
              const unread = unreadFrom(f.id);
              return (
                <button key={f.id} onClick={() => setParams({ u: f.id })} className={`w-full flex items-center gap-2 p-2.5 text-left hover:bg-muted transition-colors ${selectedId === f.id ? 'bg-primary/10' : ''}`}>
                  <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-muted">
                    {f.photo ? <Image src={f.photo} fittingType="fill" className="w-full h-full" /> : <div className="w-full h-full bg-primary/15 text-primary flex items-center justify-center font-extrabold">{(f.name || 'A')[0]}</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate">{f.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{last ? (last.sender_id === me.id ? 'Você: ' : '') + last.content : 'Toque para conversar'}</p>
                  </div>
                  {unread > 0 && <span className="min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">{unread}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`bg-card border-2 border-border rounded-2xl flex flex-col overflow-hidden ${selectedId ? 'flex' : 'hidden md:flex'}`}>
          {selectedFriend ? (
            <>
              <div className="flex items-center gap-2 p-3 border-b border-border">
                <button onClick={() => setParams({})} className="md:hidden text-muted-foreground"><ArrowLeft className="w-5 h-5" /></button>
                <Link to={`/perfil/${selectedFriend.id}`} className="w-9 h-9 rounded-xl overflow-hidden shrink-0 bg-muted">
                  {selectedFriend.photo ? <Image src={selectedFriend.photo} fittingType="fill" className="w-full h-full" /> : <div className="w-full h-full bg-primary/15 text-primary flex items-center justify-center font-extrabold">{(selectedFriend.name || 'A')[0]}</div>}
                </Link>
                <Link to={`/perfil/${selectedFriend.id}`} className="font-bold text-sm hover:underline flex-1 truncate">{selectedFriend.name}</Link>
                <button onClick={clearHistory} title="Apagar histórico só para mim" className="flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-destructive hover:bg-destructive/10 px-2.5 py-1.5 rounded-xl transition-colors">
                  <Eraser className="w-4 h-4" /> <span className="hidden sm:inline">Limpar histórico</span>
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-muted/20">
                {conversationMessages.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Diga olá! 👋</p>}
                {conversationMessages.map(m => {
                  const mine = m.sender_id === me.id;
                  const isEditing = editingId === m.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl text-sm ${mine ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-card border-2 border-border rounded-bl-sm'}`}>
                        {isEditing ? (
                          <div className="p-2 flex flex-col gap-2 min-w-[12rem]">
                            <input value={editDraft} onChange={e => setEditDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') saveEdit(m.id); }} autoFocus className="px-2 py-1.5 rounded-lg bg-background text-foreground border-2 border-border outline-none focus:border-primary text-sm" />
                            <div className="flex gap-1 justify-end">
                              <button onClick={() => setEditingId(null)} className="text-xs px-2 py-1 rounded-lg bg-muted text-muted-foreground font-bold">Cancelar</button>
                              <button onClick={() => saveEdit(m.id)} disabled={!editDraft.trim()} className="text-xs px-2 py-1 rounded-lg bg-primary-foreground text-primary font-bold disabled:opacity-50">Salvar</button>
                            </div>
                          </div>
                        ) : (
                          <div className="px-3 py-2">
                            <p className="whitespace-pre-line break-words">{m.content}</p>
                            {mine && (
                              <div className="flex gap-2.5 mt-1 text-[10px] opacity-80 justify-end">
                                <button onClick={() => { setEditingId(m.id); setEditDraft(m.content); }} className="flex items-center gap-0.5 hover:opacity-100"><Pencil className="w-3 h-3" /> Editar</button>
                                <button onClick={() => deleteMsg(m.id)} className="flex items-center gap-0.5 hover:opacity-100"><Trash2 className="w-3 h-3" /> Excluir</button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <div className="p-3 border-t border-border flex gap-2">
                <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') send(); }} placeholder="Mensagem..." className="flex-1 px-3 py-2.5 rounded-xl border-2 border-border bg-background outline-none focus:border-primary text-sm" />
                <button onClick={send} disabled={sending || !draft.trim()} className="w-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50"><Send className="w-5 h-5" /></button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center p-6">
              <div>
                <MessageCircle className="w-12 h-12 text-muted-foreground/40 mx-auto mb-2" />
                <p className="font-bold">Selecione um amigo</p>
                <p className="text-sm text-muted-foreground">Escolha uma conversa para começar a trocar mensagens.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}