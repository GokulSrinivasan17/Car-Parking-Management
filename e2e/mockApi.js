/**
 * Stateful in-memory API route mock for isolated Playwright E2E tests.
 * Never touches production Atlas, backend, or real Gemini APIs.
 */
async function setupMockApi(page, options = {}) {
  const state = {
    slots: [
      { _id: 'slot-1', slotNumber: 'A1-01', floor: 1, zone: 'A', type: 'Car', status: 'Available', basePrice: 50, pricePerDay: 10 },
      { _id: 'slot-2', slotNumber: 'A1-02', floor: 1, zone: 'A', type: 'Car', status: 'Occupied', basePrice: 50, pricePerDay: 10, currentVehicle: { vehicleNumber: 'MH01XX0001' } },
      { _id: 'slot-3', slotNumber: 'C1-01', floor: 1, zone: 'C', type: 'Bike', status: 'Available', basePrice: 20, pricePerDay: 5 },
    ],
    bookings: options.initialBookings || [],
    aiFailOnce: Boolean(options.aiFailOnce),
    force401Bookings: Boolean(options.force401Bookings),
  };

  const driverUser = {
    _id: 'driver-1',
    name: 'Test Driver',
    email: 'driver@example.test',
    isAdmin: false,
    phone: '9876543210',
    token: 'synthetic-driver-jwt',
  };

  const adminUser = {
    _id: 'admin-1',
    name: 'Test Admin',
    email: 'admin@example.test',
    isAdmin: true,
    phone: '9000000099',
    token: 'synthetic-admin-jwt',
  };

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method();
    const authHeader = req.headers()['authorization'] || '';
    const isAdminReq = authHeader.includes(adminUser.token);

    const json = (status, body) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

    // Auth
    if (pathname.endsWith('/api/auth/register') && method === 'POST') {
      const body = req.postDataJSON();
      return json(201, { ...driverUser, name: body.name, email: body.email, phone: body.phone });
    }
    if (pathname.endsWith('/api/auth/login') && method === 'POST') {
      const body = req.postDataJSON();
      if (body.email === adminUser.email) return json(200, adminUser);
      return json(200, driverUser);
    }

    // Slots
    if (pathname.endsWith('/api/slots') && method === 'GET') {
      return json(200, state.slots);
    }

    // Bookings
    if (pathname.endsWith('/api/bookings/mybookings') && method === 'GET') {
      if (state.force401Bookings) {
        return json(401, { message: 'Not authorized, token expired' });
      }
      return json(200, state.bookings);
    }
    if (pathname.endsWith('/api/bookings/pending') && method === 'GET') {
      return json(200, state.bookings.filter((b) => b.status === 'Pending'));
    }
    if (pathname.endsWith('/api/bookings/active') && method === 'GET') {
      return json(200, state.bookings.filter((b) => b.status === 'Active'));
    }
    if (pathname.endsWith('/api/bookings/stats') && method === 'GET') {
      return json(200, {
        totalBookings: state.bookings.length,
        pendingBookings: state.bookings.filter((b) => b.status === 'Pending').length,
        activeBookings: state.bookings.filter((b) => b.status === 'Active').length,
        completedBookings: state.bookings.filter((b) => b.status === 'Completed').length,
        todayRevenue: 50,
        totalRevenue: 50,
      });
    }
    if (pathname.endsWith('/api/bookings') && method === 'GET') {
      return json(200, state.bookings);
    }
    if (pathname.endsWith('/api/bookings') && method === 'POST') {
      const body = req.postDataJSON();
      const slot = state.slots.find((s) => s._id === body.slotId);
      const created = {
        _id: `bk-${Date.now()}`,
        user: driverUser,
        slot,
        vehicleNumber: body.vehicleNumber,
        vehicleType: body.vehicleType,
        ownerName: body.ownerName,
        phoneNumber: body.phoneNumber,
        requestedDuration: body.requestedDuration,
        baseAmount: 50,
        additionalAmount: 0,
        totalAmount: 50,
        status: 'Pending',
        requestTime: new Date().toISOString(),
        ticketNumber: 'TKT10001',
      };
      state.bookings.unshift(created);
      return json(201, created);
    }

    // Approve / Cancel / End
    const approveMatch = pathname.match(/\/api\/bookings\/([^/]+)\/approve$/);
    if (approveMatch && method === 'PUT' && isAdminReq) {
      const bk = state.bookings.find((b) => b._id === approveMatch[1]);
      if (bk) {
        bk.status = 'Active';
        bk.startTime = new Date().toISOString();
      }
      return json(200, bk);
    }

    const cancelMatch = pathname.match(/\/api\/bookings\/([^/]+)\/cancel$/);
    if (cancelMatch && method === 'PUT') {
      const bk = state.bookings.find((b) => b._id === cancelMatch[1]);
      if (bk) bk.status = 'Cancelled';
      return json(200, bk);
    }

    const endMatch = pathname.match(/\/api\/bookings\/([^/]+)\/end$/);
    if (endMatch && method === 'PUT') {
      const bk = state.bookings.find((b) => b._id === endMatch[1]);
      if (bk) {
        bk.status = 'Completed';
        bk.endTime = new Date().toISOString();
        bk.actualDuration = 1;
      }
      return json(200, bk);
    }

    // AI Chat (mocked — no real Gemini API key needed)
    if (pathname.endsWith('/api/ai/chat') && method === 'POST') {
      if (state.aiFailOnce) {
        state.aiFailOnce = false;
        return json(503, { success: false, message: 'AI temporarily unavailable' });
      }
      return json(200, {
        success: true,
        message: 'Car parking is **₹50** for the first day and `+₹10/day` thereafter.',
      });
    }

    return json(404, { message: `Mocked endpoint not found: ${pathname}` });
  });

  return state;
}

module.exports = { setupMockApi };
