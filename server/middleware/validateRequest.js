/**
 * Express middleware factory for Zod request validation.
 * Validates body, query, and/or params without leaking stack traces.
 */
const validateRequest = (schemas = {}) => (req, res, next) => {
    const details = [];

    const targets = [
        ['params', schemas.params],
        ['query', schemas.query],
        ['body', schemas.body],
    ];

    for (const [key, schema] of targets) {
        if (!schema) continue;
        const result = schema.safeParse(req[key]);
        if (!result.success) {
            for (const issue of result.error.issues) {
                details.push({
                    location: key,
                    field: issue.path.length > 0 ? issue.path.join('.') : key,
                    message: issue.message,
                });
            }
        } else {
            req[key] = result.data;
        }
    }

    if (details.length > 0) {
        return res.status(400).json({
            message: details[0].message,
            errors: details,
        });
    }

    return next();
};

module.exports = validateRequest;
