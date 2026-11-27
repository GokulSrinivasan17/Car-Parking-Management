const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// Set test environment variables before importing server/index.js
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/carparking_test_unused';
process.env.JWT_SECRET = 'test_jwt_secret_for_automated_security_suite';

const User = require('../models/User');
const Booking = require('../models/Booking');
const ParkingSlot = require('../models/ParkingSlot');
const app = require('../index');

// Synthetic test identities (no real PII or production DB records)
const DRIVER_A_ID = new mongoose.Types.ObjectId();
const DRIVER_B_ID = new mongoose.Types.ObjectId();
const ADMIN_ID = new mongoose.Types.ObjectId();
const SLOT_ID = new mongoose.Types.ObjectId();
const BOOKING_B_ID = new mongoose.Types.ObjectId();

const DRIVER_A = { _id: DRIVER_A_ID, name: 'Driver Alpha', email: 'driver.a@example.test', isAdmin: false, phone: '9000000001' };
const DRIVER_B = { _id: DRIVER_B_ID, name: 'Driver Beta', email: 'driver.b@example.test', isAdmin: false, phone: '9000000002' };
const ADMIN_USER = { _id: ADMIN_ID, name: 'Admin Test', email: 'admin@example.test', isAdmin: true, phone: '9000000099' };

const signToken = (id) => jwt.sign({ id: id.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });

// Helper to make HTTP requests against the local test server
const request = (baseUrl, method, path, { headers = {}, body = null } = {}) => {
    return new Promise((resolve, reject) => {
        const url = new URL(path, baseUrl);
        const options = {
            method,
            hostname: url.hostname,
            port: url.port,
            path: url.pathname + url.search,
            headers: {
                'Content-Type': 'application/json',
                ...headers,
            },
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                let parsed = null;
                try {
                    parsed = data ? JSON.parse(data) : null;
                } catch {
                    parsed = data;
                }
                resolve({ status: res.statusCode, headers: res.headers, body: parsed });
            });
        });

        req.on('error', reject);
        if (body !== null) {
            req.write(JSON.stringify(body));
        }
        req.end();
    });
};

// Chainable Mongoose query mock helper
const mockQuery = (result) => {
    const q = {
        select: () => q,
        populate: () => q,
        sort: () => q,
        skip: () => q,
        limit: () => q,
        lean: () => Promise.resolve(result),
        then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
    };
    return q;
};

describe('Phase 2 Security & Functional Verification Suite', () => {
    let server;
    let baseUrl;
    const originals = {};

    before(async () => {
        // Save original Mongoose methods
        originals.userFindById = User.findById;
        originals.userFindOne = User.findOne;
        originals.bookingFind = Booking.find;
        originals.bookingFindById = Booking.findById;
        originals.bookingCountDocuments = Booking.countDocuments;
        originals.bookingAggregate = Booking.aggregate;
        originals.slotFind = ParkingSlot.find;

        // Stub User.findById for authMiddleware.protect
        User.findById = (id) => {
            const idStr = id.toString();
            let found = null;
            if (idStr === DRIVER_A_ID.toString()) found = DRIVER_A;
            else if (idStr === DRIVER_B_ID.toString()) found = DRIVER_B;
            else if (idStr === ADMIN_ID.toString()) found = ADMIN_USER;
            return mockQuery(found);
        };

        await new Promise((resolve) => {
            server = app.listen(0, '127.0.0.1', () => {
                const addr = server.address();
                baseUrl = `http://127.0.0.1:${addr.port}`;
                resolve();
            });
        });
    });

    after(async () => {
        // Restore original Mongoose methods
        User.findById = originals.userFindById;
        User.findOne = originals.userFindOne;
        Booking.find = originals.bookingFind;
        Booking.findById = originals.bookingFindById;
        Booking.countDocuments = originals.bookingCountDocuments;
        Booking.aggregate = originals.bookingAggregate;
        ParkingSlot.find = originals.slotFind;

        await new Promise((resolve) => server.close(resolve));
    });

    beforeEach(() => {
        Booking.find = () => mockQuery([]);
        Booking.countDocuments = () => Promise.resolve(0);
        Booking.aggregate = () => Promise.resolve([{ total: 0 }]);
        ParkingSlot.find = () => mockQuery([]);
    });

    describe('1. Active Bookings Data Leak & RBAC', () => {
        it('rejects unauthenticated GET /api/bookings/active with 401', async () => {
            const res = await request(baseUrl, 'GET', '/api/bookings/active');
            assert.equal(res.status, 401);
        });

        it('rejects non-admin driver GET /api/bookings/active with 403', async () => {
            const token = signToken(DRIVER_A_ID);
            const res = await request(baseUrl, 'GET', '/api/bookings/active', {
                headers: { Authorization: `Bearer ${token}` },
            });
            assert.equal(res.status, 403);
            assert.match(res.body.message, /Admin privileges required/i);
        });

        it('allows admin GET /api/bookings/active with 200', async () => {
            const token = signToken(ADMIN_ID);
            const res = await request(baseUrl, 'GET', '/api/bookings/active', {
                headers: { Authorization: `Bearer ${token}` },
            });
            assert.equal(res.status, 200);
            assert.ok(Array.isArray(res.body));
        });
    });

    describe('2. Protected Routes & Role-Based Authorization', () => {
        it('blocks driver from admin-only booking and slot endpoints (403)', async () => {
            const driverToken = signToken(DRIVER_A_ID);
            const headers = { Authorization: `Bearer ${driverToken}` };
            const fakeId = new mongoose.Types.ObjectId().toString();

            const adminRoutes = [
                ['GET', '/api/bookings'],
                ['GET', '/api/bookings/pending'],
                ['GET', '/api/bookings/stats'],
                ['PUT', `/api/bookings/${fakeId}/approve`],
                ['PUT', `/api/bookings/${fakeId}/reject`],
                ['POST', '/api/slots'],
                ['PUT', `/api/slots/${fakeId}`],
                ['DELETE', `/api/slots/${fakeId}`],
            ];

            for (const [method, path] of adminRoutes) {
                const res = await request(baseUrl, method, path, {
                    headers,
                    body: method === 'POST' || method === 'PUT' ? {} : null,
                });
                assert.equal(res.status, 403, `Expected 403 for ${method} ${path}, got ${res.status}`);
            }
        });

        it('allows driver to access own bookings and admin to access admin stats', async () => {
            const driverRes = await request(baseUrl, 'GET', '/api/bookings/mybookings', {
                headers: { Authorization: `Bearer ${signToken(DRIVER_A_ID)}` },
            });
            assert.equal(driverRes.status, 200);

            const adminRes = await request(baseUrl, 'GET', '/api/bookings/stats', {
                headers: { Authorization: `Bearer ${signToken(ADMIN_ID)}` },
            });
            assert.equal(adminRes.status, 200);
            assert.ok('totalBookings' in adminRes.body);
        });

        it('prevents Driver A from cancelling or ending Driver B booking (403)', async () => {
            Booking.findById = () => mockQuery({
                _id: BOOKING_B_ID,
                user: DRIVER_B_ID,
                slot: SLOT_ID,
                status: 'Pending',
            });

            const driverAToken = signToken(DRIVER_A_ID);
            const cancelRes = await request(baseUrl, 'PUT', `/api/bookings/${BOOKING_B_ID}/cancel`, {
                headers: { Authorization: `Bearer ${driverAToken}` },
            });
            assert.equal(cancelRes.status, 403);

            Booking.findById = () => mockQuery({
                _id: BOOKING_B_ID,
                user: DRIVER_B_ID,
                slot: { _id: SLOT_ID },
                status: 'Active',
            });

            const endRes = await request(baseUrl, 'PUT', `/api/bookings/${BOOKING_B_ID}/end`, {
                headers: { Authorization: `Bearer ${driverAToken}` },
            });
            assert.equal(endRes.status, 403);
        });
    });

    describe('3. Helmet Security Headers & CORS', () => {
        it('sets Helmet security headers and removes X-Powered-By', async () => {
            const res = await request(baseUrl, 'GET', '/api/health');
            assert.equal(res.status, 200);
            assert.equal(res.headers['x-content-type-options'], 'nosniff');
            assert.equal(res.headers['x-frame-options'], 'DENY');
            assert.equal(res.headers['referrer-policy'], 'strict-origin-when-cross-origin');
            assert.equal(res.headers['cross-origin-resource-policy'], 'cross-origin');
            assert.equal(res.headers['x-powered-by'], undefined);
        });

        it('allows configured Vercel frontend origin and blocks unknown origins', async () => {
            const allowedRes = await request(baseUrl, 'GET', '/api/health', {
                headers: { Origin: 'https://parksmart-parking.vercel.app' },
            });
            assert.equal(allowedRes.status, 200);
            assert.equal(allowedRes.headers['access-control-allow-origin'], 'https://parksmart-parking.vercel.app');

            const blockedRes = await request(baseUrl, 'GET', '/api/health', {
                headers: { Origin: 'https://evil-attacker.example' },
            });
            assert.equal(blockedRes.status, 403);
        });
    });

    describe('4. Auth Endpoint Rate Limiting', () => {
        it('enforces rate limit on /api/auth/login after 20 requests and returns RateLimit headers', async () => {
            User.findOne = () => Promise.resolve(null);

            let lastRes;
            for (let i = 0; i < 20; i++) {
                lastRes = await request(baseUrl, 'POST', '/api/auth/login', {
                    body: { email: 'nonexistent@example.test', password: 'wrongpassword' },
                });
                assert.equal(lastRes.status, 401);
            }

            assert.ok(lastRes.headers['ratelimit-limit'], 'Expected RateLimit-Limit header');

            const blockedRes = await request(baseUrl, 'POST', '/api/auth/login', {
                body: { email: 'nonexistent@example.test', password: 'wrongpassword' },
            });
            assert.equal(blockedRes.status, 429);
            assert.match(blockedRes.body.message, /Too many authentication attempts/i);
        });
    });

    describe('5. MongoDB Schema Indexes', () => {
        it('defines expected compound and status indexes on Booking and ParkingSlot', () => {
            const bookingIndexes = Booking.schema.indexes().map(([fields]) => JSON.stringify(fields));
            assert.ok(bookingIndexes.includes(JSON.stringify({ user: 1, status: 1 })));
            assert.ok(bookingIndexes.includes(JSON.stringify({ slot: 1, status: 1 })));
            assert.ok(bookingIndexes.includes(JSON.stringify({ status: 1 })));
            assert.ok(bookingIndexes.includes(JSON.stringify({ status: 1, createdAt: -1 })));

            const slotIndexes = ParkingSlot.schema.indexes().map(([fields]) => JSON.stringify(fields));
            assert.ok(slotIndexes.includes(JSON.stringify({ status: 1, type: 1 })));
        });
    });
});
