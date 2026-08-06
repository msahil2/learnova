import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/utils';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

interface ProcessingState {
  documentId: string;
  message: string;
  progress: number;
  status: 'processing' | 'ready' | 'failed';
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000';

/**
 * Shows a live progress bar for documents currently being processed.
 * Connects to SSE and tracks per-document progress state.
 */
export function ProcessingBanner() {
  const { accessToken, isAuthenticated } = useAuthStore();
  const [items, setItems] = useState<Map<string, ProcessingState>>(new Map());

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    const url = `${BASE_URL}/api/events?token=${encodeURIComponent(accessToken)}`;
    const es = new EventSource(url);

    const updateItem = (docId: string, patch: Partial<ProcessingState>) => {
      setItems((prev) => {
        const next = new Map(prev);
        const existing = next.get(docId) ?? {
          documentId: docId, message: '', progress: 0, status: 'processing' as const,
        };
        next.set(docId, { ...existing, ...patch });
        return next;
      });
    };

    const removeItem = (docId: string, delay = 3000) => {
      setTimeout(() => {
        setItems((prev) => {
          const next = new Map(prev);
          next.delete(docId);
          return next;
        });
      }, delay);
    };

    es.addEventListener('document:processing', (e: MessageEvent) => {
      const { documentId, message, progress } = JSON.parse(e.data);
      updateItem(documentId, { message, progress, status: 'processing' });
    });

    es.addEventListener('document:ready', (e: MessageEvent) => {
      const { documentId, message } = JSON.parse(e.data);
      updateItem(documentId, { message: message ?? 'Ready!', progress: 100, status: 'ready' });
      removeItem(documentId, 4000);
    });

    es.addEventListener('document:failed', (e: MessageEvent) => {
      const { documentId, message } = JSON.parse(e.data);
      updateItem(documentId, { message: message ?? 'Failed', progress: 0, status: 'failed' });
      removeItem(documentId, 6000);
    });

    return () => es.close();
  }, [accessToken, isAuthenticated]);

  const visibleItems = Array.from(items.values());
  if (visibleItems.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
      {visibleItems.map((item) => (
        <div
          key={item.documentId}
          className={cn(
            'card p-4 shadow-card-hover border-l-4 animate-slide-up',
            item.status === 'ready'   && 'border-emerald-500',
            item.status === 'failed'  && 'border-red-500',
            item.status === 'processing' && 'border-brand-500'
          )}
        >
          <div className="flex items-center gap-3 mb-2">
            {item.status === 'processing' && (
              <Loader2 className="w-4 h-4 text-brand-500 animate-spin flex-shrink-0" />
            )}
            {item.status === 'ready' && (
              <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            )}
            {item.status === 'failed' && (
              <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
            )}
            <p className="text-xs font-medium text-surface-700 dark:text-surface-300 flex-1 truncate">
              {item.message}
            </p>
            <span className="text-xs font-mono text-surface-400">{item.progress}%</span>
          </div>

          {/* Progress bar */}
          <div className="h-1.5 bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                item.status === 'ready'   && 'bg-emerald-500',
                item.status === 'failed'  && 'bg-red-500',
                item.status === 'processing' && 'bg-brand-500'
              )}
              style={{ width: `${item.progress}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
