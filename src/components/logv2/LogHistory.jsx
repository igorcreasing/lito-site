import React from 'react';

export default function LogHistory({ levels }) {
  const rows = levels.flatMap(l => l.attempts.map(a => ({ ...a, level: l.level }))).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return (
    <section className="mb-6">
      <h2 className="font-heading font-extrabold text-lg mb-3">Histórico de tentativas</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Você ainda não finalizou nenhuma tentativa.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border-2 border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr><th className="text-left p-2.5">Nível</th><th className="text-left p-2.5">Data</th><th className="text-left p-2.5">Acertos</th><th className="text-left p-2.5">%</th><th className="text-left p-2.5">Resultado</th></tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-t border-border">
                  <td className="p-2.5">{r.level}</td>
                  <td className="p-2.5 whitespace-nowrap">{r.date ? new Date(r.date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-'}</td>
                  <td className="p-2.5">{r.correct}/{r.total}</td>
                  <td className="p-2.5 font-bold">{r.percent}%</td>
                  <td className="p-2.5">{r.passed ? <span className="text-green-600 font-bold">✓ Atingiu 75%</span> : <span className="text-muted-foreground">Ainda não</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}