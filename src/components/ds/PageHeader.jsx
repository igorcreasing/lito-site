import React from 'react';

// Cabeçalho padrão das páginas, na mesma linguagem do hero da Home.
export default function PageHeader({ icon: Icon, eyebrow, title, subtitle, children, variant = 'hero' }) {
  if (variant === 'plain') {
    return (
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          {Icon && <span className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center"><Icon className="w-6 h-6" /></span>}
          <div>
            {eyebrow && <p className="lito-eyebrow text-primary">{eyebrow}</p>}
            <h1 className="lito-title text-2xl md:text-3xl">{title}</h1>
            {subtitle && <p className="text-muted-foreground text-sm md:text-base">{subtitle}</p>}
          </div>
        </div>
        {children}
      </div>
    );
  }
  return (
    <div className="relative overflow-hidden rounded-3xl lito-hero text-white p-6 md:p-8 mb-6">
      <div className="absolute -right-10 -top-10 w-40 h-40 rotate-45 rounded-3xl bg-white/10" />
      <div className="absolute right-20 -bottom-12 w-24 h-24 rotate-45 rounded-2xl bg-white/10" />
      <div className="absolute right-6 bottom-6 w-10 h-10 rotate-45 rounded-xl bg-white/15 hidden md:block" />
      <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="flex items-start gap-4">
          {Icon && <span className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center shrink-0"><Icon className="w-7 h-7" /></span>}
          <div>
            {eyebrow && <p className="lito-eyebrow text-white/75 mb-1">{eyebrow}</p>}
            <h1 className="lito-title text-2xl md:text-4xl">{title}</h1>
            {subtitle && <p className="text-white/85 mt-1 max-w-xl">{subtitle}</p>}
          </div>
        </div>
        {children && <div className="relative flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}