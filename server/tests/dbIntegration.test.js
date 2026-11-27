const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.CI_MONGO_URI || 'mongodb://127.0.0.1:27017/parksmart_isolated_test';
process.env.JWT_SECRET = 'test_jwt_secret_for_real_mongo_integration';

const app = require('../index');
const User = require('../models/User');
const ParkingSlot = require('../models/ParkingSlot');
const Booking = require('../models/Booking');

const getFreePort = () =>
    new Promise((resolve, reject) => {
        const srv = net.createServer();
        srv.listen(0, '127.0.0.1', () => {
            const { port } = srv.address();
            srv.close(() => resolve(port));
        });
        srv.on('error', reject);
    });

const resolveMongodBinary = () => {
    const winDefault = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
    if (process.platform === 'win32' && fs.existsSync(winDefault)) {
        return winDefault;
    }
    return 'mongod';
};

const request = (baseUrl, method, urlPath, { headers = {}, body = null } = {}) =>
    new Promise((resolve, reject) => {
        const url = new URL(urlPath, baseUrl);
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

describe('Stage 2 & 3: Real MongoDB Integration & Atomic Concurrency Suite', () => {
    let mongodProc = null;
    let tmpDir = null;
    let httpServer = null;
    let baseUrl = null;

    const cleanup = async () => {
        try {
            if (httpServer) {
                await new Promise((resolve) => httpServer.close(resolve));
                httpServer = null;
            }
        } catch {
            // ignore
        }
        try {
            if (mongoose.connection.readyState !== 0) {
                await mongoose.disconnect();
            }
        } catch {
            // ignore
        }
        if (mongodProc && !mongodProc.killed) {
            mongodProc.kill('SIGTERM');
            await new Promise((resolve) => {
                const t = setTimeout(() => {
                    if (mongodProc && !mongodProc.killed) mongodProc.kill('SIGKILL');
                    resolve();
                }, 3000);
                mongodProc.once('exit', () => {
                    clearTimeout(t);
                    resolve();
                });
            });
            mongodProc = null;
        }
        if (tmpDir && fs.existsSync(tmpDir)) {
            fs.rmSync(tmpDir, { recursive: true, force: true });
            tmpDir = null;
        }
    };

    before(async () => {
        let mongoUri = process.env.CI_MONGO_URI;

        if (!mongoUri) {
            const port = await getFreePort();
            tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'parksmart-mongo-test-'));
            const mongodBin = resolveMongodBinary();

            mongodProc = spawn(mongodBin, ['--port', String(port), '--dbpath', tmpDir, '--bind_ip', '127.0.0.1'], {
                stdio: 'ignore',
            });

            mongoUri = `mongodb://127.0.0.1:${port}/parksmart_isolated_test`;

            // Wait for mongod to accept connections
            const deadline = Date.now() + 15000;
            let connected = false;
            while (Date.now() < deadline && !connected) {
                try {
                    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 1000 });
                    connected = true;
                } catch {
                    await new Promise((r) => setTimeout(r, 250));
                }
            }
            if (!connected) {
                await cleanup();
                throw new Error('Failed to start isolated temporary mongod instance');
            }
        } else {
            await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
        }

        // Sync indexes in the isolated test DB
        await Promise.all([User.syncIndexes(), ParkingSlot.syncIndexes(), Booking.syncIndexes()]);

        await new Promise((resolve) => {
            httpServer = app.listen(0, '127.0.0.1', () => {
                const addr = httpServer.address();
                baseUrl = `http://127.0.0.1:${addr.port}`;
                resolve();
            });
        });
    });

    after(async () => {
        await cleanup();
    });

    beforeEach(async () => {
        await Promise.all([User.deleteMany({}), ParkingSlot.deleteMany({}), Booking.deleteMany({})]);
    });

    const createDriverAndAdmin = async () => {
        const driverReg = await request(baseUrl, 'POST', '/api/auth/register', {
            body: {
                name: 'Test Driver One',
                email: 'driver1@example.test',
                password: 'Password123',
                phone: '9000000001',
            },
        });
        assert.equal(driverReg.status, 201);

        const driver2Reg = await request(baseUrl, 'POST', '/api/auth/register', {
            body: {
                name: 'Test Driver Two',
                email: 'driver2@example.test',
                password: 'Password123',
                phone: '9000000002',
            },
        });
        assert.equal(driver2Reg.status, 201);

        const adminDoc = await User.create({
            name: 'Test Admin',
            email: 'admin@example.test',
            password: 'AdminPassword123',
            phone: '9000000099',
            isAdmin: true,
        });
        const adminLogin = await request(baseUrl, 'POST', '/api/auth/login', {
            body: { email: adminDoc.email, password: 'AdminPassword123' },
        });
        assert.equal(adminLogin.status, 200);

        return {
            driver1Token: driverReg.body.token,
            driver2Token: driver2Reg.body.token,
            adminToken: adminLogin.body.token,
        };
    };

    it('enforces real DB registration, bcrypt login, duplicate email 409, and RBAC', async () => {
        const { driver1Token, adminToken } = await createDriverAndAdmin();

        // Duplicate registration -> 409
        const dupRes = await request(baseUrl, 'POST', '/api/auth/register', {
            body: {
                name: 'Dup User',
                email: 'driver1@example.test',
                password: 'Password123',
                phone: '9000000001',
            },
        });
        assert.equal(dupRes.status, 409);

        // Wrong password -> 401
        const badLogin = await request(baseUrl, 'POST', '/api/auth/login', {
            body: { email: 'driver1@example.test', password: 'WrongPassword' },
        });
        assert.equal(badLogin.status, 401);

        // Driver blocked from admin slot creation -> 403
        const forbiddenSlot = await request(baseUrl, 'POST', '/api/slots', {
            headers: { Authorization: `Bearer ${driver1Token}` },
            body: { slotNumber: 'A1-01', floor: 1, zone: 'A', type: 'Car' },
        });
        assert.equal(forbiddenSlot.status, 403);

        // Admin creates slot -> 201
        const createdSlot = await request(baseUrl, 'POST', '/api/slots', {
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { slotNumber: 'A1-01', floor: 1, zone: 'A', type: 'Car' },
        });
        assert.equal(createdSlot.status, 201);
        assert.equal(createdSlot.body.slotNumber, 'A1-01');
    });

    it('supports real DB pagination and prevents deleting an Occupied slot', async () => {
        const { driver1Token, adminToken } = await createDriverAndAdmin();

        const s1 = await request(baseUrl, 'POST', '/api/slots', {
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { slotNumber: 'A1-01', floor: 1, zone: 'A', type: 'Car' },
        });
        await request(baseUrl, 'POST', '/api/slots', {
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { slotNumber: 'A1-02', floor: 1, zone: 'A', type: 'Car' },
        });

        const paged = await request(baseUrl, 'GET', '/api/slots?page=1&limit=1');
        assert.equal(paged.status, 200);
        assert.equal(paged.body.data.length, 1);
        assert.equal(paged.body.pagination.total, 2);
        assert.equal(paged.body.pagination.totalPages, 2);

        // Book & approve s1 so it becomes Occupied
        const booking = await request(baseUrl, 'POST', '/api/bookings', {
            headers: { Authorization: `Bearer ${driver1Token}` },
            body: {
                slotId: s1.body._id,
                vehicleNumber: 'TN01AB1234',
                vehicleType: 'Car',
                ownerName: 'Driver One',
                phoneNumber: '9000000001',
                requestedDuration: 1,
            },
        });
        assert.equal(booking.status, 201);

        const approved = await request(baseUrl, 'PUT', `/api/bookings/${booking.body._id}/approve`, {
            headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.equal(approved.status, 200);

        // Cannot delete Occupied slot -> 409
        const delOccupied = await request(baseUrl, 'DELETE', `/api/slots/${s1.body._id}`, {
            headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.equal(delOccupied.status, 409);
    });

    it('prevents two users from simultaneously booking the same slot in real MongoDB', async () => {
        const { driver1Token, driver2Token, adminToken } = await createDriverAndAdmin();

        const slotRes = await request(baseUrl, 'POST', '/api/slots', {
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { slotNumber: 'A1-01', floor: 1, zone: 'A', type: 'Car' },
        });
        const slotId = slotRes.body._id;

        const [res1, res2] = await Promise.all([
            request(baseUrl, 'POST', '/api/bookings', {
                headers: { Authorization: `Bearer ${driver1Token}` },
                body: {
                    slotId,
                    vehicleNumber: 'KA01AA1111',
                    vehicleType: 'Car',
                    ownerName: 'Driver 1',
                    phoneNumber: '9000000001',
                    requestedDuration: 2,
                },
            }),
            request(baseUrl, 'POST', '/api/bookings', {
                headers: { Authorization: `Bearer ${driver2Token}` },
                body: {
                    slotId,
                    vehicleNumber: 'KA01BB2222',
                    vehicleType: 'Car',
                    ownerName: 'Driver 2',
                    phoneNumber: '9000000002',
                    requestedDuration: 2,
                },
            }),
        ]);

        const statuses = [res1.status, res2.status].sort((a, b) => a - b);
        assert.deepEqual(statuses, [201, 409]);

        const count = await Booking.countDocuments({ slot: slotId, status: { $in: ['Pending', 'Active'] } });
        assert.equal(count, 1);
    });

    it('handles simultaneous approve vs cancel & simultaneous endBooking atomically in real MongoDB', async () => {
        const { driver1Token, adminToken } = await createDriverAndAdmin();

        const slotRes = await request(baseUrl, 'POST', '/api/slots', {
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { slotNumber: 'B1-01', floor: 1, zone: 'B', type: 'Car' },
        });
        const slotId = slotRes.body._id;

        const bookingRes = await request(baseUrl, 'POST', '/api/bookings', {
            headers: { Authorization: `Bearer ${driver1Token}` },
            body: {
                slotId,
                vehicleNumber: 'MH02CC3333',
                vehicleType: 'Car',
                ownerName: 'Driver 1',
                phoneNumber: '9000000001',
                requestedDuration: 1,
            },
        });
        const bookingId = bookingRes.body._id;

        // Simultaneous approve + cancel on same Pending booking
        const [approveRes, cancelRes] = await Promise.all([
            request(baseUrl, 'PUT', `/api/bookings/${bookingId}/approve`, {
                headers: { Authorization: `Bearer ${adminToken}` },
            }),
            request(baseUrl, 'PUT', `/api/bookings/${bookingId}/cancel`, {
                headers: { Authorization: `Bearer ${driver1Token}` },
            }),
        ]);

        const raceStatuses = [approveRes.status, cancelRes.status].sort((a, b) => a - b);
        assert.equal(raceStatuses[0], 200);
        assert.ok([400, 409].includes(raceStatuses[1]), `Expected 400 or 409, got ${raceStatuses[1]}`);

        const dbBooking = await Booking.findById(bookingId).lean();
        const dbSlot = await ParkingSlot.findById(slotId).lean();

        if (approveRes.status === 200) {
            assert.equal(dbBooking.status, 'Active');
            assert.equal(dbSlot.status, 'Occupied');

            // Simultaneous endBooking race
            const [end1, end2] = await Promise.all([
                request(baseUrl, 'PUT', `/api/bookings/${bookingId}/end`, {
                    headers: { Authorization: `Bearer ${driver1Token}` },
                }),
                request(baseUrl, 'PUT', `/api/bookings/${bookingId}/end`, {
                    headers: { Authorization: `Bearer ${driver1Token}` },
                }),
            ]);
            const endStatuses = [end1.status, end2.status].sort((a, b) => a - b);
            assert.equal(endStatuses[0], 200);
            assert.ok([400, 409].includes(endStatuses[1]));

            const finalSlot = await ParkingSlot.findById(slotId).lean();
            assert.equal(finalSlot.status, 'Available');

            // Verify $facet stats aggregation against real MongoDB
            const statsRes = await request(baseUrl, 'GET', '/api/bookings/stats', {
                headers: { Authorization: `Bearer ${adminToken}` },
            });
            assert.equal(statsRes.status, 200);
            assert.equal(statsRes.body.totalBookings, 1);
            assert.equal(statsRes.body.completedBookings, 1);
            assert.equal(statsRes.body.totalRevenue, 50);
            assert.equal(statsRes.body.todayRevenue, 50);
        } else {
            assert.equal(dbBooking.status, 'Cancelled');
            assert.equal(dbSlot.status, 'Available');
        }
    });

    it('rolls back booking to Rejected in real MongoDB if slot becomes Maintenance before approval', async () => {
        const { driver1Token, adminToken } = await createDriverAndAdmin();

        const slotRes = await request(baseUrl, 'POST', '/api/slots', {
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { slotNumber: 'C1-01', floor: 1, zone: 'C', type: 'Bike' },
        });
        const slotId = slotRes.body._id;

        const bookingRes = await request(baseUrl, 'POST', '/api/bookings', {
            headers: { Authorization: `Bearer ${driver1Token}` },
            body: {
                slotId,
                vehicleNumber: 'KA05DD4444',
                vehicleType: 'Bike',
                ownerName: 'Driver 1',
                phoneNumber: '9000000001',
                requestedDuration: 1,
            },
        });
        assert.equal(bookingRes.status, 201);

        // Admin puts slot into Maintenance before approving
        await request(baseUrl, 'PUT', `/api/slots/${slotId}`, {
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { status: 'Maintenance' },
        });

        const approveRes = await request(baseUrl, 'PUT', `/api/bookings/${bookingRes.body._id}/approve`, {
            headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.equal(approveRes.status, 409);

        const updatedBooking = await Booking.findById(bookingRes.body._id).lean();
        assert.equal(updatedBooking.status, 'Rejected');
    });
});
