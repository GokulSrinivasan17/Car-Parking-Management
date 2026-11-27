import React from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * Reusable inline error alert with a recognizable red error icon.
 * Preserves light/dark theme contrast and never renders when message is empty.
 */
const InlineError = ({ message, className = '' }) => {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 ${className}`}
    >
      <AlertCircle
        size={16}
        className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <span className="leading-relaxed">{message}</span>
    </div>
  );
};

export default InlineError;
