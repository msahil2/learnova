import { useState, useEffect, useRef } from 'react';
import { Quiz, GradedAnswer } from '@/types';
import { cn, scoreBg } from '@/utils';
import { Button } from '@/components/ui/Button';
import { CheckCircle, XCircle, Clock, Trophy } from 'lucide-react';
import { useSubmitQuiz } from '@/hooks';

interface QuizPlayerProps {
  quiz: Quiz;
  onFinish?: (score: number, total: number) => void;
}

export function QuizPlayer({ quiz, onFinish }: QuizPlayerProps) {
  const [answers, setAnswers] = useState<(number | null)[]>(
    new Array(quiz.questions.length).fill(null)
  );
  const [currentQ, setCurrentQ] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [gradedAnswers, setGradedAnswers] = useState<GradedAnswer[]>([]);
  const [score, setScore] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { mutate: submitQuiz, isPending } = useSubmitQuiz();

  // Timer
  useEffect(() => {
    if (submitted) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [submitted]);

  const question = quiz.questions[currentQ];
  const totalQ = quiz.questions.length;
  const answered = answers.filter((a) => a !== null).length;

  const selectAnswer = (optionIndex: number) => {
    if (submitted) return;
    const next = [...answers];
    next[currentQ] = optionIndex;
    setAnswers(next);
  };

  const handleSubmit = () => {
    const finalAnswers = answers.map((a) => a ?? -1);
    submitQuiz(
      { quizId: quiz.id, answers: finalAnswers, timeTakenSecs: elapsed },
      {
        onSuccess: (data) => {
          setScore(data.score);
          setGradedAnswers((data as unknown as { gradedAnswers: GradedAnswer[] }).gradedAnswers);
          setSubmitted(true);
          onFinish?.(data.score, data.total);
        },
      }
    );
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // ── Results screen ────────────────────────────────────────────────────────
  if (submitted) {
    const pct = Math.round((score / totalQ) * 100);
    return (
      <div className="space-y-5 animate-fade-in">
        {/* Score hero */}
        <div className="text-center py-6 card">
          <Trophy className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <p className="text-3xl font-bold text-surface-900 dark:text-surface-100">
            {score}/{totalQ}
          </p>
          <p className={cn('text-sm font-semibold mt-1 px-3 py-1 rounded-full inline-block', scoreBg(pct))}>
            {pct}% — {pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good effort' : 'Keep practising'}
          </p>
          <p className="text-xs text-surface-400 mt-2 flex items-center justify-center gap-1">
            <Clock className="w-3.5 h-3.5" /> {formatTime(elapsed)}
          </p>
        </div>

        {/* Answer review */}
        <div className="space-y-3">
          {quiz.questions.map((q, i) => {
            const graded = gradedAnswers[i];
            return (
              <div
                key={i}
                className={cn(
                  'card p-4 border-l-4',
                  graded?.isCorrect
                    ? 'border-emerald-500'
                    : 'border-red-500'
                )}
              >
                <p className="text-sm font-medium text-surface-900 dark:text-surface-100 mb-3">
                  {i + 1}. {q.question}
                </p>
                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const isCorrect = oi === q.correctIndex;
                    const isUserAnswer = oi === graded?.userAnswer;
                    return (
                      <div
                        key={oi}
                        className={cn(
                          'px-3 py-2 rounded-lg text-xs flex items-center gap-2',
                          isCorrect
                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300'
                            : isUserAnswer
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                            : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400'
                        )}
                      >
                        {isCorrect && <CheckCircle className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />}
                        {!isCorrect && isUserAnswer && <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />}
                        {!isCorrect && !isUserAnswer && <span className="w-3.5 h-3.5 flex-shrink-0" />}
                        {opt}
                      </div>
                    );
                  })}
                </div>
                {graded && !graded.isCorrect && (
                  <p className="mt-2 text-xs text-surface-500 dark:text-surface-400 italic">
                    💡 {graded.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Quiz screen ───────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-surface-500">
          {currentQ + 1} / {totalQ}
        </span>
        <span className="flex items-center gap-1.5 text-sm font-mono text-surface-500">
          <Clock className="w-4 h-4" />
          {formatTime(elapsed)}
        </span>
      </div>

      {/* Progress */}
      <div className="h-1.5 bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-500 rounded-full transition-all"
          style={{ width: `${((currentQ + 1) / totalQ) * 100}%` }}
        />
      </div>

      {/* Question */}
      <div className="card p-5">
        <p className="text-base font-medium text-surface-900 dark:text-surface-100 leading-relaxed">
          {question.question}
        </p>
      </div>

      {/* Options */}
      <div className="space-y-2.5">
        {question.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => selectAnswer(i)}
            className={cn(
              'w-full text-left px-4 py-3 rounded-xl text-sm transition-all duration-150',
              'border-2 font-medium',
              answers[currentQ] === i
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                : 'border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-surface-700 dark:text-surface-300 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-surface-50 dark:hover:bg-surface-800'
            )}
          >
            <span className="inline-flex items-center gap-3">
              <span className={cn(
                'w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold flex-shrink-0',
                answers[currentQ] === i
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : 'border-surface-300 dark:border-surface-600 text-surface-500'
              )}>
                {String.fromCharCode(65 + i)}
              </span>
              {opt}
            </span>
          </button>
        ))}
      </div>

      {/* Nav */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCurrentQ((q) => Math.max(0, q - 1))}
          disabled={currentQ === 0}
        >
          ← Previous
        </Button>

        <span className="text-xs text-surface-400">
          {answered}/{totalQ} answered
        </span>

        {currentQ < totalQ - 1 ? (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCurrentQ((q) => q + 1)}
          >
            Next →
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            loading={isPending}
            disabled={answered < totalQ}
            onClick={handleSubmit}
          >
            Submit Quiz
          </Button>
        )}
      </div>
    </div>
  );
}
