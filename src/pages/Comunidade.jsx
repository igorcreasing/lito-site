import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/ds/PageHeader';
import EmptyState from '@/components/ds/EmptyState';
import Loader from '@/components/ds/Loader';
import { Link } from 'react-router-dom';
import { Heart, MessageSquare, Trash2, Send, X, Users } from 'lucide-react';
import { Image } from '@/components/ui/image';
import Breadcrumbs from '@/components/Breadcrumbs';
import SocialTabs from '@/components/SocialTabs';
import PostImage from '@/components/community/PostImage';

async function notify(recipientId, type, text, link) {
  if (!recipientId) return;
  try {
    const u = await base44.auth.me();
    if (recipientId === u.id) return;
    await base44.entities.Notification.create({ recipient_id: recipientId, type, text, link, read: false });
    await base44.functions.invoke('sendSocialEmail', { recipientId, type, link });
  } catch (e) { console.error(e); }
}

function PostAvatar({ name, photoUrl, to, sizeClass }) {
  const inner = photoUrl
    ? <div className={`${sizeClass} rounded-xl overflow-hidden shrink-0 bg-muted`}><Image src={photoUrl} fittingType="fill" className="w-full h-full" /></div>
    : <div className={`${sizeClass} rounded-xl bg-primary/15 text-primary flex items-center justify-center font-extrabold shrink-0`}>{(name || 'A')[0].toUpperCase()}</div>;
  return <Link to={to} className="hover:opacity-80 transition-opacity">{inner}</Link>;
}

export default function Comunidade() {
  const [user, setUser] = useState(null);
  const [myPhoto, setMyPhoto] = useState('');
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [likes, setLikes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [posting, setPosting] = useState(false);
  const [busy, setBusy] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [drafts, setDrafts] = useState({});

  const load = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      const [p, c, l, s, profs] = await Promise.all([
        base44.entities.Post.list('-created_date', 100),
        base44.entities.Comment.list('-created_date', 500),
        base44.entities.Like.list('-created_date', 500),
        base44.entities.Subject.list('order', 50),
        base44.entities.StudentProfile.filter({ created_by_id: u.id }),
      ]);
      setPosts(p); setComments(c); setLikes(l); setSubjects(s);
      setMyPhoto(profs[0]?.photo_url || '');
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const toggleLike = async (post) => {
    if (busy[post.id]) return;
    setBusy(b => ({ ...b, [post.id]: true }));
    try {
      const mine = likes.filter(l => l.post_id === post.id && l.created_by_id === user?.id);
      const wasLiked = mine.length > 0;
      await Promise.all(mine.map(l => base44.entities.Like.delete(l.id)));
      if (!wasLiked) {
        await base44.entities.Like.create({ post_id: post.id, author_name: user?.full_name || 'Aluno' });
        await notify(post.created_by_id, 'like', `${user?.full_name || 'Alguém'} curtiu sua publicação`, '/comunidade');
      }
      load();
    } catch (e) { console.error(e); }
    finally { setBusy(b => ({ ...b, [post.id]: false })); }
  };

  const submitPost = async () => {
    if (!content.trim()) return;
    setPosting(true);
    let image_url = '';
    if (imageFile) {
      try { const r = await base44.integrations.Core.UploadFile({ file: imageFile }); image_url = r.file_url; }
      catch (e) { console.error(e); }
    }
    await base44.entities.Post.create({ content, image_url, subject_name: subjectName, author_name: user?.full_name || 'Aluno', author_photo_url: myPhoto });
    setContent(''); setSubjectName(''); setImageFile(null);
    setPosting(false); load();
  };

  const submitComment = async (postId) => {
    const text = (drafts[postId] || '').trim();
    if (!text) return;
    await base44.entities.Comment.create({ post_id: postId, content: text, author_name: user?.full_name || 'Aluno', author_photo_url: myPhoto });
    const post = posts.find(p => p.id === postId);
    if (post) await notify(post.created_by_id, 'comment', `${user?.full_name || 'Alguém'} comentou sua publicação`, '/comunidade');
    setDrafts(d => ({ ...d, [postId]: '' }));
    load();
  };

  const deletePost = async (post) => { await base44.entities.Post.delete(post.id); load(); };

  if (loading) return <Loader label="Carregando comunidade..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Comunidade', to: '/comunidade' }]} />
      <PageHeader icon={Users} eyebrow="Comunidade" title="Estude junto" subtitle="Compartilhe sua jornada, tire dúvidas e motive outros estudantes." />

      <SocialTabs />

      <div className="lito-card p-5 mb-6">
        <div className="flex gap-3">
          <PostAvatar name={user?.full_name} photoUrl={null} to="/perfil" sizeClass="w-10 h-10" />
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Compartilhe uma conquista, dúvida ou dica de estudo..." className="flex-1 bg-muted/50 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/30 resize-y min-h-[88px] text-sm" />
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-border">
          <select value={subjectName} onChange={e => setSubjectName(e.target.value)} className="text-sm rounded-xl border-2 border-border bg-background px-3 py-2 font-bold outline-none">
            <option value="">Sem matéria</option>
            {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
          <label className="text-sm font-bold px-3 py-2 rounded-xl border-2 border-border cursor-pointer hover:text-primary flex items-center gap-1">
            📷 Imagem
            <input type="file" accept="image/*" className="hidden" onChange={e => setImageFile(e.target.files?.[0] || null)} />
          </label>
          {imageFile && <span className="text-xs text-muted-foreground flex items-center gap-1">{imageFile.name} <button onClick={() => setImageFile(null)}><X className="w-3.5 h-3.5" /></button></span>}
          <button onClick={submitPost} disabled={posting || !content.trim()} className="ml-auto lito-btn-primary py-2.5 text-sm">
            <Send className="w-4 h-4" /> {posting ? 'Enviando...' : 'Publicar'}
          </button>
        </div>
      </div>

      {posts.length === 0 ? (
        <EmptyState icon={Users} title="Ainda não há publicações" description="Seja o primeiro a compartilhar algo com a comunidade!" />
      ) : (
        <div className="space-y-3">
          {posts.map(post => {
            const postLikes = likes.filter(l => l.post_id === post.id);
            const postComments = comments.filter(c => c.post_id === post.id).sort((a, b) => (a.created_date || '').localeCompare(b.created_date || ''));
            const liked = postLikes.some(l => l.created_by_id === user?.id);
            const isOwn = post.created_by_id === user?.id;
            return (
              <div key={post.id} className="lito-card p-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <PostAvatar name={post.author_name} photoUrl={post.author_photo_url} to={`/perfil/${post.created_by_id}`} sizeClass="w-9 h-9" />
                    <div>
                      <Link to={`/perfil/${post.created_by_id}`} className="font-bold text-sm leading-tight hover:underline">{post.author_name || 'Aluno'}</Link>
                      <p className="text-[11px] text-muted-foreground">{new Date(post.created_date || Date.now()).toLocaleString('pt-BR')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {post.subject_name && <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary">{post.subject_name}</span>}
                    {isOwn && <button onClick={() => deletePost(post)} className="text-muted-foreground hover:text-red-500"><Trash2 className="w-4 h-4" /></button>}
                  </div>
                </div>
                <p className="text-sm whitespace-pre-line mb-3">{post.content}</p>
                {post.image_url && <PostImage key={post.image_url} src={post.image_url} />}
                <div className="flex items-center gap-4 text-sm">
                  <button onClick={() => toggleLike(post)} disabled={busy[post.id]} className={`flex items-center gap-1.5 font-bold transition-colors disabled:opacity-50 ${liked ? 'text-red-500' : 'text-muted-foreground hover:text-primary'}`}>
                    <Heart className={`w-5 h-5 ${liked ? 'fill-red-500' : ''}`} /> {postLikes.length}
                  </button>
                  <button onClick={() => setOpenComments(o => ({ ...o, [post.id]: !o[post.id] }))} className="flex items-center gap-1.5 font-bold text-muted-foreground hover:text-primary">
                    <MessageSquare className="w-5 h-5" /> {postComments.length}
                  </button>
                </div>
                {openComments[post.id] && (
                  <div className="mt-3 pt-3 border-t border-border space-y-2">
                    {postComments.map(c => (
                      <div key={c.id} className="flex gap-2">
                        <PostAvatar name={c.author_name} photoUrl={c.author_photo_url} to={`/perfil/${c.created_by_id}`} sizeClass="w-7 h-7" />
                        <div className="bg-muted/50 rounded-xl px-3 py-2 flex-1">
                          <Link to={`/perfil/${c.created_by_id}`} className="font-bold text-xs hover:underline">{c.author_name || 'Aluno'}</Link>
                          <p className="text-sm">{c.content}</p>
                        </div>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input value={drafts[post.id] || ''} onChange={e => setDrafts(d => ({ ...d, [post.id]: e.target.value }))} placeholder="Escreva um comentário..." className="flex-1 rounded-xl border-2 border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" onKeyDown={e => { if (e.key === 'Enter') submitComment(post.id); }} />
                      <button onClick={() => submitComment(post.id)} className="px-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm"><Send className="w-4 h-4" /></button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}