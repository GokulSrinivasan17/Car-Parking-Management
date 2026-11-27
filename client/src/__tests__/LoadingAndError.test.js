import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BrandedLoader from '../components/feedback/BrandedLoader';
import ErrorState from '../components/feedback/ErrorState';
import EmptyState from '../components/feedback/EmptyState';
import ErrorBoundary from '../components/feedback/ErrorBoundary';
import ServerErrorPage from '../components/feedback/ServerErrorPage';
import InlineError from '../components/feedback/InlineError';
import ConfirmModal from '../components/common/ConfirmModal';
import Button from '../components/ui/Button';

const ThrowingComponent = ({ shouldThrow }) => {
  if (shouldThrow) {
    throw new Error('SENSITIVE_INTERNAL_STACK_SECRET');
  }
  return <div>Recovered Content</div>;
};

describe('Phase 4 Custom Loading & Error System', () => {
  test('BrandedLoader renders accessible status role and message', () => {
    render(<BrandedLoader message="Loading parking bays..." />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading parking bays...');
  });

  test('ErrorState triggers onRetry and disables button while retrying', () => {
    const onRetry = jest.fn();
    const { rerender } = render(
      <MemoryRouter>
        <ErrorState title="Connection failed" message="Please try again." onRetry={onRetry} retrying={false} />
      </MemoryRouter>
    );

    const retryBtn = screen.getByRole('button', { name: /Try Again/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <MemoryRouter>
        <ErrorState title="Connection failed" message="Please try again." onRetry={onRetry} retrying={true} />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /Retrying/i })).toBeDisabled();
  });

  test('EmptyState renders title and description', () => {
    render(<EmptyState title="No active passes" description="Book a slot to get started." />);
    expect(screen.getByText('No active passes')).toBeInTheDocument();
    expect(screen.getByText('Book a slot to get started.')).toBeInTheDocument();
  });

  test('ErrorBoundary catches render errors without exposing internal details and supports recovery', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const Wrapper = () => {
      const [shouldThrow, setShouldThrow] = React.useState(true);
      return (
        <ErrorBoundary onReset={() => setShouldThrow(false)}>
          <ThrowingComponent shouldThrow={shouldThrow} />
        </ErrorBoundary>
      );
    };

    render(<Wrapper />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.queryByText(/SENSITIVE_INTERNAL_STACK_SECRET/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    expect(screen.getByText('Recovered Content')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  test('Button prevents duplicate submissions when loading is true', () => {
    const handleClick = jest.fn();
    render(
      <Button loading={true} onClick={handleClick}>
        Submit
      </Button>
    );

    const btn = screen.getByRole('button', { name: /Submit/i });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(handleClick).not.toHaveBeenCalled();
  });

  test('ServerErrorPage renders 500 fallback and invokes onRetry', () => {
    const onRetry = jest.fn();
    render(
      <MemoryRouter>
        <ServerErrorPage onRetry={onRetry} />
      </MemoryRouter>
    );

    expect(screen.getByText('500')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('InlineError renders red error alert only when message is present', () => {
    const { container, rerender } = render(<InlineError message="" />);
    expect(container.firstChild).toBeNull();

    rerender(<InlineError message="Invalid credentials" />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Invalid credentials');
    expect(alert.querySelector('svg')).toBeInTheDocument();
  });

  test('ConfirmModal shows loading spinner and inline error transitions cleanly', () => {
    const onConfirm = jest.fn();
    const { rerender } = render(
      <ConfirmModal
        isOpen={true}
        onClose={() => {}}
        onConfirm={onConfirm}
        confirmText="Delete Slot"
        loading={true}
        error=""
      />
    );

    const processingBtn = screen.getByRole('button', { name: /Processing/i });
    expect(processingBtn).toBeDisabled();
    expect(processingBtn.querySelector('svg')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    rerender(
      <ConfirmModal
        isOpen={true}
        onClose={() => {}}
        onConfirm={onConfirm}
        confirmText="Delete Slot"
        loading={false}
        error="Cannot delete occupied slot"
      />
    );

    expect(screen.getByRole('button', { name: /Delete Slot/i })).not.toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot delete occupied slot');
  });
});
