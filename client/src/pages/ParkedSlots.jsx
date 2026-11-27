import React, { useEffect, useState, useContext } from 'react';
import { 
  Car, 
  Bike, 
  Search
} from 'lucide-react';
import api from '../utils/api';
import AuthContext from '../context/AuthContext';
import LiveParkingPass from '../components/parking/LiveParkingPass';
import { StatCardsSkeleton, SlotGridSkeleton, Skeleton } from '../components/feedback/Skeleton';
import ErrorState from '../components/feedback/ErrorState';
import EmptyState from '../components/feedback/EmptyState';
import useVisibilityPolling from '../hooks/useVisibilityPolling';

const ParkedSlots = () => {
  const { user } = useContext(AuthContext);
  const isAdmin = Boolean(user?.isAdmin);

  const [activeBookings, setActiveBookings] = useState([]);
  const [occupiedSlots, setOccupiedSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All'); // All, Car, Bike

  useEffect(() => {
    fetchOccupancyData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  useVisibilityPolling(() => fetchOccupancyData(false), 15000);

  const fetchOccupancyData = async (isManualRetry = false) => {
    if (isManualRetry) setRetrying(true);
    try {
      if (isAdmin) {
        const { data } = await api.get('/bookings/active');
        setActiveBookings(data);
        setOccupiedSlots([]);
      } else {
        const { data } = await api.get('/slots');
        setOccupiedSlots(data.filter((s) => s.status === 'Occupied'));
        setActiveBookings([]);
      }
      setFetchError(false);
    } catch (error) {
      console.error('Error fetching occupancy data:', error);
      if (activeBookings.length === 0 && occupiedSlots.length === 0) {
        setFetchError(true);
      }
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  };

  const filteredBookings = activeBookings.filter((b) => {
    const matchesSearch = 
      b.vehicleNumber?.toLowerCase().includes(search.toLowerCase()) ||
      b.ownerName?.toLowerCase().includes(search.toLowerCase()) ||
      b.slot?.slotNumber?.toLowerCase().includes(search.toLowerCase());
    
    const matchesType = filterType === 'All' || b.vehicleType === filterType;
    return matchesSearch && matchesType;
  });

  const filteredSlots = occupiedSlots.filter((s) => {
    const matchesSearch =
      s.slotNumber?.toLowerCase().includes(search.toLowerCase()) ||
      s.zone?.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'All' || s.type === filterType;
    return matchesSearch && matchesType;
  });

  const activeItems = isAdmin ? activeBookings : occupiedSlots;
  const carCount = activeItems.filter((item) => (isAdmin ? item.vehicleType : item.type) === 'Car').length;
  const bikeCount = activeItems.filter((item) => (isAdmin ? item.vehicleType : item.type) === 'Bike').length;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8" aria-label="Loading occupancy">
        <div className="max-w-xl mx-auto space-y-3 flex flex-col items-center">
          <Skeleton className="h-6 w-48 rounded-full" />
          <Skeleton className="h-10 w-72 rounded-xl" />
          <Skeleton className="h-4 w-80 rounded-md" />
        </div>
        <StatCardsSkeleton count={3} />
        <Skeleton className="h-16 w-full rounded-2xl" />
        <SlotGridSkeleton count={8} />
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ErrorState
          title="Unable to load occupancy telemetry"
          message="Could not retrieve live parking bay occupancy right now. Please try again."
          onRetry={() => fetchOccupancyData(true)}
          retrying={retrying}
          showHomeLink
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800/70">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Real-Time Facility Telemetry</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
          Currently Parked Vehicles
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Monitor active parking bay occupancy across all levels in real time.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto tabular-nums">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Active Occupancy</div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-50 mt-1">{activeItems.length}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Total Vehicles in Complex</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Parked Cars</div>
          <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">{carCount}</div>
          <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">Four-Wheelers</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Parked Bikes</div>
          <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">{bikeCount}</div>
          <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">Two-Wheelers</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            aria-label="Search occupied bays"
            placeholder={isAdmin ? 'Search vehicle number, owner, or slot ID...' : 'Search slot ID or zone...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-xs font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
          />
        </div>

        {/* Vehicle filter pills */}
        <div className="flex items-center gap-2">
          {['All', 'Car', 'Bike'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                filterType === type
                  ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {type === 'Car' && <Car size={14} />}
              {type === 'Bike' && <Bike size={14} />}
              <span>{type === 'All' ? 'All Vehicles' : `${type}s`}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Vehicles Grid */}
      {(isAdmin ? filteredBookings.length === 0 : filteredSlots.length === 0) ? (
        <EmptyState
          icon={Car}
          title="No vehicles found"
          description={
            activeItems.length === 0
              ? 'There are currently no vehicles parked in the parking bays.'
              : 'No occupied bays match your search criteria.'
          }
        />
      ) : isAdmin ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBookings.map((booking) => (
            <LiveParkingPass
              key={booking._id}
              booking={booking}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredSlots.map((slot) => (
            <div key={slot._id} className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-rose-200/80 dark:border-rose-900/70 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                    {slot.type === 'Car' ? <Car size={18} /> : <Bike size={18} />}
                  </div>
                  <div>
                    <div className="font-mono font-extrabold text-slate-900 dark:text-slate-50 text-base">Slot {slot.slotNumber}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Floor {slot.floor} · Zone {slot.zone}</div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                  Occupied
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span>{slot.type} Bay</span>
                <span className="font-semibold text-slate-600 dark:text-slate-300">In Use</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ParkedSlots;
