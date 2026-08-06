import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, LayoutDashboard, FileText, MessageSquare,
  BookOpen, BarChart2, User, Moon, Sun, X,
} from 'lucide-react';
import { useThemeStore } from '@/store/theme.store';
import { useDocuments, useCreateChat } from '@/hooks';
import { cn, truncate } from '@/utils';

interface Command {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  action: () => void;
  group: string;
}

export function CommandPalette() {
  const [open, setOpen]     = useState(false);
  const [query, setQuery]   = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { isDark, toggle } = useThemeStore();
  const { data: docsData } = useDocuments();
  const { mutate: createChat } = useCreateChat();

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery('');
        setActive(0);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    const focusFn = () => { setOpen(true); setQuery(''); };
    window.addEventListener('keydown', fn);
    window.addEventListener('learnova:focus-search', focusFn);
    return () => {
      window.removeEventListener('keydown', fn);
      window.removeEventListener('learnova:focus-search', focusFn);
    };
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  const go = (path: string) => { navigate(path); setOpen(false); setQuery(''); };

  const staticCommands: Command[] = [
    { id: 'nav-dash',    label: 'Dashboard',    group: 'Navigate', icon: <LayoutDashboard className="w-4 h-4" />, action: () => go('/dashboard') },
    { id: 'nav-docs',    label: 'Documents',    group: 'Navigate', icon: <FileText className="w-4 h-4" />,        action: () => go('/documents') },
    { id: 'nav-chat',    label: 'Chat',         group: 'Navigate', icon: <MessageSquare className="w-4 h-4" />,   action: () => go('/chat') },
    { id: 'nav-study',   label: 'Study Tools',  group: 'Navigate', icon: <BookOpen className="w-4 h-4" />,        action: () => go('/study') },
    { id: 'nav-search',  label: 'Search Notes', group: 'Navigate', icon: <Search className="w-4 h-4" />,          action: () => go('/search') },
    { id: 'nav-prog',    label: 'Progress',     group: 'Navigate', icon: <BarChart2 className="w-4 h-4" />,       action: () => go('/progress') },
    { id: 'nav-profile', label: 'Profile',      group: 'Navigate', icon: <User className="w-4 h-4" />,            action: () => go('/profile') },
    {
      id: 'toggle-theme',
      label: `Switch to ${isDark ? 'light' : 'dark'} mode`,
      group: 'Actions',
      icon: isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />,
      action: () => { toggle(); setOpen(false); },
    },
  ];

  const docCommands: Command[] = (docsData?.items ?? [])
    .filter((d) => d.status === 'READY')
    .map((doc) => ({
      id: `doc-${doc.id}`,
      label: `Chat: ${truncate(doc.title, 32)}`,
      description: `${doc.pageCount ?? '?'} pages`,
      group: 'Documents',
      icon: <MessageSquare className="w-4 h-4 text-brand-500" />,
      action: () => { createChat({ documentId: doc.id }); setOpen(false); },
    }));

  const allCommands = [...staticCommands, ...docCommands];
  const filtered = query.trim()
    ? allCommands.filter((c) =>
        c.label.toLowerCase().includes(query.toLowerCase()) ||
        c.group.toLowerCase().includes(query.toLowerCase()))
    : allCommands;

  const groups = filtered.reduce<Record<string, Command[]>>((acc, cmd) => {
    (acc[cmd.group] ??= []).push(cmd);
    return acc;
  }, {});

  const flat = Object.values(groups).flat();

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, flat.length - 1)); }
    else if (e.key === 'ArrowUp')   { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { flat[active]?.action(); setOpen(false); setQuery(''); }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-lg card overflow-hidden animate-slide-up">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-200 dark:border-surface-800">
          <Search className="w-4 h-4 text-surface-400 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={handleKeyDown}
            placeholder="Search commands and documents…"
            className="flex-1 bg-transparent text-sm text-surface-900 dark:text-surface-100 placeholder:text-surface-400 outline-none"
          />
          {query && <button onClick={() => setQuery('')} className="text-surface-400"><X className="w-4 h-4" /></button>}
        </div>

        <div className="max-h-80 overflow-y-auto py-2">
          {flat.length === 0 ? (
            <p className="text-sm text-surface-400 text-center py-8">No results for "{query}"</p>
          ) : (
            Object.entries(groups).map(([group, cmds]) => {
              let gi = flat.indexOf(cmds[0]);
              return (
                <div key={group}>
                  <p className="px-4 py-1.5 text-[10px] font-semibold text-surface-400 uppercase tracking-wider">{group}</p>
                  {cmds.map((cmd) => {
                    const idx = gi++;
                    return (
                      <button key={cmd.id} onClick={() => { cmd.action(); }} onMouseEnter={() => setActive(idx)}
                        className={cn('w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                          active === idx ? 'bg-brand-50 dark:bg-brand-950/30' : 'hover:bg-surface-50 dark:hover:bg-surface-800'
                        )}>
                        <span className={cn('flex-shrink-0 text-surface-500', active === idx && 'text-brand-600 dark:text-brand-400')}>{cmd.icon}</span>
                        <span className="flex-1 min-w-0">
                          <span className="text-sm font-medium text-surface-900 dark:text-surface-100 block truncate">{cmd.label}</span>
                          {cmd.description && <span className="text-xs text-surface-400">{cmd.description}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-surface-200 dark:border-surface-800 flex items-center gap-4 text-[11px] text-surface-400">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>ESC close</span>
          <span className="ml-auto">⌘K to open</span>
        </div>
      </div>
    </div>
  );
}
