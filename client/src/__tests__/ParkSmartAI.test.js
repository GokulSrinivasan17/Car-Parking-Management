import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SafeMarkdown from '../components/ParkSmartAI/SafeMarkdown';
import ParkSmartAI from '../components/ParkSmartAI/ParkSmartAI';
import api from '../utils/api';

jest.mock('../utils/api', () => ({
  post: jest.fn(),
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
}));

describe('Phase 5 ParkSmart AI — Markdown, UX, Reliability & Security', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
  });

  test('SafeMarkdown renders headings, lists, links, inline code, and code blocks safely', () => {
    const md = [
      '# Parking Rates',
      '',
      'Use **ParkSmart** to book `A1-01`.',
      '',
      '- Car: ₹50 base',
      '- Bike: ₹20 base',
      '',
      '1. Pick a slot',
      '2. Confirm booking',
      '',
      '[Book Now](/booking)',
      '',
      '```json',
      '{"slot":"A1-01"}',
      '```',
    ].join('\n');

    render(<SafeMarkdown content={md} />);

    expect(screen.getByText('Parking Rates').tagName).toBe('H3');
    expect(screen.getByText('ParkSmart').tagName).toBe('STRONG');
    expect(screen.getByText('A1-01').tagName).toBe('CODE');
    expect(screen.getByText('Car: ₹50 base')).toBeInTheDocument();
    expect(screen.getByText('Pick a slot')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Book Now' });
    expect(link).toHaveAttribute('href', '/booking');
    expect(screen.getByText('{"slot":"A1-01"}')).toBeInTheDocument();
  });

  test('SafeMarkdown blocks javascript: URLs and renders raw HTML tags as plain text', () => {
    const malicious = '[Click me](javascript:alert(1)) <script>alert("xss")</script>';
    const { container } = render(<SafeMarkdown content={malicious} />);

    expect(screen.queryByRole('link', { name: 'Click me' })).not.toBeInTheDocument();
    expect(screen.getByText(/Click me/)).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText(/<script>alert\("xss"\)<\/script>/)).toBeInTheDocument();
  });

  test('Handles successful response, copy button, and Clear Chat confirmation', async () => {
    api.post.mockResolvedValueOnce({
      data: { success: true, message: 'Car parking is **₹50** for the first day.' },
    });

    render(<ParkSmartAI />);
    fireEvent.click(screen.getByRole('button', { name: /Open ParkSmart AI/i }));

    const input = screen.getByLabelText('Ask ParkSmart AI');
    fireEvent.change(input, { target: { value: 'What are the car rates?' } });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => {
      expect(screen.getByText(/for the first day/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Copy response/i })).toBeInTheDocument();

    // Clear Chat with ConfirmModal
    fireEvent.click(screen.getByRole('button', { name: /Clear chat history/i }));
    expect(screen.getByText('Clear Chat History')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Clear Chat$/i }));

    expect(screen.queryByText('What are the car rates?')).not.toBeInTheDocument();
    expect(screen.getByText(/Suggested prompts/i)).toBeInTheDocument();
  });

  test('Handles failed request, preserves user message, and retries without duplicating user message', async () => {
    api.post
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({ data: { success: true, message: 'Recovered AI answer.' } });

    render(<ParkSmartAI />);
    fireEvent.click(screen.getByRole('button', { name: /Open ParkSmart AI/i }));

    const input = screen.getByLabelText('Ask ParkSmart AI');
    fireEvent.change(input, { target: { value: 'Check slot status' } });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Retry failed message/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Retry failed message/i }));

    await waitFor(() => {
      expect(screen.getByText('Recovered AI answer.')).toBeInTheDocument();
    });

    // User message should appear exactly once
    expect(screen.getAllByText('Check slot status')).toHaveLength(1);
    expect(api.post).toHaveBeenCalledTimes(2);
  });

  test('Prevents duplicate submissions while loading and handles empty API responses safely', async () => {
    let resolvePending;
    api.post.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePending = resolve;
        })
    );

    render(<ParkSmartAI />);
    fireEvent.click(screen.getByRole('button', { name: /Open ParkSmart AI/i }));

    const input = screen.getByLabelText('Ask ParkSmart AI');
    fireEvent.change(input, { target: { value: 'First message' } });

    const sendBtn = screen.getByRole('button', { name: /Send message/i });
    fireEvent.click(sendBtn);
    fireEvent.click(sendBtn);

    expect(api.post).toHaveBeenCalledTimes(1);

    // Resolve with empty message
    resolvePending({ data: { success: true, message: '   ' } });

    await waitFor(() => {
      expect(screen.getByText(/didn't receive a valid response/i)).toBeInTheDocument();
    });
  });
});
