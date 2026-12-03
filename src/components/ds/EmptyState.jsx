import React from 'react';
import { Link } from 'react-router-dom';

// Estado vazio com composição geométrica do Lito (cristais).
export default function EmptyState({ icon: Icon, title, description, actionLabel, to, onAction }) {
  return (
    <div className="lito-card lito-dots p-8 md:p-10 text-center flex flex-col items-center">
      <div className="relative w-24 h-24 mb-5">
        <div className="absolute inset-3 rotate-45 rounded-3xl lito-hero opacity-90" />
        <div className="absolute -right-1 top-0 w-6 h-6 rotate-45 rounded-lg bg-accent/40" />
        <div className="absolute -left-1 bottom-1 w-4 h-4 rotate-45 rounded-md bg-warning/60" />
        {Icon && <Icon className="absolute inset-0 m-auto w-9 h-9 text-white" />}
      </div>
      <h3 className="lito-title text-lg mb-1">{title}</h3>
      {description && <p className="text-sm text-muted-foreground max-w-sm mb-5">{description}</p>}
      {actionLabel && (to
        ? <Link to={to} className="lito-btn-primary">{actionLabel}</Link>
        : <button onClick={onAction} className="lito-btn-primary">{actionLabel}</button>)}
    </div>
  );
}