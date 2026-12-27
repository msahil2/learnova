import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { ProcessingBanner } from '@/components/notifications/ProcessingBanner';
import { KeyboardShortcutsPanel } from '@/components/common/KeyboardShortcutsPanel';
import { CommandPalette } from '@/components/common/CommandPalette';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { OfflineBanner, PWAInstallBanner } from '@/components/pwa/PWABanners';
import { useSSE } from '@/hooks/useSSE';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

import LoginPage     from '@/pages/LoginPage';
import RegisterPage  from '@/pages/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import DocumentsPage from '@/pages/DocumentsPage';
import ChatListPage  from '@/pages/ChatListPage';
import ChatPage      from '@/pages/ChatPage';
import StudyPage     from '@/pages/StudyPage';
import ProgressPage  from '@/pages/ProgressPage';
import SearchPage    from '@/pages/SearchPage';
import ProfilePage   from '@/pages/ProfilePage';
import NotFoundPage  from '@/pages/NotFoundPage';

function AppContent() {
  useSSE();                  // real-time document processing
  useKeyboardShortcuts();    // global keyboard navigation

  return (
    <>
      <Routes>
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard"    element={<DashboardPage />} />
          <Route path="/documents"    element={<DocumentsPage />} />
          <Route path="/chat"         element={<ChatListPage />} />
          <Route path="/chat/:chatId" element={<ChatPage />} />
          <Route path="/study"        element={<StudyPage />} />
          <Route path="/progress"     element={<ProgressPage />} />
          <Route path="/search"       element={<SearchPage />} />
          <Route path="/profile"      element={<ProfilePage />} />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      {/* Global UI overlays */}
      <CommandPalette />
      <KeyboardShortcutsPanel />
      <ProcessingBanner />
      <OfflineBanner />
      <PWAInstallBanner />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppContent />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
