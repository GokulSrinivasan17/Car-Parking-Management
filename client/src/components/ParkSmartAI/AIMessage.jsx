import React, { useState } from 'react';
import { Copy, Check, RotateCcw, AlertCircle } from 'lucide-react';
import SparkleIcon from './SparkleIcon';
import SafeMarkdown from './SafeMarkdown';

const formatMessageTime = (timestamp) => {
  if (!timestamp) return '';
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
};

/**
 * AIMessage Component
 * Renders user and assistant messages with safe Markdown, timestamps,
 * copy-response action, and retry button on failed assistant messages.
 */
const AIMessage = ({ message, onRetry }) => {
  const isAssistant = message.sender === 'assistant';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!message.text || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const formattedTime = formatMessageTime(message.timestamp);

  return (
    <div
      className={`parksmart-ai-message ${
        isAssistant ? 'parksmart-ai-message-assistant' : 'parksmart-ai-message-user'
      }`}
    >
      {isAssistant && (
        <div className="parksmart-ai-msg-avatar" aria-hidden="true">
          <SparkleIcon size={14} />
        </div>
      )}

      <div className={`parksmart-ai-msg-column ${isAssistant ? 'items-start' : 'items-end'}`}>
        <div
          className={
            isAssistant
              ? `parksmart-ai-bubble-assistant ${message.isError ? 'parksmart-ai-bubble-error' : ''}`
              : 'parksmart-ai-bubble-user'
          }
        >
          {isAssistant ? (
            message.isError ? (
              <div className="flex items-start gap-2">
                <AlertCircle
                  size={15}
                  className="text-rose-500 dark:text-rose-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <SafeMarkdown content={message.text} />
                </div>
              </div>
            ) : (
              <SafeMarkdown content={message.text} />
            )
          ) : (
            <span className="parksmart-ai-user-text">{message.text}</span>
          )}
        </div>

        {/* Metadata & Actions Row */}
        <div className={`parksmart-ai-msg-meta ${isAssistant ? '' : 'parksmart-ai-msg-meta-user'}`}>
          {formattedTime && <span className="parksmart-ai-timestamp">{formattedTime}</span>}

          {isAssistant && !message.isError && message.id !== 'welcome-1' && (
            <button
              type="button"
              onClick={handleCopy}
              className="parksmart-ai-meta-btn"
              aria-label={copied ? 'Copied response' : 'Copy response'}
              title={copied ? 'Copied' : 'Copy response'}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}

          {isAssistant && message.isError && message.retryText && onRetry && (
            <button
              type="button"
              onClick={() => onRetry(message.retryText, message.id)}
              className="parksmart-ai-retry-btn"
              aria-label="Retry failed message"
            >
              <RotateCcw size={12} />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIMessage;
