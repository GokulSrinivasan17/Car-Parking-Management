const mongoose = require('mongoose');

const bookingSchema = mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    slot: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'ParkingSlot'
    },
    vehicleNumber: {
        type: String,
        required: true,
        uppercase: true,
        trim: true
    },
    vehicleType: {
        type: String,
        enum: ['Car', 'Bike'],
        required: true
    },
    vehicleModel: {
        type: String,
        trim: true
    },
    ownerName: {
        type: String,
        required: true
    },
    phoneNumber: {
        type: String,
        required: true
    },
    requestTime: {
        type: Date,
        default: Date.now
    },
    requestedDuration: {
        type: Number, // in hours
        required: true,
        default: 1
    },
    startTime: {
        type: Date
    },
    endTime: {
        type: Date
    },
    actualDuration: {
        type: Number, // in hours (calculated)
        default: 0
    },
    baseAmount: {
        type: Number,
        default: 0
    },
    additionalAmount: {
        type: Number,
        default: 0
    },
    totalAmount: {
        type: Number,
        default: 0.0
    },
    status: {
        type: String,
        enum: ['Pending', 'Approved', 'Active', 'Completed', 'Cancelled', 'Rejected'],
        default: 'Pending'
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvalTime: {
        type: Date
    },
    rejectionReason: {
        type: String
    },
    ticketNumber: {
        type: String,
        unique: true,
        sparse: true
    }
}, {
    timestamps: true
});

// ─── Indexes for query performance ────────────────────────────────────────────
// Compound index: user's bookings by status (used by getMyBookings, duplicate check)
bookingSchema.index({ user: 1, status: 1 });

// Compound index: slot's bookings by status (used by concurrency/conflict checks)
bookingSchema.index({ slot: 1, status: 1 });

// Status-only index: used by getPendingBookings, getActiveBookings, getBookingStats
bookingSchema.index({ status: 1 });

// Status + createdAt: used by sorted listing queries
bookingSchema.index({ status: 1, createdAt: -1 });

// User + createdAt: used by getMyBookings sorted history
bookingSchema.index({ user: 1, createdAt: -1 });

// Status + endTime: used by getBookingStats todayRevenue aggregation
bookingSchema.index({ status: 1, endTime: 1 });

const Booking = mongoose.model('Booking', bookingSchema);
module.exports = Booking;
