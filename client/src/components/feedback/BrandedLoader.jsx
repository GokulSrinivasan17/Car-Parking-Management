import React from 'react';
import { Car } from 'lucide-react';

/**
 * BrandedLoader
 * Subtle, parking-themed loading indicator supporting light/dark themes
 * and prefers-reduced-motion.
 */
const BrandedLoader = ({ message = 'Loading ParkSmart...', fullHeight = true }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        fullHeight ? 'min-h-[65vh]' : 'py-12'
      } flex flex-col items-center justify-center px-4 text-center`}
    >
      <div className="relative flex items-center justify-center w-16 h-16 mb-4">
        {/* Outer parking bay ring */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl border-2 border-indigo-200 dark:border-indigo-900/70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl border-2 border-transparent border-t-indigo-600 dark:border-t-indigo-400 animate-spin motion-reduce:animate-none"
        />
        {/* Inner car badge */}
        <div className="w-11 h-11 rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center shadow-sm">
          <Car size={22} className="motion-safe:animate-pulse motion-reduce:animate-none" aria-hidden="true" />
        </div>
      </div>

      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{message}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Syncing bay telemetry</p>
    </div>
  );
};

export default BrandedLoader;
