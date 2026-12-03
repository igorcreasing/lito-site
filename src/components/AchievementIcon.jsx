import React from 'react';
import { Award, Rocket, Layers, Flame, Target, TrendingUp, AlertTriangle, Pen, FileText, RefreshCw, Trophy } from 'lucide-react';

const ICONS = {
  rocket: Rocket,
  layers: Layers,
  flame: Flame,
  target: Target,
  trending: TrendingUp,
  alert: AlertTriangle,
  pen: Pen,
  file: FileText,
  refresh: RefreshCw,
  trophy: Trophy,
};

export default function AchievementIcon({ name, className = 'w-6 h-6' }) {
  const Icon = ICONS[name] || Award;
  return <Icon className={className} />;
}