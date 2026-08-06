import { useState, useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';
import { cn } from '@/utils';

const shortcuts = [
  { section: 'Navigation',
    items: [
      { keys: ['g', 'd'], desc: 'Go to Dashboard' },
      { keys: ['g', 'u'], desc: 'Go to Documents' },
      { keys: ['g', 'c'], desc: 'Go to Chat' },
      { keys: ['g', 's'], desc: 'Go to Study Tools' },
      { keys: ['g', '/'], desc: 'Go to Search' },
      { keys: ['g', 'p'], desc: 'Go to Progress' },
      { keys: ['g', 'r'], desc: 'Go to Profile' },
    ]
  },
  { section: 'Actions',
    items: [
      { keys: ['⌘', 'k'], desc: 'Focus search' },
      { keys: ['⌘', 'd'], desc: 'Toggle dark mode' },
      { keys: ['?'], desc: 'Show this panel' },
      { keys: ['Esc'], desc: 'Close modal / back' },
    ]
  },
];

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded border border-surface-300 dark:border-surface-600 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 font-mono text-[11px] font-medium shadow-sm">
      {children}
    </kbd>
  );
}

export function KeyboardShortcutsPanel() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener('learnova:show-shortcuts', show);
    return () => window.removeEventListener('learnova:show-shortcuts', show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div className="relative card w-full max-w-lg animate-slide-up overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-surface-200 dark:border-surface-800">
          <div className="w-8 h-8 rounded-lg bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
            <Keyboard className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          </div>
          <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100 flex-1">
            Keyboard Shortcuts
          </h2>
          <button
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shortcuts list */}
        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {shortcuts.map(({ section, items }) => (
            <div key={section}>
              <p className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3">
                {section}
              </p>
              <div className="space-y-2">
                {items.map(({ keys, desc }) => (
                  <div
                    key={desc}
                    className="flex items-center justify-between gap-4"
                  >
                    <span className="text-sm text-surface-700 dark:text-surface-300">
                      {desc}
                    </span>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {keys.map((k, i) => (
                        <span key={i} className="flex items-center gap-1">
                          <Kbd>{k}</Kbd>
                          {i < keys.length - 1 && (
                            <span className="text-xs text-surface-400">then</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer hint */}
        <div className="px-5 py-3 border-t border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900/50">
          <p className="text-xs text-surface-400 text-center">
            Press <Kbd>?</Kbd> anytime to open this panel
          </p>
        </div>
      </div>
    </div>
  );
}
