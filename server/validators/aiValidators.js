const { z } = require('zod');

const hasUnsafeKeys = (obj) => {
    if (!obj || typeof obj !== 'object') return false;
    for (const key of Object.keys(obj)) {
        if (key.includes('__proto__') || key.includes('constructor') || key.includes('prototype') || key.startsWith('$')) {
            return true;
        }
        if (typeof obj[key] === 'object' && obj[key] !== null && hasUnsafeKeys(obj[key])) {
            return true;
        }
    }
    return false;
};

const historyItemSchema = z.object({
    role: z.enum(['user', 'assistant', 'model'], {
        errorMap: () => ({ message: "History item must have role 'user' or 'assistant'." }),
    }),
    content: z
        .string({ invalid_type_error: 'History item must have valid string content.' })
        .max(2000, 'History message exceeds maximum length of 2000 characters.'),
});

const aiChatSchema = z
    .object({
        message: z
            .string({ required_error: 'Message is required.', invalid_type_error: 'Message must be a text string.' })
            .transform((val) => val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim())
            .refine((val) => val.length > 0, 'Message cannot be empty.')
            .refine((val) => val.length <= 1000, 'Message exceeds maximum allowed length of 1000 characters.'),
        history: z
            .array(historyItemSchema)
            .max(20, 'History exceeds maximum limit of 20 messages.')
            .optional()
            .nullable(),
        bookingContext: z
            .record(z.any())
            .optional()
            .nullable(),
    })
    .strict()
    .refine((data) => !hasUnsafeKeys(data), {
        message: 'Invalid request parameter.',
    });

module.exports = {
    aiChatSchema,
};
