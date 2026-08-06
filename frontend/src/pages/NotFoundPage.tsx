import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950 p-4">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-brand-600 flex items-center justify-center mx-auto mb-6 shadow-glow">
          <GraduationCap className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-6xl font-bold text-surface-200 dark:text-surface-800 mb-4">404</h1>
        <h2 className="text-xl font-semibold text-surface-900 dark:text-surface-100 mb-2">
          Page not found
        </h2>
        <p className="text-surface-500 dark:text-surface-400 mb-6">
          Looks like you've wandered off the study path.
        </p>
        <Link to="/dashboard">
          <Button>Back to dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
