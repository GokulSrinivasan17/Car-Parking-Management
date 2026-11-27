const express = require('express');
const router = express.Router();
const { 
    createBooking, 
    getMyBookings, 
    endBooking, 
    approveBooking, 
    rejectBooking, 
    getAllBookings,
    getPendingBookings,
    getActiveBookings,
    getBookingStats,
    cancelBooking
} = require('../controllers/bookingController');
const { protect, admin } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');
const { objectIdParamSchema, paginationQuerySchema } = require('../validators/commonValidators');
const { createBookingSchema, rejectBookingSchema } = require('../validators/bookingValidators');

router
    .route('/')
    .post(protect, validateRequest({ body: createBookingSchema }), createBooking)
    .get(protect, admin, validateRequest({ query: paginationQuerySchema }), getAllBookings);

router.route('/mybookings').get(protect, validateRequest({ query: paginationQuerySchema }), getMyBookings);
router.route('/pending').get(protect, admin, validateRequest({ query: paginationQuerySchema }), getPendingBookings);
router.route('/active').get(protect, admin, validateRequest({ query: paginationQuerySchema }), getActiveBookings);
router.route('/stats').get(protect, admin, getBookingStats);
router.route('/:id/end').put(protect, validateRequest({ params: objectIdParamSchema }), endBooking);
router.route('/:id/cancel').put(protect, validateRequest({ params: objectIdParamSchema }), cancelBooking);
router.route('/:id/approve').put(protect, admin, validateRequest({ params: objectIdParamSchema }), approveBooking);
router
    .route('/:id/reject')
    .put(protect, admin, validateRequest({ params: objectIdParamSchema, body: rejectBookingSchema }), rejectBooking);

module.exports = router;

