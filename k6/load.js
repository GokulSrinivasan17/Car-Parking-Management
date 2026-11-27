import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL;
const ADMIN_TOKEN = __ENV.ADMIN_TOKEN;
const DRIVER_TOKENS = (__ENV.DRIVER_TOKENS || '').split(',').filter(Boolean);

// Progressive staged ramp: 50 -> 100 -> 250 -> 500 -> 1,000 VUs
export const options = {
  stages: [
    { duration: '5s', target: 50 },
    { duration: '10s', target: 50 },
    { duration: '5s', target: 100 },
    { duration: '10s', target: 100 },
    { duration: '5s', target: 250 },
    { duration: '10s', target: 250 },
    { duration: '5s', target: 500 },
    { duration: '10s', target: 500 },
    { duration: '5s', target: 1000 },
    { duration: '10s', target: 1000 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
  },
};

export default function () {
  const driverToken = DRIVER_TOKENS[__VU % DRIVER_TOKENS.length];

  const slots = http.get(`${BASE_URL}/api/slots?page=1&limit=20`);
  check(slots, { 'slots 200': (r) => r.status === 200 });

  const myBookings = http.get(`${BASE_URL}/api/bookings/mybookings?page=1&limit=10`, {
    headers: { Authorization: `Bearer ${driverToken}` },
  });
  check(myBookings, { 'mybookings 200': (r) => r.status === 200 });

  if (__VU % 5 === 0) {
    const stats = http.get(`${BASE_URL}/api/bookings/stats`, {
      headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
    });
    check(stats, { 'stats 200': (r) => r.status === 200 });
  }

  sleep(0.3);
}
