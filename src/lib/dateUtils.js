// Datas locais (YYYY-MM-DD) no fuso do usuário.
// toISOString() devolve UTC, o que desloca o "hoje" à noite (ex.: SP 21h = UTC do dia seguinte)
// e quebra streak, calendário e gráficos. Use estas funções para ler/gravar datas.
export function localDateString(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayLocal() {
  return localDateString(new Date());
}

export function yesterdayLocal() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return localDateString(d);
}

export const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];