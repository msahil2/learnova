import { Brain, Trophy, TrendingUp, Clock, BarChart2 } from 'lucide-react';
import { useQuizResults, useQuizzes } from '@/hooks';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageSpinner, EmptyState, StatCard } from '@/components/ui/index';
import { cn, formatDate, scoreBg, difficultyColor } from '@/utils';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export default function ProgressPage() {
  const { data: results, isLoading: resultsLoading } = useQuizResults();
  const { data: quizzes, isLoading: quizzesLoading } = useQuizzes();

  if (resultsLoading || quizzesLoading) return <PageSpinner />;

  const totalAttempts = results?.length ?? 0;
  const avgScore = totalAttempts
    ? Math.round(results!.reduce((acc, r) => acc + r.percentage, 0) / totalAttempts)
    : 0;
  const bestScore = totalAttempts
    ? Math.max(...results!.map((r) => r.percentage))
    : 0;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <PageHeader
        title="Learning Progress"
        description="Track your quiz performance and study history"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Quizzes Taken"
          value={totalAttempts}
          icon={<Brain className="w-5 h-5 text-brand-600 dark:text-brand-400" />}
          color="bg-brand-50 dark:bg-brand-950/30"
        />
        <StatCard
          label="Avg Score"
          value={`${avgScore}%`}
          icon={<TrendingUp className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
          color="bg-amber-50 dark:bg-amber-950/30"
        />
        <StatCard
          label="Best Score"
          value={`${bestScore}%`}
          icon={<Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
          color="bg-emerald-50 dark:bg-emerald-950/30"
        />
        <StatCard
          label="Quizzes Available"
          value={quizzes?.length ?? 0}
          icon={<BarChart2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
          color="bg-blue-50 dark:bg-blue-950/30"
        />
      </div>

      {/* Score bar chart */}
      {(results?.length ?? 0) > 0 && (
        <div className="card p-5 mb-6">
          <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100 mb-4">
            Score History
          </h2>
          <div className="flex items-end gap-2 h-24">
            {results!.slice(-15).map((r, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className={cn(
                    'w-full rounded-t-sm transition-all',
                    r.percentage >= 80
                      ? 'bg-emerald-500 dark:bg-emerald-400'
                      : r.percentage >= 60
                      ? 'bg-amber-500 dark:bg-amber-400'
                      : 'bg-red-400 dark:bg-red-500'
                  )}
                  style={{ height: `${Math.max(8, r.percentage)}%` }}
                  title={`${r.percentage}%`}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 mt-3">
            {[
              { label: '≥80% Excellent', color: 'bg-emerald-500' },
              { label: '60–79% Good',    color: 'bg-amber-500' },
              { label: '<60% Needs work', color: 'bg-red-400' },
            ].map(({ label, color }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className={cn('w-3 h-3 rounded-sm', color)} />
                <span className="text-xs text-surface-400">{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results table */}
      {!results?.length ? (
        <EmptyState
          icon={<Brain className="w-7 h-7" />}
          title="No quiz attempts yet"
          description="Complete a quiz to see your progress tracked here."
          action={<Link to="/study"><Button>Start studying</Button></Link>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-200 dark:border-surface-800">
            <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
              Quiz Results
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-100 dark:border-surface-800">
                  {['Quiz', 'Score', 'Percentage', 'Time', 'Date'].map((h) => (
                    <th
                      key={h}
                      className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                {results.map((result) => (
                  <tr key={result.id} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-medium text-surface-900 dark:text-surface-100 truncate max-w-[200px]">
                        {result.quiz?.title ?? 'Quiz'}
                      </p>
                      {result.quiz?.type && (
                        <span className="text-xs text-surface-400">{result.quiz.type}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-surface-700 dark:text-surface-300">
                      {result.score}/{result.total}
                    </td>
                    <td className="px-5 py-3">
                      <span className={cn('badge', scoreBg(result.percentage))}>
                        {result.percentage}%
                      </span>
                    </td>
                    <td className="px-5 py-3 text-surface-400">
                      {result.timeTakenSecs ? (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {Math.floor(result.timeTakenSecs / 60)}m {result.timeTakenSecs % 60}s
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-5 py-3 text-surface-400 text-xs">
                      {formatDate(result.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
