import React from 'react';
import { BookOpen } from 'lucide-react';

export default function LogReview({ weakSkills, wrongQuestions, showResolution }) {
  return (
    <section id="revisao" className="mt-6">
      <h2 className="font-heading font-extrabold text-lg mb-3 flex items-center gap-2"><BookOpen className="w-5 h-5 text-primary" /> Revisar conteúdo</h2>
      <div className="space-y-4">
        {weakSkills.map(s => {
          const qs = wrongQuestions.filter(w => w.skill_id === s.skill_id);
          return (
            <div key={s.skill_id} className="p-4 lito-card">
              <p className="font-bold">{s.name} <span className="text-xs font-medium text-muted-foreground">· {s.correct}/{s.total} nesta tentativa</span></p>
              <p className="text-sm mt-1.5 p-3 rounded-xl bg-primary/5 leading-relaxed">{s.review_text}</p>
              {showResolution && qs.map((w, i) => (
                <div key={i} className="mt-3 pt-3 border-t border-border text-sm">
                  <p className="font-medium mb-1">{w.statement}</p>
                  <p className="text-muted-foreground">Sua resposta: {w.your_answer || 'em branco'}</p>
                  <p className="text-green-600 font-bold">Resposta correta: {w.correct_answer}</p>
                  <p className="mt-1 leading-relaxed"><span className="font-bold">Resolução:</span> {w.resolution}</p>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}