const express = require('express');
const router = express.Router();
const { getSlots, createSlot, updateSlot, deleteSlot } = require('../controllers/slotController');
const { protect, admin } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');
const { objectIdParamSchema, paginationQuerySchema } = require('../validators/commonValidators');
const { createSlotSchema, updateSlotSchema } = require('../validators/slotValidators');

router
    .route('/')
    .get(validateRequest({ query: paginationQuerySchema }), getSlots)
    .post(protect, admin, validateRequest({ body: createSlotSchema }), createSlot);

router
    .route('/:id')
    .put(protect, admin, validateRequest({ params: objectIdParamSchema, body: updateSlotSchema }), updateSlot)
    .delete(protect, admin, validateRequest({ params: objectIdParamSchema }), deleteSlot);

module.exports = router;
