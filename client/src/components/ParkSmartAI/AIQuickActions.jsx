import React from 'react';
import { Car, IndianRupee, CalendarCheck, HelpCircle } from 'lucide-react';

/**
 * AIQuickActions Component
 * Renders helpful ParkSmart-specific suggested prompts for the welcome state.
 */
const SUGGESTED_PROMPTS = [
  {
    icon: Car,
    label: 'Check available parking slots',
    prompt: 'Check available car parking slots right now.',
  },
  {
    icon: IndianRupee,
    label: 'What are the parking rates?',
    prompt: 'What are the parking rates for cars and bikes?',
  },
  {
    icon: CalendarCheck,
    label: 'Book a parking slot',
    prompt: 'I want to book a parking slot.',
  },
  {
    icon: HelpCircle,
    label: 'How do checkout & receipts work?',
    prompt: 'How do checkout, billing, and receipts work in ParkSmart?',
  },
];

const AIQuickActions = ({ onSelectAction }) => {
  return (
    <div className="parksmart-ai-quick-actions" role="group" aria-label="Suggested parking prompts">
      <div className="parksmart-ai-quick-label">Suggested prompts</div>
      {SUGGESTED_PROMPTS.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            className="parksmart-ai-action-btn"
            onClick={() => onSelectAction(item.prompt)}
            aria-label={item.label}
          >
            <Icon size={14} className="parksmart-ai-action-icon" aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default AIQuickActions;
