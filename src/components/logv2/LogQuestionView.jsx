import React from 'react';
import { Check, X } from 'lucide-react';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

// feedback (apos confirmar): { correct, correct_index, resolution } — vem do servidor.
export default function LogQuestionView({ question, index, total, answer, onSelect, feedback }) {
  const locked = !!feedback;
  return (
    <div>
      <p className="text-sm font-bold text-muted-foreground mb-2">Questão {index + 1} de {total}</p>
      <h2 className="font-body text-lg md:text-xl font-semibold mb-5 leading-relaxed whitespace-pre-line" id={`q-${index}`}>{question.statement}</h2>
      <div className="space-y-2.5" role="radiogroup" aria-labelledby={`q-${index}`}>
        {question.options.map((opt, i) => {
          const sel = answer === i;
          const isRight = locked && i === feedback.correct_index;
          const isWrong = locked && sel && !feedback.correct;
          const cls = isRight ? 'border-success bg-success/10' : isWrong ? 'border-destructive bg-destructive/10' : sel ? 'border-primary bg-primary/10' : 'border-border bg-card' + (locked ? ' opacity-70' : ' hover:border-primary/50');
          const badge = isRight ? 'bg-success text-white' : isWrong ? 'bg-destructive text-white' : sel ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground';
          return (
            <button key={i} role="radio" aria-checked={sel} disabled={locked} onClick={() => onSelect(i)}
              className={`w-full text-left p-4 rounded-2xl border-2 font-medium flex items-start gap-3 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${cls}`}>
              <span className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-bold ${badge}`}>{LETTERS[i]}</span>
              <span className="flex-1 pt-1 text-base">{opt}</span>
              {isRight && <Check className="w-5 h-5 text-success shrink-0 mt-1" aria-label="correta" />}
              {isWrong && <X className="w-5 h-5 text-destructive shrink-0 mt-1" aria-label="sua resposta" />}
            </button>
          );
        })}
      </div>
      {locked && (
        <div className={`mt-4 rounded-2xl p-4 border-2 ${feedback.correct ? 'border-success/40 bg-success/5' : 'border-destructive/40 bg-destructive/5'}`} aria-live="polite">
          <p className={`font-bold mb-1 ${feedback.correct ? 'text-success' : 'text-destructive'}`}>{feedback.correct ? 'Resposta correta!' : `Resposta incorreta — a correta é ${LETTERS[feedback.correct_index]}.`}</p>
          {feedback.resolution && <p className="text-sm leading-relaxed whitespace-pre-line">{feedback.resolution}</p>}
        </div>
      )}
    </div>
  );
}