import React from 'react';
import { Link } from 'react-router-dom';
import { WifiOff, AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Button from '../ui/Button';

/**
 * Reusable ErrorState for API/network failures and failed data loads.
 * Never exposes stack traces or sensitive server details.
 */
const ErrorState = ({
  title = 'Unable to load data',
  message = 'We could not reach the ParkSmart server right now. Please check your connection and try again.',
  type = 'network', // 'network' | 'server' | 'generic'
  onRetry,
  retrying = false,
  showHomeLink = false,
  className = '',
}) => {
  const isNetwork = type === 'network';
  const Icon = isNetwork ? WifiOff : AlertTriangle;

  return (
    <div
      role="alert"
      className={`bg-white dark:bg-slate-900 rounded-2xl border border-rose-200/80 dark:border-rose-900/70 p-8 text-center shadow-sm max-w-lg mx-auto space-y-4 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-900/60 flex items-center justify-center mx-auto">
        <Icon size={22} aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">{title}</h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        {onRetry && (
          <Button type="button" onClick={onRetry} loading={retrying} size="sm" variant="primary">
            <RefreshCw size={14} />
            <span>{retrying ? 'Retrying...' : 'Try Again'}</span>
          </Button>
        )}
        {showHomeLink && (
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Home size={14} />
            <span>Go Home</span>
          </Link>
        )}
      </div>
    </div>
  );
};

export default ErrorState;
