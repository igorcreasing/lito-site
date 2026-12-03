import React from 'react';
import { Lock, Award, Rocket, Layers, Flame, Target, TrendingUp, AlertTriangle, Pen, FileText, RefreshCw, Trophy } from 'lucide-react';

const ICONS = {
  rocket: Rocket, layers: Layers, flame: Flame, target: Target, trending: TrendingUp,
  alert: AlertTriangle, pen: Pen, file: FileText, refresh: RefreshCw, trophy: Trophy, award: Award,
};

// Vibrant, "puffy" badge palettes per category — inspired by the Lito brand reference.
const PALETTE = {
  trilha:     { base: '#4ECDC4', light: '#B6ECE8', glow: 'rgba(78,205,196,0.45)' },
  flashcards: { base: '#6C63FF', light: '#C5C0FF', glow: 'rgba(108,99,255,0.45)' },
  sequencia:  { base: '#FFB347', light: '#FFD9A0', glow: 'rgba(255,179,71,0.45)' },
  questoes:   { base: '#3EC6FF', light: '#A8E2FF', glow: 'rgba(62,198,255,0.45)' },
  desempenho: { base: '#2ED98A', light: '#A6ECCB', glow: 'rgba(46,217,138,0.45)' },
  erros:      { base: '#FF6B6B', light: '#FFB8B8', glow: 'rgba(255,107,107,0.45)' },
  redacao:    { base: '#FF689D', light: '#FFB8D4', glow: 'rgba(255,104,157,0.45)' },
  simulados:  { base: '#7C5CFF', light: '#C9BCFF', glow: 'rgba(124,92,255,0.45)' },
};

const HEX = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

export default function AchievementBadge({ icon, category, earned = true, size = 64, shape = 'hex' }) {
  const pal = PALETTE[category] || PALETTE.flashcards;
  const Icon = ICONS[icon] || Award;
  const dim = { width: size, height: size };
  const isCircle = shape === 'circle';
  const clip = isCircle ? undefined : HEX;
  const radius = isCircle ? '9999px' : '0';

  if (!earned) {
    return (
      <div style={dim} className="relative">
        <div style={{ ...dim, clipPath: clip, borderRadius: radius, background: '#c9cfd6' }} />
        <div style={{ position: 'absolute', inset: size * 0.1, clipPath: clip, borderRadius: radius, background: 'linear-gradient(160deg,#b4bac2,#9aa1ab)' }} />
        <div className="absolute inset-0 flex items-center justify-center text-white/85">
          <Lock style={{ width: size * 0.3, height: size * 0.3 }} />
        </div>
      </div>
    );
  }

  return (
    <div style={dim} className="relative" >
      {/* glow */}
      <div style={{ position: 'absolute', inset: -size * 0.08, borderRadius: radius, background: pal.glow, filter: 'blur(6px)', opacity: 0.7, zIndex: 0 }} />
      {/* border ring */}
      <div style={{ ...dim, clipPath: clip, borderRadius: radius, background: pal.light, position: 'relative', zIndex: 1, boxShadow: '0 4px 8px rgba(0,0,0,0.12)' }} />
      {/* base */}
      <div style={{ position: 'absolute', inset: size * 0.1, clipPath: clip, borderRadius: radius, background: `linear-gradient(160deg, ${pal.base} 0%, ${pal.base} 55%, rgba(0,0,0,0.18) 100%)`, zIndex: 2 }} />
      {/* highlight */}
      <div style={{ position: 'absolute', inset: size * 0.1, clipPath: clip, borderRadius: radius, background: 'linear-gradient(155deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.05) 38%, transparent 50%)', zIndex: 3 }} />
      {/* icon */}
      <div className="absolute inset-0 flex items-center justify-center text-white" style={{ zIndex: 4 }}>
        <Icon style={{ width: size * 0.42, height: size * 0.42, filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.28))' }} />
      </div>
    </div>
  );
}