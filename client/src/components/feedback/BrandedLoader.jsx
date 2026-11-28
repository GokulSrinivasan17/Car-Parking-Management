import React from 'react';
import { Car } from 'lucide-react';

/**
 * BrandedLoader
 * Parking-themed loading indicator with a car driving in circular motion
 * around a roundabout track, supporting light/dark themes and prefers-reduced-motion.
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
      <div className="relative flex items-center justify-center w-20 h-20 mb-5">
        {/* Circular roundabout track */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-dashed border-indigo-200 dark:border-indigo-800/80"
        />

        {/* Center Parking 'P' Hub */}
        <div
          aria-hidden="true"
          className="w-9 h-9 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-400 font-extrabold text-sm flex items-center justify-center select-none"
        >
          P
        </div>

        {/* Orbiting Car driving clockwise along the circular track */}
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-spin motion-reduce:animate-none"
          style={{ animationDuration: '1.6s' }}
        >
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/30">
            <Car size={15} aria-hidden="true" />
          </div>
        </div>
      </div>

      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{message}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Syncing bay telemetry</p>
    </div>
  );
};

export default BrandedLoader;
