import { WifiOff, Download, X } from 'lucide-react';
import { usePWA } from '@/hooks/usePWA';
import { useState } from 'react';
import { cn } from '@/utils';

export function OfflineBanner() {
  const { isOffline } = usePWA();

  if (!isOffline) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-50 flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 text-white text-sm font-medium animate-fade-in">
      <WifiOff className="w-4 h-4 flex-shrink-0" />
      You're offline. Some features may be unavailable.
    </div>
  );
}

export function PWAInstallBanner() {
  const { isInstallable, install } = usePWA();
  const [dismissed, setDismissed] = useState(false);

  if (!isInstallable || dismissed) return null;

  return (
    <div className={cn(
      'fixed bottom-20 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-40',
      'card p-4 shadow-card-hover border-brand-200 dark:border-brand-800 animate-slide-up'
    )}>
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center flex-shrink-0">
          <Download className="w-4.5 h-4.5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-surface-900 dark:text-surface-100">
            Install Learnova
          </p>
          <p className="text-xs text-surface-500 mt-0.5">
            Add to your home screen for offline access and a better experience.
          </p>
          <div className="flex gap-2 mt-3">
            <button
              onClick={install}
              className="btn-primary text-xs px-3 py-1.5"
            >
              Install app
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="btn-ghost text-xs px-3 py-1.5"
            >
              Not now
            </button>
          </div>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-400 flex-shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
