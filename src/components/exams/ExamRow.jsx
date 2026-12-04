import React from 'react';
import { Download, Play, ClipboardCheck, FileText } from 'lucide-react';

// Título sempre curto: "ENEM 2026". O caderno/dia fica no subtítulo (description).
const shortTitle = (exam) => (exam.year ? `ENEM ${exam.year}` : exam.title);

export default function ExamRow({ exam, subject, onStart }) {
  return (
    <div className="lito-card lito-card-hover p-4 md:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <div className="w-14 h-14 rounded-2xl lito-hero text-white flex flex-col items-center justify-center shrink-0">
          <FileText className="w-4 h-4 mb-0.5 opacity-80" />
          <span className="text-sm font-extrabold leading-none">{exam.year}</span>
        </div>
        <div className="min-w-0">
          <h3 className="font-heading font-bold truncate">{shortTitle(exam)}</h3>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {subject && <span className="lito-chip bg-primary/10 text-primary">{subject.name}</span>}
            {exam.description && <span className="text-xs text-muted-foreground truncate">{exam.description}</span>}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {exam.file_url ? (
          <>
            <button onClick={onStart} className="lito-btn-primary py-2.5 flex-1 sm:flex-none"><Play className="w-4 h-4" /> Fazer prova</button>
            <a href={exam.downloadUrl} target="_blank" rel="noopener noreferrer" title="Abrir / baixar PDF"
              className="w-11 h-11 rounded-2xl bg-secondary text-secondary-foreground hover:bg-primary/15 flex items-center justify-center">
              <Download className="w-4 h-4" />
            </a>
            {exam.gabarito_url && (
              <a href={exam.gabarito_url} target="_blank" rel="noopener noreferrer" title="Gabarito oficial"
                className="w-11 h-11 rounded-2xl bg-success/10 text-success hover:bg-success/20 flex items-center justify-center">
                <ClipboardCheck className="w-4 h-4" />
              </a>
            )}
          </>
        ) : <span className="lito-chip bg-muted text-muted-foreground">Indisponível</span>}
      </div>
    </div>
  );
}