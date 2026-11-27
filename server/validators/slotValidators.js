const { z } = require('zod');

const createSlotSchema = z.object({
    slotNumber: z
        .string({ required_error: 'slotNumber is required' })
        .trim()
        .min(1, 'slotNumber is required')
        .max(20, 'slotNumber cannot exceed 20 characters'),
    floor: z.coerce
        .number({ invalid_type_error: 'floor must be a valid number' })
        .int('floor must be a whole number')
        .min(1, 'floor must be at least 1')
        .max(20, 'floor cannot exceed 20'),
    zone: z
        .string({ required_error: 'zone is required' })
        .trim()
        .min(1, 'zone is required')
        .max(10, 'zone cannot exceed 10 characters')
        .transform((val) => val.toUpperCase()),
    type: z.enum(['Car', 'Bike'], {
        errorMap: () => ({ message: 'type must be "Car" or "Bike"' }),
    }),
}).strict();

const updateSlotSchema = z.object({
    status: z
        .enum(['Available', 'Occupied', 'Maintenance'], {
            errorMap: () => ({ message: 'status must be "Available", "Occupied", or "Maintenance"' }),
        })
        .optional(),
    type: z
        .enum(['Car', 'Bike'], {
            errorMap: () => ({ message: 'type must be "Car" or "Bike"' }),
        })
        .optional(),
}).strict();

module.exports = {
    createSlotSchema,
    updateSlotSchema,
};
