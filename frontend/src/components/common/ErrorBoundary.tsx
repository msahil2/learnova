import { Component, ErrorInfo, ReactNode } from 'react';
import { GraduationCap, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * Application-level error boundary.
 * Catches runtime JS errors that bubble up from the component tree,
 * shows a friendly recovery UI instead of a blank screen.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    // In production you'd send this to Sentry / LogRocket
    console.error('[ErrorBoundary] Uncaught error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    if (this.props.fallback) return this.props.fallback;

    const isDev = import.meta.env.DEV;

    return (
      <div className="min-h-screen bg-surface-50 dark:bg-surface-950 flex items-center justify-center p-6">
        <div className="max-w-lg w-full text-center">
          {/* Icon */}
          <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-5">
            <GraduationCap className="w-8 h-8 text-red-500" />
          </div>

          <h1 className="text-xl font-bold text-surface-900 dark:text-surface-100 mb-2">
            Something went wrong
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mb-6">
            An unexpected error occurred. Your data is safe — try refreshing the page.
          </p>

          {/* Dev-only error details */}
          {isDev && this.state.error && (
            <div className="text-left mb-6 p-4 rounded-xl bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 overflow-auto max-h-48">
              <p className="text-xs font-mono font-bold text-red-600 dark:text-red-400 mb-2">
                {this.state.error.name}: {this.state.error.message}
              </p>
              <pre className="text-xs font-mono text-surface-500 whitespace-pre-wrap leading-relaxed">
                {this.state.error.stack?.split('\n').slice(1, 6).join('\n')}
              </pre>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 justify-center">
            <button
              onClick={this.handleReset}
              className="btn-primary"
            >
              <RefreshCw className="w-4 h-4" />
              Try again
            </button>
            <a href="/dashboard" className="btn-secondary">
              <Home className="w-4 h-4" />
              Go home
            </a>
          </div>
        </div>
      </div>
    );
  }
}
