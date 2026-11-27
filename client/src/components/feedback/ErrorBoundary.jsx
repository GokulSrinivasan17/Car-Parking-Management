import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Button from '../ui/Button';

/**
 * React Error Boundary
 * Prevents isolated component errors from crashing the entire ParkSmart app.
 * Never exposes stack traces or sensitive internal error details to users.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log technical details safely to console for diagnostics
    console.error('ParkSmart ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.compact) {
        return (
          <div
            role="alert"
            className="fixed bottom-5 right-5 z-50 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 rounded-2xl p-4 shadow-lg max-w-xs space-y-2"
          >
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold">
              <AlertTriangle size={15} />
              <span>Assistant temporarily unavailable</span>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={this.handleReset}>
              <RefreshCw size={13} />
              <span>Reload Widget</span>
            </Button>
          </div>
        );
      }

      return (
        <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
          <div
            role="alert"
            className="bg-white dark:bg-slate-900 rounded-2xl p-8 sm:p-10 border border-slate-200 dark:border-slate-800 shadow-sm max-w-md w-full text-center space-y-5"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 flex items-center justify-center mx-auto">
              <AlertTriangle size={26} />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                Something went wrong
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                An unexpected UI error occurred. Your parking data is safe — try refreshing this view or returning home.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button type="button" onClick={this.handleReset} variant="primary" size="md">
                <RefreshCw size={15} />
                <span>Try Again</span>
              </Button>
              <a
                href="/"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Home size={15} />
                <span>Back to Home</span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
