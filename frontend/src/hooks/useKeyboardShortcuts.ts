import { useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { useThemeStore } from '@/store/theme.store';

/**
 * Global keyboard shortcuts:
 *   g d   → Dashboard
 *   g u   → Documents
 *   g c   → Chat
 *   g s   → Study tools
 *   g /   → Search
 *   g p   → Progress
 *   g r   → Profile
 *   Ctrl/⌘ + k  → Focus search
 *   Ctrl/⌘ + d  → Toggle dark mode
 *   ?           → Show shortcuts panel
 */
export function useKeyboardShortcuts() {
  const navigate  = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { toggle: toggleDark } = useThemeStore();
  const gPressedRef = useRef(false);
  const gTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetG = useCallback(() => {
    gPressedRef.current = false;
    if (gTimerRef.current) clearTimeout(gTimerRef.current);
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isAuthenticated) return;

      const tag = (e.target as HTMLElement)?.tagName ?? '';
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);

      // Ctrl/⌘ shortcuts work everywhere
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey) {
        if (e.key.toLowerCase() === 'k') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('learnova:focus-search'));
          return;
        }
        if (e.key.toLowerCase() === 'd') {
          e.preventDefault();
          toggleDark();
          return;
        }
      }

      if (inInput) return;

      if (e.key === '?') {
        window.dispatchEvent(new CustomEvent('learnova:show-shortcuts'));
        return;
      }

      if (e.key === 'g' && !gPressedRef.current) {
        gPressedRef.current = true;
        gTimerRef.current = setTimeout(resetG, 1000);
        return;
      }

      if (gPressedRef.current) {
        resetG();
        const routes: Record<string, string> = {
          d: '/dashboard',
          u: '/documents',
          c: '/chat',
          s: '/study',
          '/': '/search',
          p: '/progress',
          r: '/profile',
        };
        const route = routes[e.key];
        if (route) { e.preventDefault(); navigate(route); }
      }
    },
    [isAuthenticated, navigate, toggleDark, resetG]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

export function useShortcut(combo: string, handler: () => void) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === combo) handler(); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [combo, handler]);
}
