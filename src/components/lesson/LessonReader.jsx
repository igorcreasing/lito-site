import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ArrowRight, Highlighter, X } from 'lucide-react';
import { parseLesson, extractBody } from '@/lib/lessonParser';
import useOffsetHighlights from '@/hooks/useOffsetHighlights';
import LessonBlock from '@/components/lesson/LessonBlock';
import { TocSidebar, TocMobile, useActiveSection } from '@/components/lesson/LessonToc';
import ReadingProgress from '@/components/lesson/ReadingProgress';

export default function LessonReader({ topic, header }) {
  const [md, setMd] = useState(null);
  const [error, setError] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    fetch(topic.long_content_url).then(r => r.text()).then(t => setMd(extractBody(t))).catch(() => setError(true));
  }, [topic.long_content_url]);

  const lesson = useMemo(() => (md ? parseLesson(md) : { intro: [], sections: [] }), [md]);
  const active = useActiveSection(lesson.sections.map(s => s.id));
  const hl = useOffsetHighlights(ref, `aprender_hl2_${topic.id}`, !!md);
  const [btn, setBtn] = useState(null);

  useEffect(() => {
    const h = () => {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 2 && ref.current?.contains(sel.anchorNode) && !sel.anchorNode.parentElement?.closest('[data-hl-skip]')) {
        const r = sel.getRangeAt(0).getBoundingClientRect();
        setBtn({ top: Math.max(64, r.top - 48), left: r.left + r.width / 2 });
      } else setBtn(null);
    };
    document.addEventListener('selectionchange', h);
    return () => document.removeEventListener('selectionchange', h);
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8">
      <ReadingProgress target={ref} />
      <div className="lg:grid lg:grid-cols-[1fr_240px] lg:gap-10">
        <div className="min-w-0 max-w-[760px]">
          {header}
          <div className="flex items-start gap-2 bg-yellow-400/10 text-yellow-700 dark:text-yellow-500 px-4 py-2.5 rounded-xl text-sm mb-4 border border-yellow-400/30" data-no-print>
            <Highlighter className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-medium">Selecione qualquer trecho do texto para grifar com o marca-texto.</span>
          </div>
          {hl.items.length > 0 && (
            <div className="bg-card border-2 border-yellow-400/30 rounded-2xl p-4 mb-4" data-no-print>
              <p className="text-xs font-bold uppercase text-muted-foreground mb-2">Trechos grifados ({hl.items.length})</p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {hl.items.map((h, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <span className="flex-1 line-clamp-2 bg-yellow-200/40 dark:bg-yellow-500/20 px-1.5 rounded">{h.text}</span>
                    <button onClick={() => hl.remove(i)} className="text-muted-foreground hover:text-destructive shrink-0" aria-label="Remover grifo"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <TocMobile sections={lesson.sections} active={active} />

          {error && <p className="text-muted-foreground">Não foi possível carregar a aula. Verifique a conexão e recarregue a página.</p>}
          {!md && !error && <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>}

          <article ref={ref}>
            {lesson.intro.map((b, i) => <LessonBlock key={`i${i}`} block={b} />)}
            {lesson.sections.map(s => (
              <section key={s.id} id={s.id} className="scroll-mt-24 pt-6">
                {!s.plain && <h2 className="font-heading text-xl md:text-2xl font-extrabold mb-3 pb-2 border-b border-border">{s.num}. {s.title}</h2>}
                {s.blocks.map((b, i) => <LessonBlock key={i} block={b} />)}
              </section>
            ))}
          </article>

          <div className="sticky bottom-20 md:bottom-2 mt-8 z-30" data-no-print>
            <p className="text-center text-sm text-muted-foreground mb-2 bg-background/80 rounded-lg">Já estudou? Teste seus conhecimentos na trilha.</p>
            <Link to={`/trilhas/${topic.subject_id}/${topic.id}`}
              className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_4px_0_hsl(88_50%_30%)] active:translate-y-0.5 transition-all">
              <GraduationCap className="w-5 h-5" /> Continuar para a trilha <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
        <TocSidebar sections={lesson.sections} active={active} />
      </div>

      {btn && (
        <button onMouseDown={e => e.preventDefault()} onClick={() => { hl.addFromSelection(); setBtn(null); }} style={{ top: btn.top, left: btn.left }}
          className="fixed z-50 -translate-x-1/2 flex items-center gap-1.5 px-3 py-2 bg-yellow-400 text-yellow-950 font-bold text-xs rounded-xl shadow-lg">
          <Highlighter className="w-3.5 h-3.5" /> Grifar
        </button>
      )}
    </div>
  );
}