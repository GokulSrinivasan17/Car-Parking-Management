const logger = require('../utils/logger');

/**
 * Structured HTTP request logger.
 * Logs method, path, statusCode, and durationMs.
 * Never logs request bodies or authorization headers.
 */
const requestLogger = (req, res, next) => {
    const startNs = process.hrtime.bigint();

    res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
        const meta = {
            method: req.method,
            path: req.originalUrl || req.url,
            statusCode: res.statusCode,
            durationMs: Number(durationMs.toFixed(2)),
        };

        if (req.user && req.user._id) {
            meta.userId = req.user._id.toString();
        }

        if (res.statusCode >= 500) {
            logger.error('HTTP request failed', meta);
        } else if (res.statusCode >= 400) {
            logger.warn('HTTP request client error', meta);
        } else {
            logger.info('HTTP request completed', meta);
        }
    });

    next();
};

module.exports = requestLogger;
