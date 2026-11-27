const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const ParkingSlot = require('../models/ParkingSlot');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');
const logger = require('../utils/logger');

// Pricing Constants
const PRICING = {
    Car: {
        basePrice: 50,      // Base price for car (first day)
        pricePerDay: 10     // After first day
    },
    Bike: {
        basePrice: 20,      // Base price for bike (first day)
        pricePerDay: 5      // After first day
    }
};

// ─── Helper: Validate booking ObjectId param ─────────────────────────────────
const validateBookingId = (id, res) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid booking ID' });
        return false;
    }
    return true;
};

// ─── Concurrency Lock: Prevents double-booking race conditions on the same slot ─
const slotLockMap = new Map();

const acquireSlotLock = async (slotId) => {
    const key = slotId.toString();
    while (slotLockMap.has(key)) {
        await slotLockMap.get(key);
    }
    let release;
    const promise = new Promise((resolve) => {
        release = resolve;
    });
    slotLockMap.set(key, promise);
    return () => {
        slotLockMap.delete(key);
        release();
    };
};

/**
 * Core booking creation business logic.
 * Shared between REST API controller and ParkSmart AI createBooking tool.
 *
 * @param {Object} params
 * @returns {Promise<Object>} Populated booking document
 */
const createBookingRecord = async ({
    userId,
    slotId,
    vehicleNumber,
    vehicleType,
    vehicleModel = '',
    ownerName,
    phoneNumber,
    requestedDuration
}) => {
    // Validation
    if (!slotId || !vehicleNumber || !vehicleType || !ownerName || !phoneNumber) {
        const error = new Error('Please provide all required fields: slotId, vehicleNumber, vehicleType, ownerName, phoneNumber');
        error.statusCode = 400;
        throw error;
    }

    if (!mongoose.Types.ObjectId.isValid(slotId)) {
        const error = new Error('Invalid slot ID');
        error.statusCode = 400;
        throw error;
    }

    if (!['Car', 'Bike'].includes(vehicleType)) {
        const error = new Error('vehicleType must be "Car" or "Bike"');
        error.statusCode = 400;
        throw error;
    }

    const duration = Number(requestedDuration);
    if (!Number.isInteger(duration) || duration < 1 || duration > 30) {
        const error = new Error('requestedDuration must be a whole number between 1 and 30');
        error.statusCode = 400;
        throw error;
    }

    const vehicleNumberTrimmed = vehicleNumber.trim().toUpperCase();
    if (!/^[A-Z0-9-]{2,15}$/.test(vehicleNumberTrimmed)) {
        const error = new Error('Invalid vehicle number format');
        error.statusCode = 400;
        throw error;
    }

    const releaseLock = await acquireSlotLock(slotId);
    try {
        const slot = await ParkingSlot.findById(slotId);
        if (!slot) {
            const error = new Error('Slot not found');
            error.statusCode = 404;
            throw error;
        }

        if (slot.status !== 'Available') {
            const error = new Error('Slot is not available for booking');
            error.statusCode = 409;
            throw error;
        }

        // Check if slot type matches vehicle type
        if (slot.type !== vehicleType) {
            const error = new Error(`This slot is designated for ${slot.type} only`);
            error.statusCode = 400;
            throw error;
        }

        // Check if this user already has an active/pending booking for this slot
        const duplicateBooking = await Booking.findOne({
            user: userId,
            slot: slotId,
            status: { $in: ['Pending', 'Active'] }
        });
        if (duplicateBooking) {
            const error = new Error('You already have an active or pending booking for this slot');
            error.statusCode = 409;
            throw error;
        }

        // Check if any conflicting pending/active booking exists on this slot
        const conflictingBooking = await Booking.findOne({
            slot: slotId,
            status: { $in: ['Pending', 'Active'] }
        });
        if (conflictingBooking) {
            const error = new Error('Slot is no longer available; another reservation is currently in progress');
            error.statusCode = 409;
            throw error;
        }

        // Calculate estimated amount (per day billing)
        const pricing = PRICING[vehicleType];
        const baseAmount = pricing.basePrice;
        const additionalAmount = duration > 1 ? (duration - 1) * pricing.pricePerDay : 0;
        const estimatedTotal = baseAmount + additionalAmount;

        // Generate unique ticket number
        const ticketNumber = `TKT${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

        const booking = await Booking.create({
            user: userId,
            slot: slotId,
            vehicleNumber: vehicleNumberTrimmed,
            vehicleType,
            vehicleModel: vehicleModel ? vehicleModel.trim() : '',
            ownerName: ownerName.trim(),
            phoneNumber: phoneNumber.trim(),
            requestedDuration: duration,
            baseAmount,
            additionalAmount,
            totalAmount: estimatedTotal,
            status: 'Pending',
            requestTime: new Date(),
            ticketNumber
        });

        const populatedBooking = await Booking.findById(booking._id)
            .populate('slot')
            .populate('user', 'name email phone');

        return populatedBooking;
    } finally {
        releaseLock();
    }
};

// ─── @desc  Create a new booking request
// ─── @route POST /api/bookings
// ─── @access Private
const createBooking = async (req, res) => {
    try {
        const { slotId, vehicleNumber, vehicleType, vehicleModel, ownerName, phoneNumber, requestedDuration } = req.body;

        const populatedBooking = await createBookingRecord({
            userId: req.user._id,
            slotId,
            vehicleNumber,
            vehicleType,
            vehicleModel,
            ownerName,
            phoneNumber,
            requestedDuration
        });

        return res.status(201).json(populatedBooking);
    } catch (error) {
        console.error('createBooking error:', error.message);
        return res.status(error.statusCode || 500).json({ message: error.message || 'Failed to create booking' });
    }
};

// ─── @desc  Approve a booking request (atomic booking + slot claim with rollback recovery)
// ─── @route PUT /api/bookings/:id/approve
// ─── @access Private/Admin
const approveBooking = async (req, res) => {
    try {
        if (!validateBookingId(req.params.id, res)) return;

        const now = new Date();

        // 1. Atomically claim the Pending booking so concurrent approve/cancel cannot both succeed
        const claimedBooking = await Booking.findOneAndUpdate(
            { _id: req.params.id, status: 'Pending' },
            {
                $set: {
                    status: 'Active',
                    startTime: now,
                    approvedBy: req.user._id,
                    approvalTime: now
                }
            },
            { new: true }
        );

        if (!claimedBooking) {
            const existing = await Booking.findById(req.params.id).lean();
            if (!existing) {
                return res.status(404).json({ message: 'Booking not found' });
            }
            return res.status(400).json({ message: `Cannot approve a booking with status: ${existing.status}` });
        }

        // 2. Atomically claim the Available slot
        const slotId = claimedBooking.slot?._id || claimedBooking.slot;
        const claimedSlot = await ParkingSlot.findOneAndUpdate(
            { _id: slotId, status: 'Available' },
            {
                $set: {
                    status: 'Occupied',
                    reservedFor: claimedBooking._id,
                    currentVehicle: {
                        vehicleNumber: claimedBooking.vehicleNumber,
                        vehicleType: claimedBooking.vehicleType,
                        entryTime: now
                    }
                }
            },
            { new: true }
        );

        // 3. Recovery if slot could not be claimed (prevents inconsistent Active booking + Available/Occupied slot)
        if (!claimedSlot) {
            await Booking.findOneAndUpdate(
                { _id: claimedBooking._id, status: 'Active' },
                {
                    $set: {
                        status: 'Rejected',
                        rejectionReason: 'Slot is no longer available'
                    }
                }
            );
            const slotExists = await ParkingSlot.findById(slotId).lean();
            if (!slotExists) {
                return res.status(404).json({ message: 'Associated slot not found' });
            }
            return res.status(409).json({ message: 'Slot is no longer available; booking has been auto-rejected' });
        }

        const populatedBooking = await Booking.findById(claimedBooking._id)
            .populate('slot')
            .populate('user', 'name email phone')
            .populate('approvedBy', 'name email')
            .lean();

        return res.json(populatedBooking);
    } catch (error) {
        logger.error('approveBooking error', { error });
        return res.status(500).json({ message: 'Failed to approve booking' });
    }
};

// ─── @desc  Reject a booking request
// ─── @route PUT /api/bookings/:id/reject
// ─── @access Private/Admin
const rejectBooking = async (req, res) => {
    try {
        if (!validateBookingId(req.params.id, res)) return;

        const { reason } = req.body;
        const rejectedBooking = await Booking.findOneAndUpdate(
            { _id: req.params.id, status: 'Pending' },
            {
                $set: {
                    status: 'Rejected',
                    rejectionReason: reason ? reason.trim() : 'No reason provided',
                    approvedBy: req.user._id,
                    approvalTime: new Date()
                }
            },
            { new: true }
        );

        if (!rejectedBooking) {
            const existing = await Booking.findById(req.params.id).lean();
            if (!existing) {
                return res.status(404).json({ message: 'Booking not found' });
            }
            return res.status(400).json({ message: 'Can only reject pending bookings' });
        }

        const populatedBooking = await Booking.findById(rejectedBooking._id)
            .populate('slot')
            .populate('user', 'name email phone')
            .populate('approvedBy', 'name email')
            .lean();

        return res.json(populatedBooking);
    } catch (error) {
        logger.error('rejectBooking error', { error });
        return res.status(500).json({ message: 'Failed to reject booking' });
    }
};

// ─── @desc  Get logged in user bookings (supports optional ?page=&limit=)
// ─── @route GET /api/bookings/mybookings
// ─── @access Private
const getMyBookings = async (req, res) => {
    try {
        const filter = { user: req.user._id };
        const { isPaginated, page, limit, skip } = parsePagination(req.query);

        if (isPaginated) {
            const [bookings, total] = await Promise.all([
                Booking.find(filter).populate('slot').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
                Booking.countDocuments(filter),
            ]);
            return res.json(formatPaginatedResponse({ data: bookings, total, page, limit }));
        }

        const bookings = await Booking.find(filter)
            .populate('slot')
            .sort({ createdAt: -1 })
            .lean();
        return res.json(bookings);
    } catch (error) {
        logger.error('getMyBookings error', { error });
        return res.status(500).json({ message: 'Failed to retrieve bookings' });
    }
};

// ─── @desc  Get all bookings (Admin, supports optional ?page=&limit=)
// ─── @route GET /api/bookings
// ─── @access Private/Admin
const getAllBookings = async (req, res) => {
    try {
        const { isPaginated, page, limit, skip } = parsePagination(req.query);

        if (isPaginated) {
            const [bookings, total] = await Promise.all([
                Booking.find({})
                    .populate('slot')
                    .populate('user', 'name email phone')
                    .populate('approvedBy', 'name email')
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit)
                    .lean(),
                Booking.countDocuments({}),
            ]);
            return res.json(formatPaginatedResponse({ data: bookings, total, page, limit }));
        }

        const bookings = await Booking.find({})
            .populate('slot')
            .populate('user', 'name email phone')
            .populate('approvedBy', 'name email')
            .sort({ createdAt: -1 })
            .lean();
        return res.json(bookings);
    } catch (error) {
        logger.error('getAllBookings error', { error });
        return res.status(500).json({ message: 'Failed to retrieve all bookings' });
    }
};

// ─── @desc  End a booking (Exit) - Atomic transition & final fare calculation
// ─── @route PUT /api/bookings/:id/end
// ─── @access Private
const endBooking = async (req, res) => {
    try {
        if (!validateBookingId(req.params.id, res)) return;

        const booking = await Booking.findById(req.params.id).populate('slot').lean();
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Verify user owns booking or is admin
        const bookingUserId = booking.user?._id ? booking.user._id.toString() : booking.user.toString();
        if (bookingUserId !== req.user._id.toString() && !req.user.isAdmin) {
            return res.status(403).json({ message: 'Not authorized to end this booking' });
        }

        if (booking.status !== 'Active') {
            return res.status(400).json({ message: 'Only active bookings can be ended' });
        }

        const endTime = new Date();
        const startTime = new Date(booking.startTime);

        // Calculate actual duration in days (rounded up, minimum 1 day)
        const durationMs = endTime - startTime;
        const actualDurationDays = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60 * 24)));

        // Calculate final amount based on actual duration (per day billing)
        const pricing = PRICING[booking.vehicleType];
        const baseAmount = pricing.basePrice;
        const additionalDays = Math.max(0, actualDurationDays - 1);
        const additionalAmount = additionalDays * pricing.pricePerDay;
        const totalAmount = baseAmount + additionalAmount;

        // Check if exceeded requested duration
        const overtime = actualDurationDays > booking.requestedDuration;

        // Atomically transition Active -> Completed so concurrent endBooking requests cannot both succeed
        const completedBooking = await Booking.findOneAndUpdate(
            { _id: req.params.id, status: 'Active' },
            {
                $set: {
                    endTime,
                    actualDuration: actualDurationDays,
                    baseAmount,
                    additionalAmount,
                    totalAmount,
                    status: 'Completed'
                }
            },
            { new: true }
        );

        if (!completedBooking) {
            return res.status(409).json({ message: 'Booking session has already been ended' });
        }

        // Free up the slot atomically
        const slotId = booking.slot?._id || booking.slot;
        if (slotId) {
            await ParkingSlot.findOneAndUpdate(
                { _id: slotId, status: 'Occupied' },
                {
                    $set: {
                        status: 'Available',
                        reservedFor: null,
                        currentVehicle: {}
                    }
                }
            );
        }

        const populatedBooking = await Booking.findById(completedBooking._id)
            .populate('slot')
            .populate('user', 'name email phone')
            .lean();

        return res.json({
            ...populatedBooking,
            overtime,
            message: overtime
                ? `Overtime charges applied! You parked for ${actualDurationDays} day(s) (requested ${booking.requestedDuration} day(s))`
                : 'Thank you for using our parking service!'
        });
    } catch (error) {
        logger.error('endBooking error', { error });
        return res.status(500).json({ message: 'Failed to end booking session' });
    }
};

// ─── @desc  Get pending bookings (Admin, supports optional ?page=&limit=)
// ─── @route GET /api/bookings/pending
// ─── @access Private/Admin
const getPendingBookings = async (req, res) => {
    try {
        const filter = { status: 'Pending' };
        const { isPaginated, page, limit, skip } = parsePagination(req.query);

        if (isPaginated) {
            const [bookings, total] = await Promise.all([
                Booking.find(filter)
                    .populate('slot')
                    .populate('user', 'name email phone')
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit)
                    .lean(),
                Booking.countDocuments(filter),
            ]);
            return res.json(formatPaginatedResponse({ data: bookings, total, page, limit }));
        }

        const bookings = await Booking.find(filter)
            .populate('slot')
            .populate('user', 'name email phone')
            .sort({ createdAt: -1 })
            .lean();
        return res.json(bookings);
    } catch (error) {
        logger.error('getPendingBookings error', { error });
        return res.status(500).json({ message: 'Failed to retrieve pending bookings' });
    }
};

// ─── @desc  Get active bookings (Admin, supports optional ?page=&limit=)
// ─── @route GET /api/bookings/active
// ─── @access Private/Admin
const getActiveBookings = async (req, res) => {
    try {
        const filter = { status: 'Active' };
        const { isPaginated, page, limit, skip } = parsePagination(req.query);

        if (isPaginated) {
            const [bookings, total] = await Promise.all([
                Booking.find(filter)
                    .populate('slot')
                    .populate('user', 'name email phone')
                    .sort({ startTime: -1 })
                    .skip(skip)
                    .limit(limit)
                    .lean(),
                Booking.countDocuments(filter),
            ]);
            return res.json(formatPaginatedResponse({ data: bookings, total, page, limit }));
        }

        const bookings = await Booking.find(filter)
            .populate('slot')
            .populate('user', 'name email phone')
            .sort({ startTime: -1 })
            .lean();
        return res.json(bookings);
    } catch (error) {
        logger.error('getActiveBookings error', { error });
        return res.status(500).json({ message: 'Failed to retrieve active bookings' });
    }
};

// ─── @desc  Get booking statistics (Admin) - Single $facet aggregation
// ─── @route GET /api/bookings/stats
// ─── @access Private/Admin
const getBookingStats = async (req, res) => {
    try {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const [facetResult] = await Booking.aggregate([
            {
                $facet: {
                    totalBookings: [{ $count: 'count' }],
                    pendingBookings: [{ $match: { status: 'Pending' } }, { $count: 'count' }],
                    activeBookings: [{ $match: { status: 'Active' } }, { $count: 'count' }],
                    completedBookings: [{ $match: { status: 'Completed' } }, { $count: 'count' }],
                    rejectedBookings: [{ $match: { status: 'Rejected' } }, { $count: 'count' }],
                    totalRevenue: [
                        { $match: { status: 'Completed' } },
                        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
                    ],
                    todayRevenue: [
                        { $match: { status: 'Completed', endTime: { $gte: startOfToday } } },
                        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
                    ],
                },
            },
        ]);

        const getCount = (arr) => arr?.[0]?.count || 0;
        const getTotal = (arr) => arr?.[0]?.total || 0;

        return res.json({
            totalBookings: getCount(facetResult?.totalBookings),
            pendingBookings: getCount(facetResult?.pendingBookings),
            activeBookings: getCount(facetResult?.activeBookings),
            completedBookings: getCount(facetResult?.completedBookings),
            rejectedBookings: getCount(facetResult?.rejectedBookings),
            totalRevenue: getTotal(facetResult?.totalRevenue),
            todayRevenue: getTotal(facetResult?.todayRevenue),
        });
    } catch (error) {
        logger.error('getBookingStats error', { error });
        return res.status(500).json({ message: 'Failed to retrieve booking statistics' });
    }
};

// ─── @desc  Cancel a pending booking request (User) - Atomic transition
// ─── @route PUT /api/bookings/:id/cancel
// ─── @access Private
const cancelBooking = async (req, res) => {
    try {
        if (!validateBookingId(req.params.id, res)) return;

        const booking = await Booking.findById(req.params.id).lean();
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Ensure the authenticated user owns the booking, or is an admin
        const bookingUserId = booking.user?._id ? booking.user._id.toString() : booking.user.toString();
        if (bookingUserId !== req.user._id.toString() && !req.user.isAdmin) {
            return res.status(403).json({ message: 'Not authorized to cancel this booking' });
        }

        if (booking.status !== 'Pending') {
            return res.status(400).json({ message: `Cannot cancel a booking with status: ${booking.status}` });
        }

        // Atomically transition Pending -> Cancelled
        const cancelledBooking = await Booking.findOneAndUpdate(
            { _id: req.params.id, status: 'Pending' },
            { $set: { status: 'Cancelled' } },
            { new: true }
        );

        if (!cancelledBooking) {
            return res.status(409).json({ message: 'Booking status changed concurrently and could not be cancelled' });
        }

        // Ensure associated slot is marked Available only if no other active/pending booking depends on it
        if (booking.slot) {
            const slotId = booking.slot._id || booking.slot;
            const otherConflict = await Booking.findOne({
                _id: { $ne: cancelledBooking._id },
                slot: slotId,
                status: { $in: ['Pending', 'Active'] }
            }).lean();
            if (!otherConflict) {
                await ParkingSlot.findOneAndUpdate(
                    { _id: slotId, status: { $ne: 'Available' } },
                    { $set: { status: 'Available', reservedFor: null, currentVehicle: {} } }
                );
            }
        }

        const populatedBooking = await Booking.findById(cancelledBooking._id)
            .populate('slot')
            .populate('user', 'name email phone')
            .lean();

        return res.json(populatedBooking);
    } catch (error) {
        logger.error('cancelBooking error', { error });
        return res.status(500).json({ message: 'Failed to cancel booking' });
    }
};

module.exports = {
    createBooking,
    createBookingRecord,
    PRICING,
    getMyBookings,
    endBooking,
    approveBooking,
    rejectBooking,
    getAllBookings,
    getPendingBookings,
    getActiveBookings,
    getBookingStats,
    cancelBooking
};
