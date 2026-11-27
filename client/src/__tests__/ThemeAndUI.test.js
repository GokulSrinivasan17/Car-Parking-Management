import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import SlotCard from '../components/parking/SlotCard';

const ThemeConsumer = () => {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-value">{theme}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle Theme
      </button>
    </div>
  );
};

describe('Phase 3 Design System & Accessibility', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  test('ThemeProvider toggles light/dark mode and persists to localStorage', () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(screen.getByText('Toggle Theme'));

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('parksmart_theme')).toBe('dark');
  });

  test('SlotCard displays (1st day) rate label and supports keyboard Enter activation', () => {
    const mockSelect = jest.fn();
    const slot = {
      _id: 'slot-1',
      slotNumber: 'A1-01',
      floor: 1,
      zone: 'A',
      type: 'Car',
      status: 'Available',
      basePrice: 50,
    };

    render(<SlotCard slot={slot} onSelect={mockSelect} />);

    expect(screen.getByText('(1st day)')).toBeInTheDocument();
    expect(screen.queryByText('(1st hr)')).not.toBeInTheDocument();

    const cardButton = screen.getByRole('button', { name: /Slot A1-01/i });
    fireEvent.keyDown(cardButton, { key: 'Enter' });
    expect(mockSelect).toHaveBeenCalledWith(slot);
  });
});
