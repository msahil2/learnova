import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeStore {
  isDark: boolean;
  toggle: () => void;
  setDark: (value: boolean) => void;
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      isDark: window.matchMedia('(prefers-color-scheme: dark)').matches,
      toggle: () =>
        set((state) => {
          const next = !state.isDark;
          document.documentElement.classList.toggle('dark', next);
          return { isDark: next };
        }),
      setDark: (value) => {
        document.documentElement.classList.toggle('dark', value);
        set({ isDark: value });
      },
    }),
    { name: 'learnova-theme' }
  )
);

// Apply on load
const { isDark } = useThemeStore.getState();
document.documentElement.classList.toggle('dark', isDark);
