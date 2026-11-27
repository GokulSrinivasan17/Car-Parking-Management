import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { motion } from 'framer-motion';
import { User, Mail, Phone, Lock, Eye, EyeOff, UserPlus, Car } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, user } = useContext(AuthContext);
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password || !formData.phone) {
      showError('Please fill out all required fields');
      return;
    }

    if (formData.password.length < 6) {
      showError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    const res = await register(formData.name, formData.email, formData.password, formData.phone);
    setLoading(false);

    if (res.success) {
      showSuccess('Account created successfully! Welcome to ParkSmart.');
      navigate('/dashboard');
    } else {
      showError(res.message || 'Registration failed. Please try again.');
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
            Create an Account
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Join ParkSmart for smart, effortless vehicle parking
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name *"
            type="text"
            name="name"
            icon={User}
            required
            placeholder="John Doe"
            value={formData.name}
            onChange={handleChange}
          />

          <Input
            label="Email Address *"
            type="email"
            name="email"
            icon={Mail}
            required
            placeholder="john@example.com"
            value={formData.email}
            onChange={handleChange}
          />

          <Input
            label="Phone Number *"
            type="tel"
            name="phone"
            icon={Phone}
            required
            placeholder="9876543210"
            value={formData.phone}
            onChange={handleChange}
          />

          <Input
            label="Create Password *"
            type={showPassword ? 'text' : 'password'}
            name="password"
            icon={Lock}
            required
            placeholder="Minimum 6 characters"
            value={formData.password}
            onChange={handleChange}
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

          <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
            <UserPlus size={17} />
            <span>{loading ? 'Creating Account...' : 'Create ParkSmart Account'}</span>
          </Button>
        </form>

        {/* Footer link */}
        <div className="mt-7 text-center text-xs text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
            Sign in here
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
