import React, { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { 
  Car, 
  Bike, 
  Clock, 
  Calendar, 
  Plus, 
  Receipt, 
  Search, 
  CreditCard, 
  Layers, 
  ArrowRight, 
  Sparkles 
} from 'lucide-react';
import { formatCurrency, formatDateTime, getStatusBadgeConfig } from '../utils/helpers';
import StatCard from '../components/common/StatCard';
import ConfirmModal from '../components/common/ConfirmModal';
import LiveParkingPass from '../components/parking/LiveParkingPass';
import ReceiptModal from '../components/parking/ReceiptModal';
import BrandedLoader from '../components/feedback/BrandedLoader';
import ErrorState from '../components/feedback/ErrorState';
import EmptyState from '../components/feedback/EmptyState';
import useVisibilityPolling from '../hooks/useVisibilityPolling';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const { showSuccess, showError, showInfo } = useToast();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [selectedBookingForReceipt, setSelectedBookingForReceipt] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'end' | 'cancel', bookingId }
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeHistoryTab, setActiveHistoryTab] = useState('All'); // All, Completed, Cancelled

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchMyBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, navigate]);

  useVisibilityPolling(() => fetchMyBookings(false), 15000, Boolean(user));

  const fetchMyBookings = async (isManualRetry = false) => {
    if (isManualRetry) setRetrying(true);
    try {
      const { data } = await api.get('/bookings/mybookings');
      setBookings(data);
      setFetchError(false);
    } catch (error) {
      console.error('Error loading my bookings:', error);
      if (error.response?.status !== 401 && bookings.length === 0) {
        setFetchError(true);
      }
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  };

  const handleEndBooking = (bookingId) => {
    setConfirmError('');
    setConfirmAction({ type: 'end', bookingId });
  };

  const handleCancelBooking = (bookingId) => {
    setConfirmError('');
    setConfirmAction({ type: 'cancel', bookingId });
  };

  const handleConfirmAction = async () => {
    if (!confirmAction || confirmLoading) return;
    setConfirmError('');
    setConfirmLoading(true);
    try {
      if (confirmAction.type === 'end') {
        const { data } = await api.put(`/bookings/${confirmAction.bookingId}/end`);
        showSuccess(`Parking session ended! Total Amount: ${formatCurrency(data.totalAmount)}`);
        setSelectedBookingForReceipt(data);
        fetchMyBookings();
      } else if (confirmAction.type === 'cancel') {
        await api.put(`/bookings/${confirmAction.bookingId}/cancel`);
        showInfo('Booking request cancelled.');
        fetchMyBookings();
      }
      setConfirmAction(null);
    } catch (error) {
      console.error(`Error performing ${confirmAction.type} action:`, error);
      const msg =
        error.response?.data?.message ||
        (confirmAction.type === 'end' ? 'Failed to end booking session' : 'Failed to cancel booking request');
      setConfirmError(msg);
      showError(msg);
    } finally {
      setConfirmLoading(false);
    }
  };

  if (loading) {
    return <BrandedLoader message="Loading your dashboard..." />;
  }

  if (fetchError) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ErrorState
          title="Unable to load your dashboard"
          message="We could not retrieve your parking bookings. Please check your connection and try again."
          onRetry={() => fetchMyBookings(true)}
          retrying={retrying}
          showHomeLink
        />
      </div>
    );
  }

  const activeBookings = bookings.filter((b) => b.status === 'Active');
  const pendingBookings = bookings.filter((b) => b.status === 'Pending');
  const pastBookings = bookings.filter((b) => b.status === 'Completed' || b.status === 'Cancelled' || b.status === 'Rejected');

  const totalSpent = pastBookings
    .filter((b) => b.status === 'Completed')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  const filteredHistory = pastBookings.filter((b) => {
    const matchesSearch = 
      b.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.slot?.slotNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.ticketNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (activeHistoryTab === 'All') return matchesSearch;
    return matchesSearch && b.status === activeHistoryTab;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-10">
      {/* Welcome Banner */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-100 dark:border-indigo-800/70">
            <Sparkles size={14} />
            <span>Driver Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
            Hello, {user?.name}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl">
            Manage your live parked vehicles, track elapsed parking duration, and view official tax invoices.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/booking"
            className="px-5 py-3 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 shadow-sm transition-colors flex items-center gap-2 shrink-0"
          >
            <Plus size={18} />
            <span>Reserve New Bay</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Passes"
          value={activeBookings.length}
          subtitle="Vehicles currently parked"
          icon={Car}
          color="emerald"
        />
        <StatCard
          title="Pending Requests"
          value={pendingBookings.length}
          subtitle="Waiting for check-in"
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="Total Bookings"
          value={bookings.length}
          subtitle="All-time reservations"
          icon={Layers}
          color="indigo"
        />
        <StatCard
          title="Total Spent"
          value={formatCurrency(totalSpent)}
          subtitle="Completed sessions"
          icon={CreditCard}
          color="blue"
        />
      </div>

      {/* Active Live Parking Passes Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              Active Parking Passes ({activeBookings.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Live duration tickers and dynamic fare calculation</p>
          </div>
        </div>

        {activeBookings.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No active parking sessions"
            description="You do not have any vehicle currently parked. Ready to park? Browse our available bays."
            action={
              <Link
                to="/booking"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-950 transition-colors"
              >
                <span>Find &amp; Book a Slot</span>
                <ArrowRight size={14} />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeBookings.map((booking) => (
              <LiveParkingPass
                key={booking._id}
                booking={booking}
                onEndBooking={handleEndBooking}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pending Requests Section */}
      {pendingBookings.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <Clock size={20} className="text-amber-500" />
            Pending Booking Requests ({pendingBookings.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingBookings.map((booking) => (
              <div
                key={booking._id}
                className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-amber-300/80 dark:border-amber-800/70 shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm">
                      {booking.vehicleType === 'Car' ? <Car size={20} /> : <Bike size={20} />}
                    </div>
                    <div>
                      <div className="font-mono font-bold text-base text-slate-900 dark:text-slate-50">
                        {booking.vehicleNumber}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Slot {booking.slot?.slotNumber} (Floor {booking.slot?.floor} · Zone {booking.slot?.zone})
                      </div>
                    </div>
                  </div>

                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    Awaiting Check-in
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">Requested At</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{formatDateTime(booking.requestTime)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">Stay Duration</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{booking.requestedDuration} Day(s)</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                    Est. Amount: {formatCurrency(booking.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCancelBooking(booking._id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 transition-colors"
                  >
                    Cancel Request
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parking History & Invoices */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Calendar size={20} className="text-slate-500 dark:text-slate-400" />
              Parking History &amp; Invoices
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">View past sessions, download or print digital tax receipts</p>
          </div>

          {/* Search & Tabs */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                aria-label="Search booking history"
                placeholder="Search vehicle or ticket..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-48 sm:w-56"
              />
            </div>

            <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-slate-200 dark:border-slate-700 text-xs font-bold">
              {['All', 'Completed', 'Cancelled'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveHistoryTab(tab)}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    activeHistoryTab === tab
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 text-left">Ticket / Date</th>
                  <th className="px-5 py-3.5 text-left">Vehicle</th>
                  <th className="px-5 py-3.5 text-left">Slot &amp; Zone</th>
                  <th className="px-5 py-3.5 text-left">Duration</th>
                  <th className="px-5 py-3.5 text-left">Status</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-center">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {filteredHistory.map((booking) => {
                  const badge = getStatusBadgeConfig(booking.status);
                  return (
                    <tr key={booking._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-800 dark:text-slate-100">
                          {booking.ticketNumber || `TKT-${booking._id.substring(0, 8).toUpperCase()}`}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatDateTime(booking.startTime || booking.requestTime)}
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
                            {booking.vehicleType === 'Car' ? <Car size={14} /> : <Bike size={14} />}
                          </div>
                          <div>
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-50 block">
                              {booking.vehicleNumber}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">{booking.vehicleType}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap font-medium text-slate-700 dark:text-slate-200">
                        Slot {booking.slot?.slotNumber || '-'}
                        <span className="text-slate-500 dark:text-slate-400 text-[10px] block">
                          Floor {booking.slot?.floor} · Zone {booking.slot?.zone}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300 tabular-nums">
                        {booking.actualDuration 
                          ? `${booking.actualDuration} Day(s)` 
                          : `${booking.requestedDuration} Day(s)`}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${badge.bg} inline-flex items-center gap-1`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                        {booking.rejectionReason && (
                          <div className="text-[10px] text-rose-500 dark:text-rose-400 mt-1 max-w-[150px] truncate" title={booking.rejectionReason}>
                            Reason: {booking.rejectionReason}
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-right font-extrabold text-slate-900 dark:text-slate-50 text-sm tabular-nums">
                        <div>{formatCurrency(booking.totalAmount)}</div>
                        {booking.status === 'Cancelled' && (
                          <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Cancelled / ₹0 Paid</div>
                        )}
                        {booking.status === 'Rejected' && (
                          <div className="text-[10px] font-medium text-rose-500 dark:text-rose-400">Rejected / Unpaid</div>
                        )}
                        {booking.status === 'Pending' && (
                          <div className="text-[10px] font-medium text-amber-600 dark:text-amber-400">Estimated (Unpaid)</div>
                        )}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedBookingForReceipt(booking)}
                          className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/70 transition-colors inline-flex items-center gap-1 font-bold text-[11px]"
                          title={booking.status === 'Cancelled' ? "View Cancellation Record" : "View Receipt"}
                        >
                          <Receipt size={14} />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredHistory.length === 0 && (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs space-y-1">
                <p className="font-semibold text-slate-700 dark:text-slate-200 text-sm">No records found</p>
                <p>You do not have any past booking records matching your filters.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        onClose={() => {
          if (!confirmLoading) {
            setConfirmError('');
            setConfirmAction(null);
          }
        }}
        onConfirm={handleConfirmAction}
        loading={confirmLoading}
        error={confirmError}
        title={confirmAction?.type === 'end' ? 'End Parking Session' : 'Cancel Booking Request'}
        message={
          confirmAction?.type === 'end'
            ? 'Are you ready to checkout, free up the bay, and generate your final parking invoice?'
            : 'Are you sure you want to cancel this pending booking request?'
        }
        confirmText={confirmAction?.type === 'end' ? 'Checkout & Pay' : 'Cancel Booking'}
        variant={confirmAction?.type === 'end' ? 'primary' : 'danger'}
      />

      {/* Invoice Receipt Modal */}
      <ReceiptModal
        isOpen={Boolean(selectedBookingForReceipt)}
        onClose={() => setSelectedBookingForReceipt(null)}
        booking={selectedBookingForReceipt}
      />
    </div>
  );
};

export default Dashboard;
