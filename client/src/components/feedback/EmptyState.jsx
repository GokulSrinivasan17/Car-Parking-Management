import React from 'react';
import { Car } from 'lucide-react';

/**
 * Reusable EmptyState illustration for empty lists, filters, and queues.
 */
const EmptyState = ({
  icon: Icon = Car,
  title = 'Nothing to show here',
  description = 'There are no records matching your current view.',
  action = null,
  className = '',
}) => {
  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-2xl p-8 sm:p-10 text-center border border-slate-200 dark:border-slate-800 space-y-3 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto border border-slate-200/70 dark:border-slate-700">
        <Icon size={22} aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-sm mx-auto">
        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">{title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
};

export default EmptyState;
