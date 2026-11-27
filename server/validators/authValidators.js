const { z } = require('zod');

const registerSchema = z.object({
    name: z
        .string({ required_error: 'Name is required' })
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(100, 'Name cannot exceed 100 characters'),
    email: z
        .string({ required_error: 'Email is required' })
        .trim()
        .toLowerCase()
        .email('Invalid email format'),
    password: z
        .string({ required_error: 'Password is required' })
        .min(6, 'Password must be at least 6 characters')
        .max(128, 'Password cannot exceed 128 characters'),
    phone: z
        .string({ required_error: 'Phone number is required' })
        .trim()
        .regex(/^\d{10}$/, 'Phone number must be exactly 10 digits'),
}).strict();

const loginSchema = z.object({
    email: z
        .string({ required_error: 'Email and password are required' })
        .trim()
        .toLowerCase()
        .email('Invalid email format'),
    password: z
        .string({ required_error: 'Email and password are required' })
        .min(1, 'Email and password are required')
        .max(128, 'Password cannot exceed 128 characters'),
}).strict();

module.exports = {
    registerSchema,
    loginSchema,
};
