import React from 'react';
import { Loader2 } from 'lucide-react';

const MAX_MESSAGE_LENGTH = 1000;

/**
 * AIInput Component
 * Text input area with send button, Enter to send, Shift+Enter for new line,
 * and character limit matching backend validation.
 */
const AIInput = ({ value, onChange, onSubmit, inputRef, isLoading = false }) => {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && value && value.trim()) {
        onSubmit();
      }
    }
  };

  const charCount = value ? value.length : 0;
  const isSubmitDisabled = isLoading || !value || !value.trim();

  return (
    <footer className="parksmart-ai-footer">
      <form
        className="parksmart-ai-input-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isSubmitDisabled) {
            onSubmit();
          }
        }}
      >
        <textarea
          ref={inputRef}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about slots, rates, or bookings..."
          className="parksmart-ai-input"
          aria-label="Ask ParkSmart AI"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isSubmitDisabled}
          className="parksmart-ai-send-btn"
          aria-label={isLoading ? 'Sending message' : 'Send message'}
          title={isLoading ? 'Sending...' : 'Send message'}
        >
          {isLoading ? (
            <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          )}
        </button>
      </form>
      {charCount > 800 && (
        <div className="parksmart-ai-char-count" aria-live="polite">
          {charCount}/{MAX_MESSAGE_LENGTH}
        </div>
      )}
    </footer>
  );
};

export default AIInput;
