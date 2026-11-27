import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, LogIn, Car } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import InlineError from '../components/feedback/InlineError';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, user } = useContext(AuthContext);
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate(user.isAdmin ? '/admin/dashboard' : '/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!email || !password) {
      const msg = 'Please provide both email and password';
      setError(msg);
      showError(msg);
      return;
    }

    setError('');
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);

    if (res.success) {
      setError('');
      showSuccess('Welcome back to ParkSmart!');
      // Navigate based on user role handled by useEffect or explicit
    } else {
      const msg = res.message || 'Login failed. Please check credentials.';
      setError(msg);
      showError(msg);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm"
      >
        {/* Header */}
        <div className="text-center mb-8 space-y-2">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white mx-auto shadow-sm mb-3">
            <Car size={22} />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
            Welcome Back
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Sign in to access your parking passes &amp; bookings
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            name="email"
            icon={Mail}
            required
            placeholder="name@domain.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            icon={Lock}
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError('');
            }}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            }
          />

          <InlineError message={error} />

          <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
            <LogIn size={17} />
            <span>{loading ? 'Signing In...' : 'Sign In to Account'}</span>
          </Button>
        </form>

        {/* Footer link */}
        <div className="mt-7 text-center text-xs text-slate-500 dark:text-slate-400">
          Don't have an account yet?{' '}
          <Link to="/register" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
            Create an account
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
