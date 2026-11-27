import React from 'react';
import { Link } from 'react-router-dom';
import { ServerCrash, RefreshCw, ArrowLeft } from 'lucide-react';
import Button from '../ui/Button';

/**
 * Dedicated 500 Server Error page.
 */
const ServerErrorPage = ({ onRetry }) => {
  const handleRefresh = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 text-center">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 sm:p-12 border border-slate-200 dark:border-slate-800 shadow-sm max-w-md w-full space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 flex items-center justify-center mx-auto">
          <ServerCrash size={28} />
        </div>
        <div className="space-y-2">
          <h1 className="text-5xl font-black text-slate-900 dark:text-slate-50 tabular-nums">500</h1>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Server Temporarily Unavailable</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            Our parking telemetry service encountered an unexpected issue. Please try again in a moment.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button type="button" onClick={handleRefresh} variant="primary" size="md" className="flex-1">
            <RefreshCw size={16} />
            <span>Retry</span>
          </Button>
          <Link
            to="/"
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ServerErrorPage;
