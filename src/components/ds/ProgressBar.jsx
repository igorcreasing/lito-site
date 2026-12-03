import React from 'react';
import { motion } from 'framer-motion';

const TONES = {
  primary: 'bg-gradient-to-r from-primary to-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
};

export default function ProgressBar({ value = 0, tone = 'primary', marker, className = 'h-2.5' }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`relative w-full bg-muted rounded-full overflow-hidden ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={`h-full rounded-full ${TONES[tone]}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} />
      {marker != null && <span className="absolute top-0 bottom-0 w-0.5 bg-foreground/40" style={{ left: `${marker}%` }} />}
    </div>
  );
}