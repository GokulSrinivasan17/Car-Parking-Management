import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { 
  Car, 
  Bike, 
  Layers, 
  Search, 
  Sparkles,
  Filter
} from 'lucide-react';
import SlotCard from '../components/parking/SlotCard';
import BookingModal from '../components/parking/BookingModal';
import { SlotGridSkeleton, StatCardsSkeleton, Skeleton } from '../components/feedback/Skeleton';
import ErrorState from '../components/feedback/ErrorState';
import EmptyState from '../components/feedback/EmptyState';
import useVisibilityPolling from '../hooks/useVisibilityPolling';

const BookingPage = () => {
  const { user } = useContext(AuthContext);
  const { showError } = useToast();
  const navigate = useNavigate();

  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [selectedSlotForBooking, setSelectedSlotForBooking] = useState(null);

  // Filters
  const [selectedFloor, setSelectedFloor] = useState(1);
  const [selectedZone, setSelectedZone] = useState('All');
  const [selectedType, setSelectedType] = useState('All'); // 'All', 'Car', 'Bike'
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useVisibilityPolling(() => fetchSlots(false), 20000);

  const fetchSlots = async (isManualRetry = false) => {
    if (isManualRetry) setRetrying(true);
    try {
      const { data } = await api.get('/slots');
      setSlots(data);
      setFetchError(false);
    } catch (error) {
      console.error('Error fetching slots:', error);
      if (slots.length === 0) {
        setFetchError(true);
      } else {
        showError('Failed to refresh slot availability');
      }
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  };

  const handleSlotSelect = (slot) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (slot.status !== 'Available') {
      showError(`Slot ${slot.slotNumber} is currently ${slot.status.toLowerCase()}.`);
      return;
    }
    setSelectedSlotForBooking(slot);
  };

  const handleBookingSuccess = () => {
    fetchSlots();
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8" aria-label="Loading parking bays">
        <div className="max-w-xl mx-auto space-y-3 flex flex-col items-center">
          <Skeleton className="h-6 w-44 rounded-full" />
          <Skeleton className="h-10 w-72 rounded-xl" />
          <Skeleton className="h-4 w-80 rounded-md" />
        </div>
        <StatCardsSkeleton count={4} />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <SlotGridSkeleton count={12} />
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ErrorState
          title="Unable to load parking bays"
          message="We could not retrieve real-time bay availability. Please check your connection and try again."
          onRetry={() => fetchSlots(true)}
          retrying={retrying}
          showHomeLink
        />
      </div>
    );
  }

  // Summary counts
  const availableFloors = Array.from(
    new Set([1, 2, ...slots.map((s) => Number(s.floor)).filter((f) => Number.isFinite(f) && f > 0)])
  ).sort((a, b) => a - b);
  const availableSlots = slots.filter((s) => s.status === 'Available');
  const carSlots = slots.filter((s) => s.type === 'Car');
  const bikeSlots = slots.filter((s) => s.type === 'Bike');
  const availableCarSlots = carSlots.filter((s) => s.status === 'Available');
  const availableBikeSlots = bikeSlots.filter((s) => s.status === 'Available');

  // Filter slots
  const filteredSlots = slots.filter((slot) => {
    const matchesFloor = slot.floor === selectedFloor;
    const matchesZone = selectedZone === 'All' || slot.zone === selectedZone;
    const matchesType = selectedType === 'All' || slot.type === selectedType;
    const matchesSearch = slot.slotNumber?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFloor && matchesZone && matchesType && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-100 dark:border-indigo-800/70">
          <Sparkles size={14} />
          <span>Interactive Bay Dispatcher</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
          Reserve Your Parking Slot
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Select your floor level, filter by vehicle type, and choose an open bay for instant check-in.
        </p>
      </div>

      {/* Real-Time Availability Deck */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-5xl mx-auto tabular-nums">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Total Capacity</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 mt-0.5">
            {availableSlots.length} / {slots.length}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">Bays Available Now</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Car Bays</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
            {availableCarSlots.length} / {carSlots.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">₹50 base · +₹10/day</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Bike Bays</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
            {availableBikeSlots.length} / {bikeSlots.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">₹20 base · +₹5/day</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Occupied</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-500 dark:text-rose-400 mt-0.5">
            {slots.length - availableSlots.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">Active In Use</div>
        </div>
      </div>

      {/* Control & Filter Center */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Top Control Line: Floor Tabs & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Multi-Level Floor Switcher */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
              <Layers size={14} className="text-indigo-600 dark:text-indigo-400" /> Floor Level:
            </span>
            <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-slate-200/80 dark:border-slate-700">
              {availableFloors.map((floor) => (
                <button
                  key={floor}
                  type="button"
                  onClick={() => setSelectedFloor(floor)}
                  className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                    selectedFloor === floor
                      ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700/60'
                  }`}
                >
                  Floor {floor}
                </button>
              ))}
            </div>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Search parking bay ID"
              placeholder="Search bay ID (e.g. A1-01)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-64 pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-xs font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
            />
          </div>
        </div>

        {/* Secondary Filter Line: Zones & Vehicle Types */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Zone Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-500 dark:text-slate-400">Zone:</span>
            <div className="flex items-center gap-1 flex-wrap">
              {['All', 'A', 'B', 'C'].map((zone) => (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setSelectedZone(zone)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                    selectedZone === zone
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {zone === 'All' ? 'All Zones' : `Zone ${zone}`}
                </button>
              ))}
            </div>
          </div>

          {/* Vehicle Type Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-500 dark:text-slate-400">Vehicle:</span>
            <div className="flex items-center gap-1 flex-wrap">
              {[
                { id: 'All', label: 'All Bays' },
                { id: 'Car', label: 'Cars Only', icon: Car },
                { id: 'Bike', label: 'Bikes Only', icon: Bike }
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedType(item.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors ${
                    selectedType === item.id
                      ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {item.icon && <item.icon size={13} />}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Occupied
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Maintenance
            </span>
          </div>
        </div>
      </div>

      {/* Slots Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-700 dark:text-slate-200">{filteredSlots.length}</strong> bays on <strong className="text-slate-700 dark:text-slate-200">Floor {selectedFloor}</strong>
          </span>
          <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Click any open bay to reserve</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filteredSlots.map((slot) => (
            <SlotCard
              key={slot._id}
              slot={slot}
              onSelect={handleSlotSelect}
            />
          ))}
        </div>

        {filteredSlots.length === 0 && (
          <EmptyState
            icon={Filter}
            title="No slots match your filters"
            description="Try changing your zone, floor, or vehicle type filters."
          />
        )}
      </div>

      {/* Booking Modal */}
      <BookingModal
        isOpen={Boolean(selectedSlotForBooking)}
        onClose={() => setSelectedSlotForBooking(null)}
        slot={selectedSlotForBooking}
        onBookingSuccess={handleBookingSuccess}
      />
    </div>
  );
};

export default BookingPage;
