import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../utils/api';
import { 
  Car, 
  Bike, 
  MapPin, 
  CheckCircle2, 
  ArrowRight, 
  Layers, 
  CreditCard,
  Smartphone,
  ChevronDown,
  Zap,
  ShieldCheck
} from 'lucide-react';
import SlotCard from '../components/parking/SlotCard';
import { SlotGridSkeleton } from '../components/feedback/Skeleton';
import ErrorState from '../components/feedback/ErrorState';
import useVisibilityPolling from '../hooks/useVisibilityPolling';

const Home = () => {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [selectedFloor, setSelectedFloor] = useState(1);
  const [selectedType, setSelectedType] = useState('All');
  const [faqOpen, setFaqOpen] = useState(null);

  useEffect(() => {
    fetchSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useVisibilityPolling(() => fetchSlots(false), 30000);

  const fetchSlots = async (isManualRetry = false) => {
    if (isManualRetry) setRetrying(true);
    try {
      const { data } = await api.get('/slots');
      setSlots(data);
      setFetchError(false);
    } catch (error) {
      console.error('Error loading slots on home:', error);
      if (slots.length === 0) setFetchError(true);
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  };

  const totalSlots = slots.length;
  const availableSlots = slots.filter((s) => s.status === 'Available');
  const carSlots = slots.filter((s) => s.type === 'Car');
  const bikeSlots = slots.filter((s) => s.type === 'Bike');
  const availableCarSlots = carSlots.filter((s) => s.status === 'Available');
  const availableBikeSlots = bikeSlots.filter((s) => s.status === 'Available');
  const occupancyPercentage = totalSlots > 0 ? Math.round(((totalSlots - availableSlots.length) / totalSlots) * 100) : 0;

  // Filter preview slots
  const previewSlots = slots.filter((s) => {
    const matchesFloor = s.floor === selectedFloor;
    const matchesType = selectedType === 'All' || s.type === selectedType;
    return matchesFloor && matchesType;
  }).slice(0, 12);

  const faqs = [
    {
      q: 'How does the slot reservation and approval process work?',
      a: 'Browse available slots in real-time, select your preferred floor and bay, enter your vehicle details, and submit a request. The admin receives your request immediately for instant digital check-in confirmation.'
    },
    {
      q: 'What are the parking rates for Cars and Bikes?',
      a: 'Cars are billed at ₹50 base fare for the first day and ₹10/day thereafter. Two-wheelers/Bikes are ₹20 base fare for the first day and ₹5/day thereafter.'
    },
    {
      q: 'Can I monitor my parked vehicle and elapsed stay duration?',
      a: 'Yes! Your personal Driver Dashboard displays a live ticking pass with current elapsed duration, active slot location, and real-time accrued fare.'
    },
    {
      q: 'How do I checkout and receive my parking invoice?',
      a: 'Click "Exit Parking & Pay Bill" from your dashboard or present your ticket number to the parking manager. An itemized digital receipt with print support is automatically generated upon exit.'
    }
  ];

  return (
    <div className="space-y-16 lg:space-y-24 pb-16">
      {/* Hero Section */}
      <section className="relative pt-10 lg:pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 max-w-4xl mx-auto"
          >
            {/* Live Availability Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 shadow-sm tabular-nums">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Real-Time Sensor Sync: <strong className="text-emerald-600 dark:text-emerald-400">{availableSlots.length}</strong> of {totalSlots || 50} Bays Open</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-[1.1]">
              Smart, Seamless &amp; <br />
              <span className="text-indigo-600 dark:text-indigo-400">
                Real-Time Parking.
              </span>
            </h1>

            {/* Subheading */}
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Eliminate parking friction. Reserve bays across multi-level floors, track live vehicle stays with digital timers, and settle automated invoices effortlessly.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-3">
              <Link
                to="/booking"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm sm:text-base font-bold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                <span>Reserve a Slot Now</span>
                <ArrowRight size={18} />
              </Link>
              <Link
                to="/parked-slots"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm sm:text-base font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                <Car size={18} className="text-indigo-600 dark:text-indigo-400" />
                <span>View Live Occupancy</span>
              </Link>
            </div>
          </motion.div>

          {/* Quick Metrics Deck */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 lg:mt-16 max-w-5xl mx-auto">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mb-2 mx-auto">
                <Layers size={20} />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">{totalSlots || 50}</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">Total Bays</div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mb-2 mx-auto">
                <Car size={20} />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {availableCarSlots.length}/{carSlots.length || 25}
              </div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">Car Bays Open</div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mb-2 mx-auto">
                <Bike size={20} />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {availableBikeSlots.length}/{bikeSlots.length || 25}
              </div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">Bike Bays Open</div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 mb-2 mx-auto">
                <Zap size={20} />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">{occupancyPercentage}%</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">Occupancy Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Parking Bay Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 lg:p-10 border border-slate-200/90 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 block mb-1">
                Interactive Lot Map
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50">
                Live Parking Bay Availability
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Explore real-time slot occupancy across floors and zones. Click an available slot to book.
              </p>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Floor Selector */}
              <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSelectedFloor(1)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    selectedFloor === 1
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Floor 1
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedFloor(2)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    selectedFloor === 2
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Floor 2
                </button>
              </div>

              {/* Type Filter */}
              <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-slate-200 dark:border-slate-700">
                {['All', 'Car', 'Bike'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedType(type)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      selectedType === type
                        ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Slots Grid */}
          {loading ? (
            <SlotGridSkeleton count={12} />
          ) : fetchError ? (
            <ErrorState
              title="Unable to load live bays"
              message="Could not connect to the parking bay telemetry service."
              onRetry={() => fetchSlots(true)}
              retrying={retrying}
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {previewSlots.map((slot) => (
                <SlotCard key={slot._id} slot={slot} />
              ))}
            </div>
          )}

          <div className="mt-8 text-center">
            <Link
              to="/booking"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-950 border border-indigo-200/70 dark:border-indigo-800/70 transition-colors"
            >
              <span>View All Multi-Level Slots &amp; Reserve</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Transparent Tariff Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Fair &amp; Transparent
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-slate-50">Standard Parking Rates</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Simple daily pricing with automatic billing. No hidden convenience fees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Car Pricing Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-6 shadow-sm">
              <Car size={24} />
            </div>

            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">Four-Wheeler (Car)</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Sedans, SUVs, Hatchbacks &amp; Electric Cars</p>

            <div className="my-6 space-y-2 tabular-nums">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-50">₹50</span>
                <span className="text-slate-500 dark:text-slate-400 text-sm font-semibold">/ first day base</span>
              </div>
              <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400">+₹10 per additional day</div>
            </div>

            <ul className="space-y-3 text-xs text-slate-600 dark:text-slate-300 pt-4 border-t border-slate-100 dark:border-slate-800">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                <span>Dedicated wide bay parking with sensor guidance</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                <span>Automated digital ticket pass &amp; barrier check</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                <span>24/7 CCTV surveillance &amp; guard patrol</span>
              </li>
            </ul>

            <Link
              to="/booking"
              className="mt-8 w-full block text-center py-3 rounded-xl font-bold text-sm bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white shadow-sm transition-colors"
            >
              Book Car Spot
            </Link>
          </div>

          {/* Bike Pricing Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center mb-6 shadow-sm">
              <Bike size={24} />
            </div>

            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">Two-Wheeler (Bike)</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Motorcycles, Scooters &amp; Electric Bikes</p>

            <div className="my-6 space-y-2 tabular-nums">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-50">₹20</span>
                <span className="text-slate-500 dark:text-slate-400 text-sm font-semibold">/ first day base</span>
              </div>
              <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400">+₹5 per additional day</div>
            </div>

            <ul className="space-y-3 text-xs text-slate-600 dark:text-slate-300 pt-4 border-t border-slate-100 dark:border-slate-800">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                <span>Zone C multi-deck sheltered bike racks</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                <span>Fast scan &amp; park with instant mobile ticket</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                <span>Zero hassle digital check-out</span>
              </li>
            </ul>

            <Link
              to="/booking"
              className="mt-8 w-full block text-center py-3 rounded-xl font-bold text-sm bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white shadow-sm transition-colors"
            >
              Book Bike Spot
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works (4 Steps) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Frictionless Flow
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-slate-50">How ParkSmart Works</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">4 simple steps to effortless vehicle parking</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: '01',
              title: 'Find Available Bay',
              desc: 'Select floor and zone with live sensor indicators showing open spots in green.',
              icon: MapPin
            },
            {
              step: '02',
              title: 'Submit Reservation',
              desc: 'Provide vehicle registration and expected stay duration with instant rate estimation.',
              icon: Smartphone
            },
            {
              step: '03',
              title: 'Get Digital Pass',
              desc: 'Upon quick manager check-in, receive your active pass with ticking stay timer.',
              icon: ShieldCheck
            },
            {
              step: '04',
              title: 'Exit & Settle',
              desc: 'End your session, verify exact stay duration, and get an itemized printable receipt.',
              icon: CreditCard
            }
          ].map((item, idx) => (
            <div key={idx} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative group hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
              <span className="text-3xl font-black text-slate-200 dark:text-slate-800 group-hover:text-indigo-200 dark:group-hover:text-indigo-900 transition-colors">
                {item.step}
              </span>
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <item.icon size={20} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50">{item.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Got Questions?
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-slate-50">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors"
            >
              <button
                type="button"
                aria-expanded={faqOpen === idx}
                aria-controls={`faq-panel-${idx}`}
                onClick={() => setFaqOpen(faqOpen === idx ? null : idx)}
                className="w-full p-5 text-left font-bold text-slate-800 dark:text-slate-100 flex justify-between items-center gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  size={18}
                  className={`text-slate-400 shrink-0 transition-transform ${
                    faqOpen === idx ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
                  }`}
                />
              </button>
              {faqOpen === idx && (
                <div
                  id={`faq-panel-${idx}`}
                  className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3"
                >
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
