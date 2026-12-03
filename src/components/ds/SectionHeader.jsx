import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function SectionHeader({ title, icon: Icon, to, linkLabel = 'Ver todos' }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="lito-title text-lg md:text-xl flex items-center gap-2">
        {Icon && <Icon className="w-5 h-5 text-primary" />}{title}
      </h2>
      {to && <Link to={to} className="text-sm font-bold text-primary flex items-center gap-1 hover:gap-1.5 transition-all">{linkLabel} <ArrowRight className="w-4 h-4" /></Link>}
    </div>
  );
}