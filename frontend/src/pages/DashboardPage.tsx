import {
  FileText, MessageSquare, Brain, BarChart2,
  Upload, BookOpen, Trophy, TrendingUp,
} from 'lucide-react';
import { useDashboard } from '@/hooks';
import { StatCard, PageSpinner, EmptyState } from '@/components/ui/index';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAuthStore } from '@/store/auth.store';
import { formatRelative, cn } from '@/utils';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ActivityItem } from '@/types';

const activityIcon: Record<ActivityItem['type'], React.ReactNode> = {
  UPLOAD: <Upload className="w-3.5 h-3.5" />,
  CHAT:   <MessageSquare className="w-3.5 h-3.5" />,
  QUIZ:   <Brain className="w-3.5 h-3.5" />,
};

const activityColor: Record<ActivityItem['type'], string> = {
  UPLOAD: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  CHAT:   'bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400',
  QUIZ:   'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: stats, isLoading } = useDashboard();

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' :
    hour < 17 ? 'Good afternoon' :
    'Good evening';

  if (isLoading) return <PageSpinner />;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <PageHeader
        title={`${greeting}, ${user?.name.split(' ')[0]} 👋`}
        description="Here's your learning overview"
        actions={
          <Link to="/documents">
            <Button icon={<Upload className="w-4 h-4" />}>Upload PDF</Button>
          </Link>
        }
      />

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Documents"
          value={stats?.totalDocuments ?? 0}
          icon={<FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
          color="bg-blue-50 dark:bg-blue-950/30"
        />
        <StatCard
          label="Chats"
          value={stats?.totalChats ?? 0}
          icon={<MessageSquare className="w-5 h-5 text-brand-600 dark:text-brand-400" />}
          color="bg-brand-50 dark:bg-brand-950/30"
        />
        <StatCard
          label="Quizzes"
          value={stats?.totalQuizzes ?? 0}
          icon={<Brain className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
          color="bg-amber-50 dark:bg-amber-950/30"
        />
        <StatCard
          label="Avg Score"
          value={`${stats?.avgQuizScore ?? 0}%`}
          icon={<TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
          color="bg-emerald-50 dark:bg-emerald-950/30"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="px-5 py-4 border-b border-surface-200 dark:border-surface-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                Recent Activity
              </h2>
              <BarChart2 className="w-4 h-4 text-surface-400" />
            </div>

            {!stats?.recentActivity?.length ? (
              <EmptyState
                icon={<BookOpen className="w-6 h-6" />}
                title="No activity yet"
                description="Upload a PDF to start your learning journey"
                action={
                  <Link to="/documents">
                    <Button size="sm">Upload your first PDF</Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-surface-100 dark:divide-surface-800">
                {stats.recentActivity.map((item, i) => (
                  <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                    <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0', activityColor[item.type])}>
                      {activityIcon[item.type]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-surface-700 dark:text-surface-300 truncate">
                        {item.description}
                      </p>
                    </div>
                    <span className="text-xs text-surface-400 flex-shrink-0">
                      {formatRelative(item.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick actions */}
        <div className="space-y-4">
          <div className="card">
            <div className="px-5 py-4 border-b border-surface-200 dark:border-surface-800">
              <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                Quick Actions
              </h2>
            </div>
            <div className="p-4 space-y-2.5">
              {[
                { to: '/documents', icon: <Upload className="w-4 h-4" />, label: 'Upload PDF', color: 'text-blue-600' },
                { to: '/chat',      icon: <MessageSquare className="w-4 h-4" />, label: 'Start Chat', color: 'text-brand-600' },
                { to: '/study',     icon: <Brain className="w-4 h-4" />, label: 'Generate Quiz', color: 'text-amber-600' },
                { to: '/progress',  icon: <Trophy className="w-4 h-4" />, label: 'View Progress', color: 'text-emerald-600' },
              ].map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors group"
                >
                  <span className={cn('w-8 h-8 rounded-lg bg-surface-100 dark:bg-surface-800 flex items-center justify-center group-hover:scale-110 transition-transform', action.color)}>
                    {action.icon}
                  </span>
                  <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
                    {action.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Score card */}
          {(stats?.avgQuizScore ?? 0) > 0 && (
            <div className="card p-5 bg-gradient-to-br from-brand-600 to-brand-700 border-0 text-white">
              <Trophy className="w-6 h-6 mb-2 text-brand-200" />
              <p className="text-2xl font-bold">{stats?.avgQuizScore}%</p>
              <p className="text-sm text-brand-200">Average quiz score</p>
              <p className="text-xs text-brand-300 mt-1">
                {stats?.totalQuizzes} quiz{stats?.totalQuizzes !== 1 ? 'zes' : ''} completed
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
