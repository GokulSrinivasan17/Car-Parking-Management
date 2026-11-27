const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z
    .string({ required_error: 'ID is required', invalid_type_error: 'ID must be a string' })
    .regex(objectIdRegex, 'Invalid ID format');

const objectIdParamSchema = z.object({
    id: objectIdSchema,
});

const paginationQuerySchema = z.object({
    page: z.coerce
        .number({ invalid_type_error: 'page must be a valid number' })
        .int('page must be an integer')
        .min(1, 'page must be at least 1')
        .optional(),
    limit: z.coerce
        .number({ invalid_type_error: 'limit must be a valid number' })
        .int('limit must be an integer')
        .min(1, 'limit must be at least 1')
        .max(100, 'limit cannot exceed 100')
        .optional(),
});

module.exports = {
    objectIdSchema,
    objectIdParamSchema,
    paginationQuerySchema,
};
