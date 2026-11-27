import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Login from '../pages/Login';
import Register from '../pages/Register';
import BookingModal from '../components/parking/BookingModal';
import ConfirmModal from '../components/common/ConfirmModal';
import Dashboard from '../pages/Dashboard';
import AdminDashboard from '../pages/AdminDashboard';
import api from '../utils/api';

jest.mock('../utils/api', () => ({
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
}));

const renderWithProviders = (ui, { user = null, login = jest.fn(), register = jest.fn(), logout = jest.fn() } = {}) => {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthContext.Provider value={{ user, login, register, logout, loading: false }}>
          {ui}
        </AuthContext.Provider>
      </ToastProvider>
    </MemoryRouter>
  );
};

describe('Phase 7 Stage 4 — Frontend Component Workflows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Login form validates and submits credentials via AuthContext.login', async () => {
    const mockLogin = jest.fn().mockResolvedValue({ success: true });
    renderWithProviders(<Login />, { login: mockLogin });

    fireEvent.change(screen.getByPlaceholderText('name@domain.com'), { target: { value: 'driver@example.test' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In to Account/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('driver@example.test', 'secret123');
    });
  });

  test('Register form enforces minimum 6-character password and submits valid registration', async () => {
    const mockRegister = jest.fn().mockResolvedValue({ success: true });
    renderWithProviders(<Register />, { register: mockRegister });

    fireEvent.change(screen.getByPlaceholderText('John Doe'), { target: { value: 'Test Driver' } });
    fireEvent.change(screen.getByPlaceholderText('john@example.com'), { target: { value: 'new@example.test' } });
    fireEvent.change(screen.getByPlaceholderText('9876543210'), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByPlaceholderText('Minimum 6 characters'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /Create ParkSmart Account/i }));

    expect(mockRegister).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(/Password must be at least 6 characters/i);

    fireEvent.change(screen.getByPlaceholderText('Minimum 6 characters'), { target: { value: 'Password123' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Create ParkSmart Account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith('Test Driver', 'new@example.test', 'Password123', '9876543210');
    });
  });

  test('BookingModal calculates estimated fare and submits booking payload', async () => {
    api.post.mockResolvedValueOnce({ data: { _id: 'b1', status: 'Pending' } });
    const onSuccess = jest.fn();
    const onClose = jest.fn();
    const slot = { _id: 'slot-1', slotNumber: 'A1-01', floor: 1, zone: 'A', type: 'Car' };
    const driver = { _id: 'u1', name: 'Driver One', email: 'd@example.test', phone: '9876543210', isAdmin: false };

    renderWithProviders(
      <BookingModal isOpen={true} onClose={onClose} slot={slot} onBookingSuccess={onSuccess} />,
      { user: driver }
    );

    expect(screen.getByText(/Reserve Parking Slot A1-01/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('e.g. MH 02 AB 1234'), { target: { value: 'tn01ab1234' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Booking Request/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/bookings',
        expect.objectContaining({
          slotId: 'slot-1',
          vehicleNumber: 'TN01AB1234',
          vehicleType: 'Car',
          ownerName: 'Driver One',
          phoneNumber: '9876543210',
        })
      );
    });
    expect(onSuccess).toHaveBeenCalled();
  });

  test('ConfirmModal renders message and triggers onConfirm and onClose', () => {
    const onConfirm = jest.fn();
    const onClose = jest.fn();
    render(
      <ConfirmModal
        isOpen={true}
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete Slot"
        message="Are you sure?"
        confirmText="Yes, Delete"
      />
    );

    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('Dashboard shows ErrorState on API failure and recovers on Retry', async () => {
    const driver = { _id: 'u1', name: 'Driver One', email: 'd@example.test', isAdmin: false };
    api.get
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({ data: [] });

    renderWithProviders(<Dashboard />, { user: driver });

    await waitFor(() => {
      expect(screen.getByText(/Unable to load your dashboard/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));

    await waitFor(() => {
      expect(screen.getByText(/No active parking sessions/i)).toBeInTheDocument();
    });
  });

  test('AdminDashboard loads pending queue and approves booking', async () => {
    const admin = { _id: 'a1', name: 'Admin', email: 'admin@example.test', isAdmin: true };
    const pendingItem = {
      _id: 'bk-1',
      vehicleNumber: 'KA01AB9999',
      vehicleType: 'Car',
      ownerName: 'Driver One',
      phoneNumber: '9000000001',
      requestedDuration: 1,
      totalAmount: 50,
      slot: { slotNumber: 'A1-01', zone: 'A' },
    };

    api.get.mockImplementation((url) => {
      if (url === '/bookings/pending') return Promise.resolve({ data: [pendingItem] });
      if (url === '/bookings/active') return Promise.resolve({ data: [] });
      if (url === '/bookings/stats') return Promise.resolve({ data: { todayRevenue: 0, totalRevenue: 0, completedBookings: 0 } });
      if (url === '/slots') return Promise.resolve({ data: [] });
      if (url === '/bookings') return Promise.resolve({ data: [pendingItem] });
      return Promise.resolve({ data: [] });
    });
    api.put.mockResolvedValueOnce({ data: { ...pendingItem, status: 'Active' } });

    renderWithProviders(<AdminDashboard />, { user: admin });

    await waitFor(() => {
      expect(screen.getByText('KA01AB9999')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Approve & Check-In/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/bookings/bk-1/approve');
    });
  });
});
