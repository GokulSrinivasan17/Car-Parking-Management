import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL;
const ADMIN_TOKEN = __ENV.ADMIN_TOKEN;
const DRIVER_TOKENS = (__ENV.DRIVER_TOKENS || '').split(',').filter(Boolean);

export const options = {
  vus: 5,
  duration: '15s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<250'],
  },
};

export default function () {
  const driverToken = DRIVER_TOKENS[__VU % DRIVER_TOKENS.length];

  const health = http.get(`${BASE_URL}/api/health`);
  check(health, { 'health 200': (r) => r.status === 200 });

  const slots = http.get(`${BASE_URL}/api/slots?page=1&limit=20`);
  check(slots, { 'slots paginated 200': (r) => r.status === 200 && r.json('pagination.limit') === 20 });

  const myBookings = http.get(`${BASE_URL}/api/bookings/mybookings?page=1&limit=10`, {
    headers: { Authorization: `Bearer ${driverToken}` },
  });
  check(myBookings, { 'mybookings 200': (r) => r.status === 200 });

  const stats = http.get(`${BASE_URL}/api/bookings/stats`, {
    headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
  });
  check(stats, { 'admin stats 200': (r) => r.status === 200 });

  sleep(0.5);
}
