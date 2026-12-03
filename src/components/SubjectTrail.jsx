import React from 'react';
import { CheckCircle, Lock, Star } from 'lucide-react';

export default function SubjectTrail({ subject, lessons, getLessonStatus, onLessonClick }) {
  return (
    <div className="mb-10">
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-xl shadow-md"
          style={{ backgroundColor: subject.color }}
        >
          {subject.name.charAt(0)}
        </div>
        <div>
          <h2 className="font-heading font-extrabold text-lg">{subject.name}</h2>
          <p className="text-xs text-muted-foreground">{subject.description}</p>
        </div>
      </div>

      <div className="relative pl-2">
        <div className="absolute left-[39px] top-2 bottom-2 w-1 bg-border rounded-full" />

        {lessons.map((lesson, i) => {
          const status = getLessonStatus(lesson.id);
          const isCompleted = status === 'completed';
          const isLocked = i > 0 && getLessonStatus(lessons[i - 1].id) !== 'completed';
          const offset = i % 2 === 0 ? 'ml-0' : 'ml-16';

          return (
            <div key={lesson.id} className={`relative mb-4 ${offset}`}>
              <button
                disabled={isLocked}
                onClick={() => !isLocked && onLessonClick(lesson)}
                className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center transition-all border-4 ${
                  isCompleted
                    ? 'bg-primary text-primary-foreground border-primary/30'
                    : isLocked
                    ? 'bg-muted text-muted-foreground border-border cursor-not-allowed'
                    : 'bg-card text-primary border-primary shadow-lg hover:scale-105 active:scale-95 cursor-pointer'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle className="w-8 h-8" />
                ) : isLocked ? (
                  <Lock className="w-6 h-6" />
                ) : (
                  <Star className="w-7 h-7 fill-primary" />
                )}
              </button>
              <div className="mt-2 max-w-[180px]">
                <p className={`font-bold text-sm ${isLocked ? 'text-muted-foreground' : ''}`}>
                  {lesson.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  +{lesson.xp_reward} XP · {lesson.estimated_minutes} min
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}