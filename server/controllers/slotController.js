const mongoose = require('mongoose');
const ParkingSlot = require('../models/ParkingSlot');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');
const logger = require('../utils/logger');

// ─── @desc  Get all parking slots (supports optional ?page=&limit=)
// ─── @route GET /api/slots
// ─── @access Public
const getSlots = async (req, res) => {
    try {
        const { isPaginated, page, limit, skip } = parsePagination(req.query);

        if (isPaginated) {
            const [slots, total] = await Promise.all([
                ParkingSlot.find({}).sort({ floor: 1, slotNumber: 1 }).skip(skip).limit(limit).lean(),
                ParkingSlot.countDocuments({}),
            ]);
            return res.json(formatPaginatedResponse({ data: slots, total, page, limit }));
        }

        const slots = await ParkingSlot.find({}).sort({ floor: 1, slotNumber: 1 }).lean();
        return res.json(slots);
    } catch (error) {
        logger.error('getSlots error', { error });
        return res.status(500).json({ message: 'Failed to retrieve parking slots' });
    }
};

// ─── @desc  Create a parking slot
// ─── @route POST /api/slots
// ─── @access Private/Admin
const createSlot = async (req, res) => {
    try {
        const { slotNumber, floor, zone, type } = req.body;

        // Validation
        if (!slotNumber || !floor || !zone || !type) {
            return res.status(400).json({ message: 'slotNumber, floor, zone, and type are all required' });
        }

        if (!['Car', 'Bike'].includes(type)) {
            return res.status(400).json({ message: 'type must be "Car" or "Bike"' });
        }

        if (typeof floor !== 'number' && isNaN(Number(floor))) {
            return res.status(400).json({ message: 'floor must be a valid number' });
        }

        const slotExists = await ParkingSlot.findOne({ slotNumber: slotNumber.trim() });
        if (slotExists) {
            return res.status(409).json({ message: `Slot "${slotNumber}" already exists` });
        }

        const slot = await ParkingSlot.create({
            slotNumber: slotNumber.trim(),
            floor: Number(floor),
            zone: zone.trim().toUpperCase(),
            type,
        });

        return res.status(201).json(slot);
    } catch (error) {
        console.error('createSlot error:', error.message);
        return res.status(500).json({ message: 'Failed to create parking slot' });
    }
};

// ─── @desc  Update a slot (e.g. status)
// ─── @route PUT /api/slots/:id
// ─── @access Private/Admin
const updateSlot = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid slot ID' });
        }

        const updates = {};
        if (req.body.status !== undefined) {
            if (!['Available', 'Occupied', 'Maintenance'].includes(req.body.status)) {
                return res.status(400).json({ message: 'status must be "Available", "Occupied", or "Maintenance"' });
            }
            updates.status = req.body.status;
        }

        if (req.body.type !== undefined) {
            if (!['Car', 'Bike'].includes(req.body.type)) {
                return res.status(400).json({ message: 'type must be "Car" or "Bike"' });
            }
            updates.type = req.body.type;
        }

        const updatedSlot = await ParkingSlot.findOneAndUpdate(
            { _id: req.params.id },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!updatedSlot) {
            return res.status(404).json({ message: 'Slot not found' });
        }

        return res.json(updatedSlot);
    } catch (error) {
        logger.error('updateSlot error', { error });
        return res.status(500).json({ message: 'Failed to update slot' });
    }
};

// ─── @desc  Delete a slot
// ─── @route DELETE /api/slots/:id
// ─── @access Private/Admin
const deleteSlot = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid slot ID' });
        }

        // Atomic conditional delete: only delete if not Occupied
        const deleted = await ParkingSlot.findOneAndDelete({
            _id: req.params.id,
            status: { $ne: 'Occupied' },
        });

        if (!deleted) {
            const existing = await ParkingSlot.findById(req.params.id).lean();
            if (!existing) {
                return res.status(404).json({ message: 'Slot not found' });
            }
            return res.status(409).json({ message: 'Cannot delete a slot that is currently occupied' });
        }

        return res.json({ message: 'Slot removed successfully' });
    } catch (error) {
        logger.error('deleteSlot error', { error });
        return res.status(500).json({ message: 'Failed to delete slot' });
    }
};

module.exports = { getSlots, createSlot, updateSlot, deleteSlot };
