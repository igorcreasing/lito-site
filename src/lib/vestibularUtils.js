import { todayLocal } from '@/lib/dateUtils';

export const EVENT_TYPES = [
  { key: 'registration_start', label: 'Início das inscrições' },
  { key: 'registration_end', label: 'Fim das inscrições' },
  { key: 'exam_date', label: 'Data da prova' },
];

export const STATUS_INFO = {
  aberta: { label: 'Inscrições abertas', cls: 'bg-green-500/15 text-green-600 dark:text-green-400' },
  proxima: { label: 'Próxima', cls: 'bg-blue-500/15 text-blue-600 dark:text-blue-400' },
  encerrada: { label: 'Encerrada', cls: 'bg-muted text-muted-foreground' },
};

// Opções do painel administrativo para escolher manualmente a categoria.
export const STATUS_OPTIONS = [
  { value: 'auto', label: 'Automático (pelas datas)' },
  { value: 'aberta', label: 'Inscrições abertas' },
  { value: 'proxima', label: 'Próxima' },
  { value: 'encerrada', label: 'Encerrada' },
];

export function vestStatus(v, today = todayLocal()) {
  // 1) Se o administrador escolheu a categoria manualmente, ela vale.
  const manual = v.status_override;
  if (manual && manual !== 'auto' && STATUS_INFO[manual]) return manual;
  // 2) Caso contrário, calcula pelas datas.
  const { registration_start: start, registration_end: end, exam_date: examDate } = v;
  if (end && end < today) return 'encerrada';
  if (examDate && examDate < today) return 'encerrada'; // a prova já aconteceu
  if (start && start <= today && (!end || end >= today)) return 'aberta';
  return 'proxima';
}

export function formatDateBR(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function daysUntil(dateStr, today = todayLocal()) {
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T00:00:00');
  const t = new Date(today + 'T00:00:00');
  return Math.round((d - t) / 86400000);
}

export function calendarEventTitle(eventLabel, examName) {
  return `${eventLabel} — ${examName}`;
}

export function eventKey(eventLabel, examName, date) {
  return `${calendarEventTitle(eventLabel, examName)}|${date}`;
}

// Derive every calendar event from a vestibular record.
export function vestibularEvents(v) {
  return EVENT_TYPES
    .map(({ key, label }) => ({ type: key, label, date: v[key], vest: v }))
    .filter(e => e.date);
}