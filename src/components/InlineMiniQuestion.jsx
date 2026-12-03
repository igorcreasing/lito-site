import React, { useState } from 'react';
import { Check, X, HelpCircle } from 'lucide-react';

export default function InlineMiniQuestion({ question }) {
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);

  if (!question) return null;

  const isCorrect = selected === question.correct_index;

  return (
    <div className="my-4 bg-primary/5 border-2 border-primary/30 rounded-2xl p-4 md:p-5">
      <div className="flex items-center gap-2 text-primary font-bold text-sm mb-3">
        <HelpCircle className="w-4 h-4" /> Checagem de leitura · opcional
      </div>
      <p className="font-medium mb-3 text-sm md:text-base">{question.statement}</p>

      <div className="space-y-2 mb-3">
        {(question.options || []).map((opt, i) => {
          const isSelected = selected === i;
          const optCorrect = i === question.correct_index;
          let style = 'border-border bg-card hover:border-primary/30';
          if (revealed) {
            if (optCorrect) style = 'border-green-500 bg-green-500/10';
            else if (isSelected) style = 'border-red-500 bg-red-500/10';
            else style = 'border-border bg-card opacity-60';
          }
          return (
            <button key={i} onClick={() => !revealed && setSelected(i)} disabled={revealed}
              className={`w-full text-left p-3 rounded-xl border-2 text-sm font-medium transition-all flex items-center justify-between ${style}`}>
              <span>{opt}</span>
              {revealed && optCorrect && <Check className="w-4 h-4 text-green-500 shrink-0" />}
              {revealed && isSelected && !optCorrect && <X className="w-4 h-4 text-red-500 shrink-0" />}
            </button>
          );
        })}
      </div>

      {!revealed ? (
        <button
          onClick={() => setRevealed(true)}
          disabled={selected === null}
          className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm disabled:opacity-50 transition-opacity"
        >
          Confirmar resposta
        </button>
      ) : (
        <div className="bg-card rounded-xl p-3 text-sm border border-border">
          <p className="font-bold mb-1">{isCorrect ? '✅ Correto!' : '❌ Quase lá'}</p>
          {question.explanation && <p className="text-muted-foreground leading-relaxed">{question.explanation}</p>}
        </div>
      )}
    </div>
  );
}