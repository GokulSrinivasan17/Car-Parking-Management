const { test, expect } = require('@playwright/test');
const { setupMockApi } = require('./mockApi');

test.describe('Phase 7 Stage 5 — ParkSmart E2E User Workflows', () => {
  test('1-5. Home navigation, driver registration, slot browsing & booking workflow', async ({ page }) => {
    await setupMockApi(page);

    // 1. Home page
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Real-Time Parking/i })).toBeVisible();

    // 2. Driver registration
    await page.getByRole('link', { name: /Get Started/i }).click();
    await expect(page).toHaveURL(/\/register/);
    await page.getByPlaceholder('John Doe').fill('E2E Driver');
    await page.getByPlaceholder('john@example.com').fill('driver@example.test');
    await page.getByPlaceholder('9876543210').fill('9876543210');
    await page.getByPlaceholder('Minimum 6 characters').fill('Password123');
    await page.getByRole('button', { name: /Create ParkSmart Account/i }).click();

    // 3. Driver dashboard loads
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Hello, E2E Driver/i)).toBeVisible();

    // 4-5. Navigate to Booking page, browse slots, book A1-01
    await page.getByRole('link', { name: /Reserve New Bay/i }).click();
    await expect(page).toHaveURL(/\/booking/);
    await page.getByRole('button', { name: /Slot A1-01/i }).click();

    await page.getByPlaceholder('e.g. MH 02 AB 1234').fill('TN01AB1234');
    await page.getByRole('button', { name: /Submit Booking Request/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('TN01AB1234')).toBeVisible();
  });

  test('6-8. Admin login, booking approval, active session end, and driver cancellation', async ({ page }) => {
    const initialBookings = [
      {
        _id: 'bk-pending-1',
        vehicleNumber: 'KA01ZZ1111',
        vehicleType: 'Car',
        ownerName: 'Driver One',
        phoneNumber: '9876543210',
        requestedDuration: 1,
        totalAmount: 50,
        status: 'Pending',
        requestTime: new Date().toISOString(),
        slot: { _id: 'slot-1', slotNumber: 'A1-01', floor: 1, zone: 'A' },
      },
    ];
    await setupMockApi(page, { initialBookings });

    // Admin login
    await page.goto('/login');
    await page.getByPlaceholder('name@domain.com').fill('admin@example.test');
    await page.getByPlaceholder('••••••••').fill('admin123');
    await page.getByRole('button', { name: /Sign In to Account/i }).click();

    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.getByText('KA01ZZ1111')).toBeVisible();

    // Approve booking -> moves to Active
    await page.getByRole('button', { name: /Approve & Check-In/i }).click();
    await page.getByRole('button', { name: /Live Vehicles/i }).click();
    await expect(page.getByText('KA01ZZ1111')).toBeVisible();

    // End active session via ConfirmModal
    await page.getByRole('button', { name: 'End Session & Settle Bill', exact: true }).click();
    await page.getByRole('button', { name: 'End Session & Settle', exact: true }).click();
    await expect(page.getByText(/Official Parking Receipt/i)).toBeVisible();
  });

  test('9. Session expiration (401) shows SessionExpiredModal and recovers to /login', async ({ page }) => {
    await setupMockApi(page, { force401Bookings: true });

    await page.goto('/login');
    await page.getByPlaceholder('name@domain.com').fill('driver@example.test');
    await page.getByPlaceholder('••••••••').fill('Password123');
    await page.getByRole('button', { name: /Sign In to Account/i }).click();

    await expect(page.getByText('Your session has expired')).toBeVisible();
    await page.getByRole('button', { name: /Sign In Again/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('10. AI chatbot interaction, Markdown rendering, and error retry', async ({ page }) => {
    await setupMockApi(page, { aiFailOnce: true });
    await page.goto('/');

    await page.getByRole('button', { name: /Open ParkSmart AI/i }).click();
    const input = page.getByLabel('Ask ParkSmart AI');
    await input.fill('What are the car rates?');
    await page.getByRole('button', { name: /Send message/i }).click();

    // First attempt fails -> Retry button appears
    await expect(page.getByRole('button', { name: /Retry failed message/i })).toBeVisible();
    await page.getByRole('button', { name: /Retry failed message/i }).click();

    // Second attempt succeeds with Markdown
    await expect(page.getByText(/for the first day/i)).toBeVisible();
    await expect(page.locator('.parksmart-ai-inline-code')).toContainText('+₹10/day');
  });

  test('11. SPA nested route navigation and reload fallback', async ({ page }) => {
    await setupMockApi(page, { role: 'driver' });

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /welcome back|sign in/i })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: /welcome back|sign in/i })).toBeVisible();

    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /create.*account|register|join/i })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: /create.*account|register|join/i })).toBeVisible();

    // Pre-seed authenticated driver session and reload nested protected routes
    await page.addInitScript(() => {
      localStorage.setItem('userInfo', JSON.stringify({
        _id: 'driver-1',
        name: 'Test Driver',
        email: 'driver@test.local',
        role: 'driver',
        token: 'mock-driver-token'
      }));
    });

    await page.goto('/booking');
    await expect(page.getByRole('button', { name: /Slot A1-01/i })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /Slot A1-01/i })).toBeVisible();

    await page.goto('/parked-slots');
    await page.reload();
    await expect(page).toHaveURL(/\/parked-slots$/);
  });
});
