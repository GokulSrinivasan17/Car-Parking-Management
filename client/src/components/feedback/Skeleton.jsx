import React from 'react';

/**
 * Base Skeleton block respecting light/dark themes and reduced motion.
 */
export const Skeleton = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`rounded-xl bg-slate-200/80 dark:bg-slate-800/90 animate-pulse motion-reduce:animate-none ${className}`}
  />
);

/**
 * Skeleton for StatCard grids to prevent layout shifts.
 */
export const StatCardsSkeleton = ({ count = 4 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-hidden="true">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3"
      >
        <div className="space-y-2.5 flex-1">
          <Skeleton className="h-3 w-24 rounded-md" />
          <Skeleton className="h-8 w-16 rounded-lg" />
          <Skeleton className="h-3 w-32 rounded-md" />
        </div>
        <Skeleton className="w-11 h-11 rounded-xl shrink-0" />
      </div>
    ))}
  </div>
);

/**
 * Skeleton for Parking Slot Grids (Home preview & BookingPage).
 */
export const SlotGridSkeleton = ({ count = 12 }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4" aria-hidden="true">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-14 rounded-md" />
          <Skeleton className="h-4 w-16 rounded-full" />
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-4 w-16 rounded-md" />
          <Skeleton className="h-4 w-10 rounded-md" />
        </div>
      </div>
    ))}
  </div>
);

/**
 * Skeleton for Driver Dashboard initial load.
 */
export const DashboardSkeleton = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-10" aria-label="Loading dashboard">
    <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="space-y-3 flex-1">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="h-4 w-80 max-w-full rounded-md" />
      </div>
      <Skeleton className="h-11 w-40 rounded-xl shrink-0" />
    </div>

    <StatCardsSkeleton count={4} />

    <div className="space-y-4">
      <Skeleton className="h-6 w-52 rounded-lg" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <Skeleton className="h-20 w-full rounded-none" />
            <div className="p-5 space-y-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-8 rounded-lg" />
                <Skeleton className="h-8 rounded-lg" />
              </div>
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/**
 * Skeleton for Admin Dashboard initial load.
 */
export const AdminDashboardSkeleton = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8" aria-label="Loading admin console">
    <Skeleton className="h-36 w-full rounded-3xl" />
    <StatCardsSkeleton count={4} />
    <Skeleton className="h-14 w-full rounded-2xl" />
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Skeleton className="h-56 w-full rounded-2xl" />
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  </div>
);

export default Skeleton;
