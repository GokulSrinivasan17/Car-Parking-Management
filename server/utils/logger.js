const SENSITIVE_KEY_PATTERN =
    /^(password|pass|token|accesstoken|refreshtoken|authorization|auth|apikey|api_key|secret|jwt|jwt_secret|mongo_uri|gemini_api_key|cookie|set-cookie|credential|credentials|phone|phonenumber)$/i;

/**
 * Recursively redacts sensitive keys, nested objects, arrays, and Bearer tokens.
 */
const redactSensitive = (value, seen = new WeakSet()) => {
    if (value === null || value === undefined) return value;

    if (typeof value === 'string') {
        return value.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]');
    }

    if (typeof value !== 'object') return value;

    if (value instanceof Date) return value.toISOString();

    if (value instanceof Error) {
        return {
            name: value.name,
            message: redactSensitive(value.message, seen),
        };
    }

    if (seen.has(value)) return '[Circular]';
    seen.add(value);

    if (Array.isArray(value)) {
        return value.map((item) => redactSensitive(item, seen));
    }

    const redacted = {};
    for (const [key, val] of Object.entries(value)) {
        if (SENSITIVE_KEY_PATTERN.test(key)) {
            redacted[key] = '[REDACTED]';
        } else {
            redacted[key] = redactSensitive(val, seen);
        }
    }
    return redacted;
};

const shouldLog = (level) => {
    if (process.env.NODE_ENV === 'test' && process.env.ENABLE_TEST_LOGS !== 'true') {
        return level === 'error';
    }
    return true;
};

const emit = (level, message, meta = {}) => {
    if (!shouldLog(level)) return null;

    const entry = {
        timestamp: new Date().toISOString(),
        level,
        message: redactSensitive(message),
        ...(Object.keys(meta).length > 0 ? { meta: redactSensitive(meta) } : {}),
    };

    const output =
        process.env.NODE_ENV === 'production'
            ? JSON.stringify(entry)
            : `[${entry.timestamp}] ${level.toUpperCase()}: ${entry.message}${
                  entry.meta ? ` ${JSON.stringify(entry.meta)}` : ''
              }`;

    if (level === 'error') {
        console.error(output);
    } else if (level === 'warn') {
        console.warn(output);
    } else {
        console.log(output);
    }

    return entry;
};

const logger = {
    info: (message, meta) => emit('info', message, meta),
    warn: (message, meta) => emit('warn', message, meta),
    error: (message, meta) => emit('error', message, meta),
    redactSensitive,
};

module.exports = logger;
