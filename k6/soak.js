import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL;
const DRIVER_TOKENS = (__ENV.DRIVER_TOKENS || '').split(',').filter(Boolean);

export const options = {
  vus: 100,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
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

  sleep(0.3);
}
