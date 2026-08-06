import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, MessageSquare, BookOpen,
  BarChart2, LogOut, Moon, Sun, Menu, X, GraduationCap,
  ChevronRight, Search,
} from 'lucide-react';
import { cn } from '@/utils';
import { useAuthStore } from '@/store/auth.store';
import { useThemeStore } from '@/store/theme.store';
import { useLogout } from '@/hooks';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard'   },
  { to: '/documents', icon: FileText,         label: 'Documents'   },
  { to: '/chat',      icon: MessageSquare,    label: 'Chat'        },
  { to: '/study',     icon: BookOpen,         label: 'Study Tools' },
  { to: '/search',    icon: Search,           label: 'Search'      },
  { to: '/progress',  icon: BarChart2,        label: 'Progress'    },
];

interface SidebarProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: SidebarProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuthStore();
  const { isDark, toggle } = useThemeStore();
  const { mutate: logout } = useLogout();
  const navigate = useNavigate();

  const initials = user?.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? '?';

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-950">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 w-64 flex flex-col',
          'bg-white dark:bg-surface-900',
          'border-r border-surface-200 dark:border-surface-800',
          'transition-transform duration-200 ease-out',
          'lg:relative lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-surface-200 dark:border-surface-800">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="font-bold text-surface-900 dark:text-white tracking-tight text-lg">
            Learnova
          </span>
          <button
            className="ml-auto lg:hidden p-1 rounded text-surface-400"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                    : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-surface-900 dark:hover:text-surface-100'
                )
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="px-3 py-4 border-t border-surface-200 dark:border-surface-800 space-y-1">
          <button onClick={toggle} className="btn-ghost w-full justify-start">
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {isDark ? 'Light mode' : 'Dark mode'}
          </button>
          <button
            onClick={() => logout()}
            className="btn-ghost w-full justify-start text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>

        {/* User chip */}
        <div
          className="mx-3 mb-3 p-3 rounded-xl bg-surface-50 dark:bg-surface-800 flex items-center gap-3 cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
          onClick={() => navigate('/dashboard')}
        >
          <div className="w-8 h-8 rounded-full bg-brand-600 text-white text-xs font-semibold flex items-center justify-center flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-surface-900 dark:text-surface-100 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-surface-400 truncate">{user?.email}</p>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-surface-400 ml-auto flex-shrink-0" />
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
          >
            <Menu className="w-5 h-5 text-surface-600 dark:text-surface-400" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center">
              <GraduationCap className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-surface-900 dark:text-white">Learnova</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
