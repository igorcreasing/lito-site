import React from 'react';
import { CalendarPlus } from 'lucide-react';

function fmt(d) {
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

export default function CalendarScheduleButton({ title, description, durationMin = 30, date, time, className = '' }) {
  const handleClick = () => {
    let start;
    if (date) {
      const [hh, mm] = (time || '19:00').split(':').map(Number);
      start = new Date(date + 'T00:00:00');
      start.setHours(hh || 19, mm || 0, 0, 0);
    } else {
      start = new Date();
      start.setDate(start.getDate() + 1);
      start.setHours(19, 0, 0, 0);
    }
    const end = new Date(start.getTime() + (durationMin || 60) * 60000);
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${fmt(start)}/${fmt(end)}`,
      details: description || '',
    });
    window.open(`https://calendar.google.com/calendar/render?${params.toString()}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`flex items-center justify-center gap-2 border-2 border-border bg-card text-foreground font-bold py-3 rounded-2xl hover:border-primary/40 hover:text-primary transition-all ${className}`}
    >
      <CalendarPlus className="w-5 h-5" /> Agendar no Google Agenda
    </button>
  );
}