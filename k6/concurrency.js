import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL;
const DRIVER_TOKENS = (__ENV.DRIVER_TOKENS || '').split(',').filter(Boolean);
const SLOT_IDS = (__ENV.CONCURRENCY_SLOT_IDS || '').split(',').filter(Boolean);

export const options = {
  scenarios: {
    competing_bookings: {
      executor: 'per-vu-iterations',
      vus: 50,
      iterations: 1,
      maxDuration: '30s',
    },
  },
  thresholds: {
    'checks': ['rate==1.0'],
  },
};

export default function () {
  const driverToken = DRIVER_TOKENS[__VU % DRIVER_TOKENS.length];
  const slotId = SLOT_IDS[__VU % SLOT_IDS.length];

  const payload = JSON.stringify({
    slotId,
    vehicleNumber: `K6CAR${String(__VU).padStart(4, '0')}`,
    vehicleType: 'Car',
    ownerName: `K6 Driver ${__VU}`,
    phoneNumber: '9000000001',
    requestedDuration: 1,
  });

  const res = http.post(`${BASE_URL}/api/bookings`, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${driverToken}`,
    },
  });

  check(res, {
    'booking returns 201 or 409 (never 500)': (r) => r.status === 201 || r.status === 409,
  });
}
