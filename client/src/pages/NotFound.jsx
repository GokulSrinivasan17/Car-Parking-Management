import React from 'react';
import { Link } from 'react-router-dom';
import { Car, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 text-center">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 sm:p-12 border border-slate-200 dark:border-slate-800 shadow-sm max-w-md w-full space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white mx-auto shadow-sm">
          <Car size={28} />
        </div>
        <div className="space-y-2">
          <h1 className="text-5xl font-black text-slate-900 dark:text-slate-50 tabular-nums">404</h1>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Parking Bay Not Found</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            The page or parking resource you are looking for has moved or does not exist.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 shadow-sm transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to Main Entrance</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
