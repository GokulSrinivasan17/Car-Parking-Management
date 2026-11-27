import React, { useState, useRef } from 'react';
import './ParkSmartAI.css';
import AITrigger from './AITrigger';
import AIChatWindow from './AIChatWindow';
import api from '../../utils/api';

const createWelcomeMessage = () => ({
  id: 'welcome-1',
  sender: 'assistant',
  text: "Hi! I'm **ParkSmart AI**, your parking-management helper.\n\nI can help you check slot availability, look up parking rates, start a booking, or answer questions about ParkSmart.",
  timestamp: Date.now(),
});

/**
 * ParkSmartAI Component
 * Provides the floating AI trigger, expandable assistant chat window,
 * retry/clear controls, and integration with the ParkSmart Express + Gemini backend.
 */
const ParkSmartAI = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => [createWelcomeMessage()]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [bookingContext, setBookingContext] = useState(null);
  const inputRef = useRef(null);
  const isSubmittingRef = useRef(false);

  const handleOpen = () => {
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleSelectQuickAction = (text) => {
    setInputValue(text);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleClearChat = () => {
    if (isLoading) return;
    setMessages([createWelcomeMessage()]);
    setBookingContext(null);
    setInputValue('');
  };

  const executeChatRequest = async (trimmedText, currentMessages) => {
    // Prepare bounded conversation history (exclude initial static welcome & error messages)
    const history = currentMessages
      .filter((m) => m.id !== 'welcome-1' && !m.isError)
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

    try {
      const { data } = await api.post('/ai/chat', {
        message: trimmedText,
        history,
        bookingContext,
      });

      const replyText = typeof data?.message === 'string' ? data.message.trim() : '';

      if (data && data.success && replyText) {
        const assistantMessage = {
          id: `ai-${Date.now()}`,
          sender: 'assistant',
          text: replyText,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMessage]);

        // Retain booking intent state across turns, or clear on resolution/cancellation
        const intent = data.bookingIntent?.intent;
        const isClearingIntent =
          ['booking_confirmed', 'booking_cancelled', 'cancellation_confirmed', 'cancellation_aborted'].includes(intent) ||
          (typeof intent === 'string' && intent.startsWith('cancellation_'));

        if (
          data.bookingIntent &&
          !isClearingIntent &&
          (intent === 'booking' ||
            intent === 'booking_pending_confirmation' ||
            data.bookingIntent.awaitingField ||
            data.bookingIntent.details)
        ) {
          setBookingContext(data.bookingIntent);
        } else if (isClearingIntent) {
          setBookingContext(null);
        }
      } else {
        const fallbackMsg = replyText || "Sorry, I didn't receive a valid response. Please try again.";
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'assistant',
            text: fallbackMsg,
            isError: true,
            retryText: trimmedText,
            timestamp: Date.now(),
          },
        ]);
      }
    } catch (err) {
      let errorMessage = "Sorry, I'm having trouble connecting right now. Please try again.";
      if (err.code === 'ECONNABORTED') {
        errorMessage = 'The request timed out. Please try again.';
      } else if (err.response?.status === 429) {
        errorMessage = err.response?.data?.message || 'Too many requests. Please wait a moment and try again.';
      } else if (err.response?.status && err.response.status < 500 && err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: errorMessage,
          isError: true,
          retryText: trimmedText,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  const handleSendMessage = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading || isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    const historySnapshot = [...messages];
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    await executeChatRequest(trimmed, historySnapshot);
  };

  const handleRetryMessage = async (retryText, failedMessageId) => {
    if (!retryText || isLoading || isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    // Remove the failed error bubble without duplicating the user message
    const cleanedMessages = messages.filter((m) => m.id !== failedMessageId);
    setMessages(cleanedMessages);
    setIsLoading(true);

    await executeChatRequest(retryText, cleanedMessages);
  };

  return (
    <>
      <AITrigger onClick={handleOpen} isOpen={isOpen} />
      <AIChatWindow
        isOpen={isOpen}
        onClose={handleClose}
        messages={messages}
        inputValue={inputValue}
        onInputChange={setInputValue}
        onSendMessage={handleSendMessage}
        onRetryMessage={handleRetryMessage}
        onClearChat={handleClearChat}
        onSelectQuickAction={handleSelectQuickAction}
        inputRef={inputRef}
        isLoading={isLoading}
      />
    </>
  );
};

export default ParkSmartAI;
