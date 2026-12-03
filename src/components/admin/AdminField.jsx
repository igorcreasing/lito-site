import React from 'react';

// Campo de formulário genérico do painel. Tipos: text, url, number, textarea, select, lines, bool, date.
export default function AdminField({ field, value, onChange, subjects }) {
  const { type = 'text', label, options } = field;
  let input;
  if (type === 'textarea') input = <textarea className="input min-h-[110px]" value={value ?? ''} onChange={e => onChange(e.target.value)} />;
  else if (type === 'lines') input = <textarea className="input min-h-[110px]" placeholder="Uma por linha" value={Array.isArray(value) ? value.join('\n') : (value ?? '')} onChange={e => onChange(e.target.value.split('\n'))} />;
  else if (type === 'bool') input = <input type="checkbox" className="w-5 h-5 accent-primary" checked={!!value} onChange={e => onChange(e.target.checked)} />;
  else if (type === 'select' || type === 'subject') {
    const opts = type === 'subject' ? subjects.map(s => ({ value: s.id, label: s.name })) : options.map(o => typeof o === 'object' ? o : { value: o, label: o });
    input = (
      <select required={field.required} className="input" value={value ?? ''} onChange={e => onChange(field.numeric ? Number(e.target.value) : e.target.value)}>
        <option value="">—</option>
        {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  } else input = <input required={field.required} className="input" type={['number', 'date', 'url'].includes(type) ? type : 'text'} value={value ?? ''}
    onChange={e => onChange(type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value)} />;
  return (
    <label className={`block ${type === 'textarea' || type === 'lines' ? 'md:col-span-2' : ''}`}>
      <span className="text-xs font-bold text-muted-foreground mb-1 block">{label}{field.required && ' *'}</span>
      {input}
    </label>
  );
}