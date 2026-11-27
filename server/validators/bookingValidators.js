const { z } = require('zod');
const { objectIdSchema } = require('./commonValidators');

const createBookingSchema = z.object({
    slotId: objectIdSchema,
    vehicleNumber: z
        .string({ required_error: 'vehicleNumber is required' })
        .trim()
        .transform((val) => val.toUpperCase())
        .refine((val) => /^[A-Z0-9-]{2,15}$/.test(val), 'Invalid vehicle number format'),
    vehicleType: z.enum(['Car', 'Bike'], {
        errorMap: () => ({ message: 'vehicleType must be "Car" or "Bike"' }),
    }),
    vehicleModel: z
        .string()
        .trim()
        .max(60, 'vehicleModel cannot exceed 60 characters')
        .optional()
        .default(''),
    ownerName: z
        .string({ required_error: 'ownerName is required' })
        .trim()
        .min(1, 'ownerName is required')
        .max(100, 'ownerName cannot exceed 100 characters'),
    phoneNumber: z
        .string({ required_error: 'phoneNumber is required' })
        .trim()
        .min(6, 'phoneNumber is invalid')
        .max(20, 'phoneNumber cannot exceed 20 characters'),
    requestedDuration: z.coerce
        .number({ invalid_type_error: 'requestedDuration must be a whole number between 1 and 30' })
        .int('requestedDuration must be a whole number between 1 and 30')
        .min(1, 'requestedDuration must be a whole number between 1 and 30')
        .max(30, 'requestedDuration must be a whole number between 1 and 30'),
}).strict();

const rejectBookingSchema = z.object({
    reason: z
        .string()
        .trim()
        .max(300, 'Rejection reason cannot exceed 300 characters')
        .optional(),
}).strict();

module.exports = {
    createBookingSchema,
    rejectBookingSchema,
};
