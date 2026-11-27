const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/carparking_test_unused';
process.env.JWT_SECRET = 'test_jwt_secret_for_automated_security_suite';

const User = require('../models/User');
const Booking = require('../models/Booking');
const ParkingSlot = require('../models/ParkingSlot');
const logger = require('../utils/logger');
const app = require('../index');

const DRIVER_A_ID = new mongoose.Types.ObjectId();
const DRIVER_B_ID = new mongoose.Types.ObjectId();
const ADMIN_ID = new mongoose.Types.ObjectId();

const DRIVER_A = { _id: DRIVER_A_ID, name: 'Driver A', email: 'a@example.test', isAdmin: false, phone: '9000000001' };
const DRIVER_B = { _id: DRIVER_B_ID, name: 'Driver B', email: 'b@example.test', isAdmin: false, phone: '9000000002' };
const ADMIN_USER = { _id: ADMIN_ID, name: 'Admin', email: 'admin@example.test', isAdmin: true, phone: '9000000099' };

const signToken = (id) => jwt.sign({ id: id.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });

const request = (baseUrl, method, path, { headers = {}, body = null } = {}) => {
    return new Promise((resolve, reject) => {
        const url = new URL(path, baseUrl);
        const req = http.request(
            {
                method,
                hostname: url.hostname,
                port: url.port,
                path: url.pathname + url.search,
                headers: { 'Content-Type': 'application/json', ...headers },
            },
            (res) => {
                let data = '';
                res.on('data', (chunk) => { data += chunk; });
                res.on('end', () => {
                    try {
                        resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
                    } catch {
                        resolve({ status: res.statusCode, body: data });
                    }
                });
            }
        );
        req.on('error', reject);
        if (body !== null) req.write(JSON.stringify(body));
        req.end();
    });
};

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

describe('Phase 6 Backend, Database, Pagination, Logging & Concurrency Suite', () => {
    let server;
    let baseUrl;
    const originals = {};

    before(async () => {
        originals.userFindById = User.findById;
        originals.slotFind = ParkingSlot.find;
        originals.slotFindById = ParkingSlot.findById;
        originals.slotCountDocuments = ParkingSlot.countDocuments;
        originals.slotFindOneAndUpdate = ParkingSlot.findOneAndUpdate;
        originals.bookingFind = Booking.find;
        originals.bookingFindOne = Booking.findOne;
        originals.bookingFindById = Booking.findById;
        originals.bookingCreate = Booking.create;
        originals.bookingCountDocuments = Booking.countDocuments;
        originals.bookingFindOneAndUpdate = Booking.findOneAndUpdate;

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
        User.findById = originals.userFindById;
        ParkingSlot.find = originals.slotFind;
        ParkingSlot.findById = originals.slotFindById;
        ParkingSlot.countDocuments = originals.slotCountDocuments;
        ParkingSlot.findOneAndUpdate = originals.slotFindOneAndUpdate;
        Booking.find = originals.bookingFind;
        Booking.findOne = originals.bookingFindOne;
        Booking.findById = originals.bookingFindById;
        Booking.create = originals.bookingCreate;
        Booking.countDocuments = originals.bookingCountDocuments;
        Booking.findOneAndUpdate = originals.bookingFindOneAndUpdate;
        await new Promise((resolve) => server.close(resolve));
    });

    beforeEach(() => {
        ParkingSlot.find = () => mockQuery([]);
        ParkingSlot.countDocuments = () => Promise.resolve(0);
        Booking.find = () => mockQuery([]);
        Booking.countDocuments = () => Promise.resolve(0);
    });

    describe('1. Zod Request Validation', () => {
        it('rejects invalid ObjectId route parameter with 400', async () => {
            const res = await request(baseUrl, 'PUT', '/api/slots/not-a-valid-objectid', {
                headers: { Authorization: `Bearer ${signToken(ADMIN_ID)}` },
                body: { status: 'Maintenance' },
            });
            assert.equal(res.status, 400);
            assert.match(res.body.message, /Invalid ID format/i);
        });

        it('rejects invalid booking payload and unexpected fields', async () => {
            const res = await request(baseUrl, 'POST', '/api/bookings', {
                headers: { Authorization: `Bearer ${signToken(DRIVER_A_ID)}` },
                body: {
                    slotId: new mongoose.Types.ObjectId().toString(),
                    vehicleNumber: '!',
                    vehicleType: 'Car',
                    ownerName: 'Driver A',
                    phoneNumber: '9000000001',
                    requestedDuration: 99,
                    unexpectedAdminFlag: true,
                },
            });
            assert.equal(res.status, 400);
            assert.ok(Array.isArray(res.body.errors));
        });
    });

    describe('2. Pagination Boundaries & Backward Compatibility', () => {
        it('returns plain array when pagination params are omitted', async () => {
            const fakeSlots = [{ _id: '1', slotNumber: 'A1-01' }, { _id: '2', slotNumber: 'A1-02' }];
            ParkingSlot.find = () => mockQuery(fakeSlots);

            const res = await request(baseUrl, 'GET', '/api/slots');
            assert.equal(res.status, 200);
            assert.ok(Array.isArray(res.body));
            assert.equal(res.body.length, 2);
        });

        it('returns { data, pagination } when page and limit are provided', async () => {
            const fakeSlots = [{ _id: '6', slotNumber: 'A1-06' }];
            ParkingSlot.find = () => mockQuery(fakeSlots);
            ParkingSlot.countDocuments = () => Promise.resolve(12);

            const res = await request(baseUrl, 'GET', '/api/slots?page=2&limit=5');
            assert.equal(res.status, 200);
            assert.deepEqual(res.body.data, fakeSlots);
            assert.deepEqual(res.body.pagination, {
                page: 2,
                limit: 5,
                total: 12,
                totalPages: 3,
                hasNextPage: true,
                hasPrevPage: true,
            });
        });

        it('rejects pagination limit exceeding 100 with 400', async () => {
            const res = await request(baseUrl, 'GET', '/api/slots?page=1&limit=101');
            assert.equal(res.status, 400);
            assert.match(res.body.message, /100/);
        });
    });

    describe('3. Structured Logging & Sensitive-Data Redaction', () => {
        it('recursively redacts nested objects, arrays, and Bearer tokens', () => {
            const payload = {
                user: {
                    name: 'Test',
                    password: 'mySecretPassword',
                    phoneNumber: '9876543210',
                },
                headers: {
                    authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig',
                },
                items: [{ apiKey: 'AIzaSySecret123', safeField: 'visible' }],
                rawText: 'Auth header was Bearer abc.def.ghi',
            };

            const redacted = logger.redactSensitive(payload);
            assert.equal(redacted.user.name, 'Test');
            assert.equal(redacted.user.password, '[REDACTED]');
            assert.equal(redacted.user.phoneNumber, '[REDACTED]');
            assert.equal(redacted.headers.authorization, '[REDACTED]');
            assert.equal(redacted.items[0].apiKey, '[REDACTED]');
            assert.equal(redacted.items[0].safeField, 'visible');
            assert.equal(redacted.rawText, 'Auth header was Bearer [REDACTED]');
        });
    });

    describe('4. Database Failure Handling', () => {
        it('returns safe 500 error without leaking internal details when DB query fails', async () => {
            ParkingSlot.find = () => ({
                sort: () => ({
                    lean: () => Promise.reject(new Error('mongodb+srv://user:secretpass@cluster.mongodb.net failed')),
                }),
            });

            const res = await request(baseUrl, 'GET', '/api/slots');
            assert.equal(res.status, 500);
            assert.equal(res.body.message, 'Failed to retrieve parking slots');
            assert.ok(!JSON.stringify(res.body).includes('secretpass'));
        });
    });

    describe('5. Simultaneous Competing Operations (Concurrency)', () => {
        it('prevents two simultaneous booking requests from booking the same slot', async () => {
            const slotId = new mongoose.Types.ObjectId();
            const bookingsStore = [];

            ParkingSlot.findById = (id) => {
                if (id.toString() === slotId.toString()) {
                    return Promise.resolve({ _id: slotId, slotNumber: 'A1-01', floor: 1, zone: 'A', type: 'Car', status: 'Available' });
                }
                return Promise.resolve(null);
            };

            Booking.findOne = (query) => {
                const match = bookingsStore.find((b) => {
                    const sameSlot = !query.slot || b.slot.toString() === query.slot.toString();
                    const sameUser = !query.user || b.user.toString() === query.user.toString();
                    const statusMatch = !query.status?.$in || query.status.$in.includes(b.status);
                    return sameSlot && sameUser && statusMatch;
                });
                return Promise.resolve(match || null);
            };

            Booking.create = async (doc) => {
                // Simulate async DB write delay to expose any missing lock
                await new Promise((r) => setTimeout(r, 15));
                const created = { _id: new mongoose.Types.ObjectId(), ...doc };
                bookingsStore.push(created);
                return created;
            };

            Booking.findById = (id) => {
                const found = bookingsStore.find((b) => b._id.toString() === id.toString()) || null;
                return mockQuery(found);
            };

            const [resA, resB] = await Promise.all([
                request(baseUrl, 'POST', '/api/bookings', {
                    headers: { Authorization: `Bearer ${signToken(DRIVER_A_ID)}` },
                    body: {
                        slotId: slotId.toString(),
                        vehicleNumber: 'MH01AA1111',
                        vehicleType: 'Car',
                        ownerName: 'Driver A',
                        phoneNumber: '9000000001',
                        requestedDuration: 1,
                    },
                }),
                request(baseUrl, 'POST', '/api/bookings', {
                    headers: { Authorization: `Bearer ${signToken(DRIVER_B_ID)}` },
                    body: {
                        slotId: slotId.toString(),
                        vehicleNumber: 'MH01BB2222',
                        vehicleType: 'Car',
                        ownerName: 'Driver B',
                        phoneNumber: '9000000002',
                        requestedDuration: 1,
                    },
                }),
            ]);

            const statuses = [resA.status, resB.status].sort((a, b) => a - b);
            assert.deepEqual(statuses, [201, 409]);
            assert.equal(bookingsStore.length, 1);
        });

        it('ensures only one simultaneous approveBooking succeeds and rolls back if slot is unavailable', async () => {
            const bookingId = new mongoose.Types.ObjectId();
            const slotId = new mongoose.Types.ObjectId();
            let bookingRecord = {
                _id: bookingId,
                user: DRIVER_A_ID,
                slot: slotId,
                vehicleNumber: 'MH01AA1111',
                vehicleType: 'Car',
                status: 'Pending',
            };
            let slotRecord = { _id: slotId, slotNumber: 'A1-01', status: 'Available' };

            Booking.findOneAndUpdate = async (filter, update) => {
                if (filter._id.toString() === bookingId.toString() && bookingRecord.status === filter.status) {
                    bookingRecord = { ...bookingRecord, ...update.$set };
                    return bookingRecord;
                }
                return null;
            };
            Booking.findById = () => mockQuery(bookingRecord);
            ParkingSlot.findOneAndUpdate = async (filter, update) => {
                if (filter._id.toString() === slotId.toString() && slotRecord.status === filter.status) {
                    slotRecord = { ...slotRecord, ...update.$set };
                    return slotRecord;
                }
                return null;
            };

            const adminHeaders = { Authorization: `Bearer ${signToken(ADMIN_ID)}` };
            const [res1, res2] = await Promise.all([
                request(baseUrl, 'PUT', `/api/bookings/${bookingId}/approve`, { headers: adminHeaders }),
                request(baseUrl, 'PUT', `/api/bookings/${bookingId}/approve`, { headers: adminHeaders }),
            ]);

            const statuses = [res1.status, res2.status].sort((a, b) => a - b);
            assert.deepEqual(statuses, [200, 400]);
            assert.equal(bookingRecord.status, 'Active');
            assert.equal(slotRecord.status, 'Occupied');

            // Now test rollback recovery when slot is already Occupied
            const booking2Id = new mongoose.Types.ObjectId();
            let booking2 = {
                _id: booking2Id,
                user: DRIVER_B_ID,
                slot: slotId,
                vehicleNumber: 'MH01BB2222',
                vehicleType: 'Car',
                status: 'Pending',
            };
            Booking.findOneAndUpdate = async (filter, update) => {
                if (filter._id.toString() === booking2Id.toString() && booking2.status === filter.status) {
                    booking2 = { ...booking2, ...update.$set };
                    return booking2;
                }
                return null;
            };
            ParkingSlot.findById = () => mockQuery(slotRecord);

            const rollbackRes = await request(baseUrl, 'PUT', `/api/bookings/${booking2Id}/approve`, { headers: adminHeaders });
            assert.equal(rollbackRes.status, 409);
            assert.equal(booking2.status, 'Rejected');
        });

        it('prevents two simultaneous endBooking requests from double-settling the same active session', async () => {
            const bookingId = new mongoose.Types.ObjectId();
            const slotId = new mongoose.Types.ObjectId();
            let activeBooking = {
                _id: bookingId,
                user: DRIVER_A_ID,
                slot: { _id: slotId, slotNumber: 'A1-01' },
                vehicleType: 'Car',
                requestedDuration: 1,
                startTime: new Date(Date.now() - 3600 * 1000),
                status: 'Active',
            };

            Booking.findById = () => mockQuery(activeBooking);
            Booking.findOneAndUpdate = async (filter, update) => {
                if (filter._id.toString() === bookingId.toString() && activeBooking.status === filter.status) {
                    activeBooking = { ...activeBooking, ...update.$set };
                    return activeBooking;
                }
                return null;
            };
            ParkingSlot.findOneAndUpdate = async () => ({ _id: slotId, status: 'Available' });

            const headers = { Authorization: `Bearer ${signToken(DRIVER_A_ID)}` };
            const [res1, res2] = await Promise.all([
                request(baseUrl, 'PUT', `/api/bookings/${bookingId}/end`, { headers }),
                request(baseUrl, 'PUT', `/api/bookings/${bookingId}/end`, { headers }),
            ]);

            const statuses = [res1.status, res2.status].sort((a, b) => a - b);
            assert.equal(statuses[0], 200);
            assert.ok([400, 409].includes(statuses[1]), `Expected 400 or 409 for competing endBooking, got ${statuses[1]}`);
            assert.equal(activeBooking.status, 'Completed');
        });
    });
});
