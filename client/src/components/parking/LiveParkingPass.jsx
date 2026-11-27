import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Car, 
  Bike, 
  Clock, 
  MapPin, 
  AlertTriangle, 
  Receipt, 
  CheckCircle2
} from 'lucide-react';
import { formatCurrency, calculateLiveBill, formatDateTime } from '../../utils/helpers';

const LiveParkingPass = ({ booking, onEndBooking, isAdminView = false }) => {
  const [elapsedTime, setElapsedTime] = useState('0h 0m 0s');
  const [bill, setBill] = useState({ actualHours: 1, baseAmount: 50, additionalAmount: 0, totalAmount: 50, isOvertime: false });

  useEffect(() => {
    const updateTicker = () => {
      if (!booking?.startTime) return;
      const start = new Date(booking.startTime);
      const now = new Date();
      const diffMs = Math.max(0, now - start);

      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

      setElapsedTime(`${hours}h ${minutes}m ${seconds}s`);
      setBill(calculateLiveBill(booking.startTime, booking.vehicleType, booking.requestedDuration));
    };

    updateTicker();
    const interval = setInterval(updateTicker, 1000);
    return () => clearInterval(interval);
  }, [booking]);

  if (!booking) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
    >
      {/* Header Banner */}
      <div className="bg-slate-900 dark:bg-slate-950 p-4 text-white border-b border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
              {booking.vehicleType === 'Car' ? <Car size={20} /> : <Bike size={20} />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-base sm:text-lg tracking-wider">
                  {booking.vehicleNumber}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium">
                {booking.vehicleModel || `${booking.vehicleType} Vehicle`}
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] text-slate-400 uppercase font-semibold tracking-wider">Accrued Fare</div>
            <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums">{formatCurrency(bill.totalAmount)}</div>
          </div>
        </div>
      </div>

      {/* Ticket Details & Live Timer */}
      <div className="p-5 space-y-4">
        {/* Live Timer Deck */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Clock size={13} className="text-indigo-600 dark:text-indigo-400" /> Elapsed Time
            </span>
            <div className="text-base sm:text-lg font-mono font-extrabold text-slate-900 dark:text-slate-50 mt-0.5 tabular-nums">
              {elapsedTime}
            </div>
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <MapPin size={13} className="text-indigo-600 dark:text-indigo-400" /> Assigned Bay
            </span>
            <div className="text-base sm:text-lg font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
              Slot {booking.slot?.slotNumber || '-'}
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-1">
                (F{booking.slot?.floor} · Z{booking.slot?.zone})
              </span>
            </div>
          </div>
        </div>

        {/* User Info (For Admin View) or Entry Info */}
        <div className="grid grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-semibold uppercase">Driver / Owner</span>
            <span className="font-bold text-slate-800 dark:text-slate-100">{booking.ownerName}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-semibold uppercase">Contact</span>
            <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums">{booking.phoneNumber}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-semibold uppercase">Check-In Time</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">{formatDateTime(booking.startTime)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-semibold uppercase">Requested Stay</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">{booking.requestedDuration} Day(s)</span>
          </div>
        </div>

        {/* Overtime Alert */}
        {bill.isOvertime && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle size={16} className="text-rose-600 dark:text-rose-400 shrink-0" />
            <div>
              <span className="font-bold">Overtime Alert:</span> Vehicle exceeded {booking.requestedDuration} day(s) requested stay. Extra days billed at standard rate.
            </div>
          </div>
        )}

        {/* Ticket Barcode Strip */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-mono">TKT: {booking.ticketNumber || booking._id?.substring(0, 10)}</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 size={12} /> Active Bay
          </span>
        </div>

        {/* Action Button */}
        {onEndBooking && (
          <button
            type="button"
            onClick={() => onEndBooking(booking._id)}
            className="w-full py-2.5 rounded-xl font-bold text-sm bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900/80 transition-colors flex items-center justify-center gap-2"
          >
            <Receipt size={16} />
            <span>{isAdminView ? 'End Session & Settle Bill' : 'Exit Parking & Pay Bill'}</span>
          </button>
        )}
      </div>
    </motion.div>
  );
};

export default LiveParkingPass;
