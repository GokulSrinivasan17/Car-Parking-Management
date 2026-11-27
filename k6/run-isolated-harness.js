const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const jwt = require('../server/node_modules/jsonwebtoken');
const mongoose = require('../server/node_modules/mongoose');

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/unused_k6_placeholder';
process.env.JWT_SECRET = 'k6_isolated_local_load_test_secret';

const app = require('../server/index');
const User = require('../server/models/User');
const ParkingSlot = require('../server/models/ParkingSlot');
const Booking = require('../server/models/Booking');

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
    if (process.platform === 'win32' && fs.existsSync(winDefault)) return winDefault;
    return 'mongod';
};

const resolveK6Binary = () => {
    const winPaths = [
        'C:\\Program Files\\k6\\k6.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'k6', 'k6.exe'),
    ];
    for (const p of winPaths) {
        if (p && fs.existsSync(p)) return p;
    }
    return 'k6';
};

async function main() {
    const scenario = process.argv[2] || 'smoke';
    const scriptPath = path.resolve(__dirname, `${scenario}.js`);
    if (!fs.existsSync(scriptPath)) {
        console.error(`Unknown k6 scenario: ${scenario}`);
        process.exit(1);
    }

    let mongodProc = null;
    let tmpDir = null;
    let httpServer = null;
    let sampler = null;

    const cleanup = async () => {
        if (sampler) clearInterval(sampler);
        try {
            if (httpServer) await new Promise((r) => httpServer.close(r));
        } catch {}
        try {
            if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
        } catch {}
        if (mongodProc && !mongodProc.killed) {
            mongodProc.kill('SIGTERM');
            await new Promise((r) => setTimeout(r, 1500));
            if (!mongodProc.killed) mongodProc.kill('SIGKILL');
        }
        if (tmpDir && fs.existsSync(tmpDir)) {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        }
    };

    try {
        const mongoPort = await getFreePort();
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'parksmart-k6-mongo-'));
        mongodProc = spawn(
            resolveMongodBinary(),
            ['--port', String(mongoPort), '--dbpath', tmpDir, '--bind_ip', '127.0.0.1'],
            { stdio: 'ignore' }
        );

        const mongoUri = `mongodb://127.0.0.1:${mongoPort}/parksmart_k6_isolated`;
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
        if (!connected) throw new Error('Timed out waiting for isolated mongod');

        await Promise.all([User.syncIndexes(), ParkingSlot.syncIndexes(), Booking.syncIndexes()]);

        // Seed 50 synthetic slots (25 Car, 25 Bike)
        const slotsToSeed = [];
        for (let i = 1; i <= 25; i++) {
            slotsToSeed.push({
                slotNumber: `A1-${String(i).padStart(2, '0')}`,
                floor: i <= 13 ? 1 : 2,
                zone: 'A',
                type: 'Car',
                status: 'Available',
            });
        }
        for (let i = 1; i <= 25; i++) {
            slotsToSeed.push({
                slotNumber: `C1-${String(i).padStart(2, '0')}`,
                floor: i <= 13 ? 1 : 2,
                zone: 'C',
                type: 'Bike',
                status: 'Available',
            });
        }
        const insertedSlots = await ParkingSlot.insertMany(slotsToSeed);

        // Seed synthetic admin + 10 synthetic drivers
        const admin = await User.create({
            name: 'LoadTest Admin',
            email: 'k6.admin@example.test',
            password: 'K6Password123',
            phone: '9000000099',
            isAdmin: true,
        });
        const adminToken = jwt.sign({ id: admin._id.toString() }, process.env.JWT_SECRET, { expiresIn: '2h' });

        const driverTokens = [];
        for (let i = 1; i <= 10; i++) {
            const drv = await User.create({
                name: `LoadTest Driver ${i}`,
                email: `k6.driver${i}@example.test`,
                password: 'K6Password123',
                phone: `90000000${String(i).padStart(2, '0')}`,
                isAdmin: false,
            });
            driverTokens.push(jwt.sign({ id: drv._id.toString() }, process.env.JWT_SECRET, { expiresIn: '2h' }));
        }

        // Start local Express server
        let apiPort;
        await new Promise((resolve) => {
            httpServer = app.listen(0, '127.0.0.1', () => {
                apiPort = httpServer.address().port;
                resolve();
            });
        });

        const baseUrl = `http://127.0.0.1:${apiPort}`;
        console.log(`\n[HARNESS] Isolated API running at ${baseUrl} | Scenario: ${scenario}`);

        // Resource sampler (CPU & Memory)
        let peakRssMb = 0;
        let peakHeapMb = 0;
        let lastCpu = process.cpuUsage();
        let lastTime = Date.now();
        const cpuSamples = [];

        sampler = setInterval(() => {
            const mem = process.memoryUsage();
            peakRssMb = Math.max(peakRssMb, mem.rss / 1024 / 1024);
            peakHeapMb = Math.max(peakHeapMb, mem.heapUsed / 1024 / 1024);

            const now = Date.now();
            const elapsedMs = Math.max(1, now - lastTime);
            const cpuDiff = process.cpuUsage(lastCpu);
            const cpuPct = ((cpuDiff.user + cpuDiff.system) / 1000 / elapsedMs) * 100;
            cpuSamples.push(cpuPct);
            lastCpu = process.cpuUsage();
            lastTime = now;
        }, 1000);

        const carSlotIds = insertedSlots.filter((s) => s.type === 'Car').slice(0, 10).map((s) => s._id.toString());

        const exitCode = await new Promise((resolve) => {
            const k6Proc = spawn(resolveK6Binary(), ['run', scriptPath], {
                stdio: 'inherit',
                env: {
                    ...process.env,
                    BASE_URL: baseUrl,
                    ADMIN_TOKEN: adminToken,
                    DRIVER_TOKENS: driverTokens.join(','),
                    CONCURRENCY_SLOT_IDS: carSlotIds.join(','),
                },
            });
            k6Proc.on('exit', (code) => resolve(code ?? 1));
            k6Proc.on('error', (err) => {
                console.error('[HARNESS] Failed to spawn k6:', err.message);
                resolve(1);
            });
        });

        // Verify MongoDB booking consistency
        const conflicts = await Booking.aggregate([
            { $match: { status: { $in: ['Pending', 'Active'] } } },
            { $group: { _id: '$slot', count: { $sum: 1 } } },
            { $match: { count: { $gt: 1 } } },
        ]);
        const totalBookings = await Booking.countDocuments({});
        const avgCpu = cpuSamples.length > 0 ? cpuSamples.reduce((a, b) => a + b, 0) / cpuSamples.length : 0;

        console.log('\n[HARNESS RESOURCE & CONSISTENCY REPORT]');
        console.log(`- Peak Node RSS: ${peakRssMb.toFixed(1)} MB`);
        console.log(`- Peak Node Heap: ${peakHeapMb.toFixed(1)} MB`);
        console.log(`- Avg Node Process CPU: ${avgCpu.toFixed(1)}%`);
        console.log(`- Total Bookings Created in Isolated DB: ${totalBookings}`);
        console.log(`- Double-Booked Slots Detected: ${conflicts.length}`);

        await cleanup();
        process.exit(conflicts.length > 0 ? 1 : exitCode);
    } catch (err) {
        console.error('[HARNESS ERROR]', err);
        await cleanup();
        process.exit(1);
    }
}

main();
