import React, { useEffect, useState } from 'react';

export default function ReadingProgress({ target }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = target.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setP(Math.min(100, Math.max(0, (-r.top / Math.max(1, total)) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [target]);
  return (
    <div data-no-print className="fixed left-0 md:left-20 lg:left-64 right-0 top-14 md:top-16 h-1 z-30 bg-transparent" role="progressbar" aria-label="Progresso de leitura" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full bg-primary transition-[width] duration-150" style={{ width: `${p}%` }} />
    </div>
  );
}