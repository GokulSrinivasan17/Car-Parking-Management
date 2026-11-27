import React from 'react';
import { motion } from 'framer-motion';

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'indigo', trend, onClick }) => {
  const colorMap = {
    indigo: {
      iconBg: 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-indigo-500/20',
      glow: 'hover:border-indigo-300 dark:hover:border-indigo-700'
    },
    emerald: {
      iconBg: 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-emerald-500/20',
      glow: 'hover:border-emerald-300 dark:hover:border-emerald-700'
    },
    amber: {
      iconBg: 'bg-amber-500 text-white shadow-amber-500/20',
      glow: 'hover:border-amber-300 dark:hover:border-amber-700'
    },
    rose: {
      iconBg: 'bg-rose-600 dark:bg-rose-500 text-white shadow-rose-500/20',
      glow: 'hover:border-rose-300 dark:hover:border-rose-700'
    },
    blue: {
      iconBg: 'bg-blue-600 dark:bg-blue-500 text-white shadow-blue-500/20',
      glow: 'hover:border-blue-300 dark:hover:border-blue-700'
    },
    slate: {
      iconBg: 'bg-slate-700 text-white shadow-slate-700/20',
      glow: 'hover:border-slate-300 dark:hover:border-slate-700'
    }
  };

  const scheme = colorMap[color] || colorMap.indigo;

  const handleKeyDown = (e) => {
    if (onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <motion.div
      whileHover={{ y: -2, transition: { duration: 0.15 } }}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`bg-white dark:bg-slate-900/90 p-5 rounded-2xl shadow-sm border border-slate-200/90 dark:border-slate-800 transition-all duration-200 ${scheme.glow} ${
        onClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">{title}</p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight tabular-nums">{value}</h3>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-md shrink-0 ${scheme.iconBg}`}>
            <Icon size={22} />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          {trend}
        </div>
      )}
    </motion.div>
  );
};

export default StatCard;
