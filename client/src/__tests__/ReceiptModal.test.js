import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ReceiptModal from '../components/parking/ReceiptModal';

describe('ReceiptModal — Status and Payment Label Integrity', () => {
  const baseBooking = {
    _id: '6590a123456789abcdef0123',
    ticketNumber: 'TKT17274483726001',
    vehicleNumber: 'TN38AB1234',
    vehicleType: 'Car',
    requestedDuration: 2,
    baseAmount: 50,
    additionalAmount: 10,
    totalAmount: 60,
    requestTime: '2026-10-15T10:00:00.000Z',
    slot: {
      slotNumber: 'A1-01',
      floor: 1,
      zone: 'A'
    }
  };

  test('Cancelled booking displays authoritative Cancelled status and NEVER says Total Amount Paid', () => {
    const cancelledBooking = {
      ...baseBooking,
      status: 'Cancelled'
    };

    render(
      <ReceiptModal
        isOpen={true}
        onClose={() => {}}
        booking={cancelledBooking}
      />
    );

    // Verify Title and Status
    expect(screen.getByText('Booking Record & Cancellation Receipt')).toBeInTheDocument();
    expect(screen.getByText('Status: Cancelled')).toBeInTheDocument();

    // Verify cancellation audit notice banner
    expect(screen.getByText('Reservation Cancelled')).toBeInTheDocument();
    expect(
      screen.getByText(/No parking fees were collected or paid/i)
    ).toBeInTheDocument();

    // Verify CRITICAL business rule: NEVER label amount as "Total Amount Paid"
    expect(screen.queryByText('Total Amount Paid')).not.toBeInTheDocument();

    // Verify accurate amount label
    expect(screen.getByText('Estimated Booking Amount')).toBeInTheDocument();

    // Verify accurate payment status
    expect(screen.getByText('Cancelled (₹0 Collected)')).toBeInTheDocument();

    // Verify historical booking details are intact
    expect(screen.getByText('TN38AB1234')).toBeInTheDocument();
    expect(screen.getByText('TKT17274483726001')).toBeInTheDocument();
  });

  test('Rejected booking displays Rejected status and zero payment collected', () => {
    const rejectedBooking = {
      ...baseBooking,
      status: 'Rejected',
      rejectionReason: 'Slot maintenance in progress'
    };

    render(
      <ReceiptModal
        isOpen={true}
        onClose={() => {}}
        booking={rejectedBooking}
      />
    );

    expect(screen.getByText('Status: Rejected')).toBeInTheDocument();
    expect(screen.getByText('Booking Request Rejected')).toBeInTheDocument();
    expect(screen.getByText('Slot maintenance in progress')).toBeInTheDocument();
    expect(screen.queryByText('Total Amount Paid')).not.toBeInTheDocument();
    expect(screen.getByText('Rejected (₹0 Collected)')).toBeInTheDocument();
  });

  test('Pending booking displays Estimated Booking Amount and Unpaid status', () => {
    const pendingBooking = {
      ...baseBooking,
      status: 'Pending'
    };

    render(
      <ReceiptModal
        isOpen={true}
        onClose={() => {}}
        booking={pendingBooking}
      />
    );

    expect(screen.getByText('Status: Pending')).toBeInTheDocument();
    expect(screen.queryByText('Total Amount Paid')).not.toBeInTheDocument();
    expect(screen.getByText('Estimated Booking Amount')).toBeInTheDocument();
    expect(screen.getByText('Pending Approval (Unpaid)')).toBeInTheDocument();
  });

  test('Completed session displays Total Session Amount and Completed status', () => {
    const completedBooking = {
      ...baseBooking,
      status: 'Completed',
      actualDuration: 2,
      startTime: '2026-10-15T10:00:00.000Z',
      endTime: '2026-10-17T10:00:00.000Z'
    };

    render(
      <ReceiptModal
        isOpen={true}
        onClose={() => {}}
        booking={completedBooking}
      />
    );

    expect(screen.getByText('Status: Completed')).toBeInTheDocument();
    expect(screen.getByText('Official Parking Receipt & Summary')).toBeInTheDocument();
    expect(screen.getByText('Total Session Amount')).toBeInTheDocument();
    expect(screen.getByText('Session Completed')).toBeInTheDocument();
  });
});
