import React from 'react';
import { motion } from 'framer-motion';
import { Car, Bike, Zap } from 'lucide-react';
import { formatCurrency, getStatusBadgeConfig } from '../../utils/helpers';

const SlotCard = ({ slot, onSelect, isSelected = false }) => {
  const isAvailable = slot.status === 'Available';
  const isOccupied = slot.status === 'Occupied';
  const badgeConfig = getStatusBadgeConfig(slot.status);

  const getBorderColor = () => {
    if (isSelected) return 'border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-500/30 shadow-md bg-white dark:bg-slate-900';
    if (isAvailable) return 'border-emerald-200 dark:border-emerald-800/80 hover:border-emerald-400 dark:hover:border-emerald-600 bg-white dark:bg-slate-900 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/30';
    if (isOccupied) return 'border-rose-200 dark:border-rose-900/70 bg-rose-50/30 dark:bg-rose-950/20';
    return 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50 opacity-80';
  };

  const handleActivate = () => {
    if (isAvailable && onSelect) {
      onSelect(slot);
    }
  };

  const handleKeyDown = (e) => {
    if (isAvailable && onSelect && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onSelect(slot);
    }
  };

  return (
    <motion.div
      whileHover={isAvailable ? { y: -2 } : {}}
      whileTap={isAvailable ? { scale: 0.99 } : {}}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect && isAvailable ? 0 : undefined}
      aria-disabled={onSelect && !isAvailable ? 'true' : undefined}
      aria-label={`Slot ${slot.slotNumber}, Floor ${slot.floor}, Zone ${slot.zone}, ${slot.type}, ${slot.status}`}
      className={`relative rounded-2xl p-4 border transition-all duration-150 flex flex-col justify-between select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${getBorderColor()} ${
        isAvailable && onSelect ? 'cursor-pointer' : isAvailable ? 'cursor-default' : 'cursor-not-allowed'
      }`}
    >
      {/* Top Bar with Slot ID & Type Badge */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-mono font-extrabold text-base text-slate-900 dark:text-slate-50 tracking-tight truncate">
            {slot.slotNumber}
          </span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
            F{slot.floor} · Z{slot.zone}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeConfig.bg} flex items-center gap-1`}>
            <span className={`w-1.5 h-1.5 rounded-full ${badgeConfig.dot}`} />
            {badgeConfig.label}
          </span>
        </div>
      </div>

      {/* Center Visual Bay */}
      <div className="my-2 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center relative overflow-hidden group">
        {slot.type === 'Car' ? (
          <Car 
            size={32} 
            className={`transition-transform duration-200 ${
              isAvailable 
                ? 'text-emerald-600 dark:text-emerald-400 group-hover:scale-105' 
                : isOccupied 
                  ? 'text-rose-500 dark:text-rose-400' 
                  : 'text-slate-400 dark:text-slate-500'
            }`} 
          />
        ) : (
          <Bike 
            size={32} 
            className={`transition-transform duration-200 ${
              isAvailable 
                ? 'text-emerald-600 dark:text-emerald-400 group-hover:scale-105' 
                : isOccupied 
                  ? 'text-rose-500 dark:text-rose-400' 
                  : 'text-slate-400 dark:text-slate-500'
            }`} 
          />
        )}

        <div className="mt-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          {slot.type} Spot
        </div>

        {isOccupied && slot.currentVehicle?.vehicleNumber && (
          <div className="mt-1 px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 text-[10px] font-mono font-bold tracking-wider">
            {slot.currentVehicle.vehicleNumber}
          </div>
        )}
      </div>

      {/* Bottom Pricing & Call-to-action */}
      <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        <div className="text-slate-600 dark:text-slate-300 tabular-nums">
          <span className="font-extrabold text-slate-900 dark:text-slate-50">{formatCurrency(slot.basePrice || (slot.type === 'Car' ? 50 : 20))}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400"> (1st day)</span>
        </div>
        
        {isAvailable ? (
          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 group-hover:underline flex items-center gap-0.5">
            Book <Zap size={12} />
          </span>
        ) : (
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isOccupied ? 'In Use' : 'Closed'}
          </span>
        )}
      </div>
    </motion.div>
  );
};

export default SlotCard;
