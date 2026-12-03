import React from 'react';
import { FlaskConical, Globe, Calculator, BookOpen, Atom, Leaf, Landmark, PenLine, Languages, Brain, Map, Dna, Music, Palette, Scale, Users } from 'lucide-react';

const ICONS = {
  flask: FlaskConical, 'flask-conical': FlaskConical, globe: Globe, calculator: Calculator, book: BookOpen,
  'book-open': BookOpen, atom: Atom, leaf: Leaf, landmark: Landmark, pen: PenLine, 'pen-line': PenLine,
  languages: Languages, brain: Brain, map: Map, dna: Dna, music: Music, palette: Palette, scale: Scale, users: Users,
};

// Renderiza o ícone da matéria: nome de ícone vira ícone real; emoji é mostrado como está.
export default function SubjectIcon({ icon, className = 'w-5 h-5' }) {
  const key = (icon || '').toLowerCase().trim();
  const Icon = ICONS[key];
  if (Icon) return <Icon className={className} />;
  if (!icon || /^[a-z-]+$/.test(key)) return <BookOpen className={className} />;
  return <span>{icon}</span>;
}