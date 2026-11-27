import React from 'react';
import Modal from '../common/Modal';
import {
  Printer,
  CheckCircle2,
  XCircle,
  Car,
  Calendar,
  Clock,
  MapPin
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const ReceiptModal = ({ isOpen, onClose, booking }) => {
  if (!booking) return null;

  const isCancelled = booking.status === 'Cancelled';
  const isRejected = booking.status === 'Rejected';
  const isPending = booking.status === 'Pending';
  const isCompleted = booking.status === 'Completed';
  const isActive = booking.status === 'Active';

  // Authoritative Modal Title
  let modalTitle = 'Digital Parking Pass & Record';
  if (isCancelled) modalTitle = 'Booking Record & Cancellation Receipt';
  else if (isCompleted) modalTitle = 'Official Parking Receipt & Summary';
  else if (isPending) modalTitle = 'Booking Request Summary (Pending)';
  else if (isRejected) modalTitle = 'Booking Request Summary (Rejected)';

  // Authoritative Header Badge
  let headerTitle = 'ParkSmart Official Ticket';
  if (isCancelled) headerTitle = 'ParkSmart Official Record (Cancelled)';
  else if (isRejected) headerTitle = 'ParkSmart Official Record (Rejected)';

  // Authoritative Amount & Payment Status Labels
  let amountLabel = 'Estimated Booking Amount';
  let paymentStatusLabel = 'Due at Exit';
  let paymentStatusColor = 'text-amber-600';

  if (isCancelled) {
    amountLabel = 'Estimated Booking Amount';
    paymentStatusLabel = 'Cancelled (₹0 Collected)';
    paymentStatusColor = 'text-slate-500';
  } else if (isRejected) {
    amountLabel = 'Estimated Booking Amount';
    paymentStatusLabel = 'Rejected (₹0 Collected)';
    paymentStatusColor = 'text-rose-600';
  } else if (isPending) {
    amountLabel = 'Estimated Booking Amount';
    paymentStatusLabel = 'Pending Approval (Unpaid)';
    paymentStatusColor = 'text-amber-600';
  } else if (isCompleted) {
    amountLabel = 'Total Session Amount';
    paymentStatusLabel = 'Session Completed';
    paymentStatusColor = 'text-emerald-600';
  } else if (isActive) {
    amountLabel = 'Estimated Session Amount';
    paymentStatusLabel = 'Active (Due at Exit)';
    paymentStatusColor = 'text-blue-600';
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} maxWidth="max-w-md">
      <div className="space-y-4 print:p-0" id="parking-receipt-print">
        {/* Ticket Header Card */}
        <div className={`text-center p-4 rounded-2xl text-white relative overflow-hidden shadow-lg ${
          isCancelled ? 'bg-gradient-to-br from-slate-900 to-slate-800' : 'bg-gradient-to-br from-slate-900 to-indigo-950'
        }`}>
          <div className="flex items-center justify-center gap-2 mb-1">
            <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${isCancelled ? 'bg-slate-700' : 'bg-indigo-600'}`}>
              <Car size={14} />
            </div>
            <span className="text-sm font-extrabold tracking-wider uppercase">{headerTitle}</span>
          </div>

          <div className="my-2">
            <span className="text-xs text-indigo-300 font-mono tracking-widest block">TICKET NUMBER</span>
            <span className={`text-lg font-mono font-bold tracking-wider ${isCancelled ? 'text-slate-300' : 'text-emerald-400'}`}>
              {booking.ticketNumber || `TKT-${booking._id?.substring(0, 8).toUpperCase()}`}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-white/90">
            {isCancelled || isRejected ? (
              <XCircle size={12} className={isCancelled ? "text-slate-400" : "text-rose-400"} />
            ) : isPending ? (
              <Clock size={12} className="text-amber-400" />
            ) : (
              <CheckCircle2 size={12} className="text-emerald-400" />
            )}
            <span>Status: {booking.status}</span>
          </div>

          {/* Barcode Mock Visual */}
          <div className="mt-3 pt-3 border-t border-white/10 flex flex-col items-center">
            <div className="h-7 w-4/5 flex justify-between items-center opacity-80 gap-[2px]">
              {Array.from({ length: 36 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-full bg-white ${
                    i % 3 === 0 ? 'w-1' : i % 2 === 0 ? 'w-0.5' : 'w-1.5'
                  }`}
                />
              ))}
            </div>
            <span className="text-[9px] font-mono text-slate-400 mt-1 tracking-widest">
              PARK-{booking._id?.substring(0, 12)}
            </span>
          </div>
        </div>

        {/* Cancellation Notice Banner */}
        {isCancelled && (
          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <XCircle size={14} className="text-slate-500" />
              <span>Reservation Cancelled</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              This reservation was cancelled and is retained for audit records. No parking fees were collected or paid.
            </p>
          </div>
        )}

        {/* Rejection Notice Banner */}
        {isRejected && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-rose-900">
              <XCircle size={14} className="text-rose-500" />
              <span>Booking Request Rejected</span>
            </div>
            <p className="text-[11px] text-rose-600 leading-relaxed">
              {booking.rejectionReason || 'This booking request was rejected by administration. No payment was collected.'}
            </p>
          </div>
        )}

        {/* Details List */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 space-y-3 text-xs">
          <div className="flex justify-between items-center py-1 border-b border-slate-200/60 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
              <Car size={14} className="text-slate-400" /> Vehicle Number
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-50 text-sm">
              {booking.vehicleNumber}
            </span>
          </div>

          <div className="flex justify-between items-center py-1 border-b border-slate-200/60 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
              <MapPin size={14} className="text-slate-400" /> Slot & Zone
            </span>
            <span className="font-bold text-slate-800 dark:text-slate-100">
              Slot {booking.slot?.slotNumber || '-'} (Floor {booking.slot?.floor || '-'}, Zone {booking.slot?.zone || '-'})
            </span>
          </div>

          <div className="flex justify-between items-center py-1 border-b border-slate-200/60 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
              <Clock size={14} className="text-slate-400" /> Request / Entry Time
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {booking.startTime ? formatDateTime(booking.startTime) : formatDateTime(booking.requestTime)}
            </span>
          </div>

          {booking.endTime && (
            <div className="flex justify-between items-center py-1 border-b border-slate-200/60 dark:border-slate-700">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                <Clock size={14} className="text-slate-400" /> Exit Time
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {formatDateTime(booking.endTime)}
              </span>
            </div>
          )}

          <div className="flex justify-between items-center py-1 border-b border-slate-200/60 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
              <Calendar size={14} className="text-slate-400" /> Total Duration
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-50">
              {booking.actualDuration
                ? `${booking.actualDuration} Day${booking.actualDuration > 1 ? 's' : ''}`
                : `${booking.requestedDuration} Day${booking.requestedDuration > 1 ? 's' : ''} (Est.)`}
            </span>
          </div>

          {/* Pricing Breakdown */}
          <div className="pt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            <div className="flex justify-between">
              <span>Base Fare (First Day)</span>
              <span>{formatCurrency(booking.baseAmount || (booking.vehicleType === 'Car' ? 50 : 20))}</span>
            </div>
            <div className="flex justify-between">
              <span>Additional Time Fare</span>
              <span>{formatCurrency(booking.additionalAmount || 0)}</span>
            </div>
            <div className="pt-2 border-t border-slate-300 dark:border-slate-700 flex justify-between items-center text-sm font-extrabold text-slate-900 dark:text-slate-50">
              <span>{amountLabel}</span>
              <span className="text-indigo-600 dark:text-indigo-400 text-base">{formatCurrency(booking.totalAmount)}</span>
            </div>
            <div className="flex justify-between items-center text-xs font-semibold pt-1 border-t border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 dark:text-slate-400">Payment Status</span>
              <span className={`font-bold ${paymentStatusColor}`}>{paymentStatusLabel}</span>
            </div>
          </div>
        </div>

        {/* Print / Actions Button */}
        <div className="flex items-center gap-3 pt-2 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
          >
            <Printer size={16} />
            Print Record
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white font-bold text-sm hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ReceiptModal;
