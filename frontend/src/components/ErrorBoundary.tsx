import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Something unexpected happened while loading SheCares.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error && /permission|insufficient/i.test(parsed.error)) {
        friendly = 'You do not have permission to access that private record. Please sign in again.';
      }
    } catch {
      if (error.message && /offline|network/i.test(error.message)) {
        friendly = 'Unable to connect right now. Please check your internet connection and try again.';
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('SheCares ErrorBoundary caught:', error, info.componentStack);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--bg)] p-6 text-[var(--text)]">
        <div className="sc-glass-strong max-w-[440px] rounded-[28px] p-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[var(--text)]">
            We hit a small snag
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReload}
            className="sc-btn sc-btn-primary mt-6"
          >
            <RotateCcw className="h-4 w-4" />
            Reload SheCares
          </button>
        </div>
      </div>
    );
  }
}
