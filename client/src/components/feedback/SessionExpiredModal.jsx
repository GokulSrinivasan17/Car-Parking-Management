import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, LogIn } from 'lucide-react';
import Modal from '../common/Modal';
import Button from '../ui/Button';

/**
 * Friendly SessionExpiredModal shown when a 401 response invalidates an active session.
 */
const SessionExpiredModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  const handleGoToLogin = () => {
    if (onClose) onClose();
    navigate('/login');
  };

  return (
    <Modal isOpen={isOpen} onClose={handleGoToLogin} title="Session Expired" maxWidth="max-w-md" showCloseButton={false}>
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Your session has expired
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              For your security, you have been signed out. Please sign in again to continue managing your parking sessions.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" onClick={handleGoToLogin} variant="primary" size="md">
            <LogIn size={16} />
            <span>Sign In Again</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default SessionExpiredModal;
