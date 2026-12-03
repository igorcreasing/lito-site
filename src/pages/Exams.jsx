import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { FileText } from 'lucide-react';
import PageHeader from '@/components/ds/PageHeader';
import FilterChips from '@/components/ds/FilterChips';
import EmptyState from '@/components/ds/EmptyState';
import Loader from '@/components/ds/Loader';
import ExamRow from '@/components/exams/ExamRow';
import ExamRunner from '@/components/ExamRunner';

export default function Exams() {
  const [pastExams, setPastExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedYear, setSelectedYear] = useState('all');
  const [loading, setLoading] = useState(true);
  const [runningExam, setRunningExam] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [e, s] = await Promise.all([
          base44.entities.PastExam.list('-year', 50),
          base44.entities.Subject.list('order', 50)
        ]);
        setPastExams(e);
        setSubjects(s);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  // PDFs do Drive são a fonte principal; provas cadastradas manualmente completam
  // o que não existir no Drive (dedupe por ano + título).
  const isLegacyCompleteExam = (title = '') => /^enem\s*\(?\d{4}\)?\s*-\s*prova completa$/i.test(title.trim());
  const exams = pastExams
    .filter(e => !isLegacyCompleteExam(e.title))
    .map(e => ({
      year: e.year,
      title: e.title,
      file_url: e.file_url,
      downloadUrl: e.file_url,
      description: e.description,
      subject_id: e.subject_id,
      gabarito_url: e.gabarito_url,
    }));

  const years = [...new Set(exams.map(e => e.year).filter(Boolean))].sort((a, b) => b - a);
  const filtered = selectedYear === 'all' ? exams : exams.filter(e => e.year === Number(selectedYear));
  const getSubject = (id) => subjects.find(s => s.id === id);

  if (loading) return <Loader label="Carregando simulados..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <PageHeader icon={FileText} eyebrow="Simulados" title="Provas anteriores do ENEM" subtitle="Treine com provas oficiais direto na plataforma e confira o gabarito.">
        <span className="lito-chip bg-white/20 text-white">{exams.length} provas</span>
        {years.length > 0 && <span className="lito-chip bg-white/20 text-white">{years[years.length - 1]}–{years[0]}</span>}
      </PageHeader>

      <div className="mb-4">
        <FilterChips value={selectedYear} onChange={setSelectedYear}
          options={[{ value: 'all', label: 'Todos os anos' }, ...years.map(y => ({ value: y, label: String(y) }))]} />
      </div>

      <div className="space-y-3">
        {filtered.map((exam, idx) => (
          <ExamRow key={`${exam.year}-${idx}`} exam={exam} subject={getSubject(exam.subject_id)} onStart={() => setRunningExam(exam)} />
        ))}
      </div>

      {filtered.length === 0 && (
        <EmptyState icon={FileText} title="Nenhum simulado encontrado" description="Não há provas cadastradas para esse filtro. Tente outro ano." actionLabel="Ver todos" onAction={() => setSelectedYear('all')} />
      )}

      {runningExam && (
        <ExamRunner exam={runningExam} subject={getSubject(runningExam.subject_id)} onClose={() => setRunningExam(null)} />
      )}
    </div>
  );
}