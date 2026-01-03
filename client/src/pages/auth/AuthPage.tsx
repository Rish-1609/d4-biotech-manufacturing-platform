import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import toast from 'react-hot-toast';
import d4Logo from '../../assets/d4-logo.png';
import { motion, AnimatePresence } from 'framer-motion';

const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activePanel, setActivePanel] = useState(0);
  
  const { login, register, guestLogin } = useAuth();
  const navigate = useNavigate();

  // Background animation panels
  const panels = [
    <svg key={0} width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="none" className="absolute inset-0">
      <path d="M0,0 C150,100 350,0 500,100 C650,200 750,100 900,200 C1050,300 1200,200 1440,300 L1440,900 L0,900 Z" fill="rgba(255,255,255,0.05)" />
    </svg>,
    <svg key={1} width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="none" className="absolute inset-0">
      <path d="M0,300 C150,200 350,300 500,200 C650,100 750,200 900,100 C1050,0 1200,100 1440,0 L1440,900 L0,900 Z" fill="rgba(255,255,255,0.05)" />
    </svg>,
    <svg key={2} width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="none" className="absolute inset-0">
      <path d="M0,150 C150,250 350,150 500,250 C650,350 750,250 900,350 C1050,450 1200,350 1440,450 L1440,900 L0,900 Z" fill="rgba(255,255,255,0.05)" />
    </svg>
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActivePanel((prev) => (prev + 1) % panels.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (!isLogin && !formData.name) {
      newErrors.name = 'Name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await register(formData.email, formData.password, formData.name);
      }
      toast.success(`${isLogin ? 'Login' : 'Registration'} successful`);
      navigate('/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.error || `${isLogin ? 'Login' : 'Registration'} failed`);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    try {
      await guestLogin();
      toast.success('Welcome, Guest!');
      navigate('/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Guest login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50 overflow-hidden">
      {/* Left: Animated blue panel with logo */}
      <div className="hidden md:flex flex-col justify-center items-center w-1/2 bg-[#0a2b53] relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePanel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5 }}
            className="absolute inset-0"
          >
            {panels[activePanel]}
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 flex flex-col items-center justify-center w-full h-full p-8">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="flex flex-col items-center"
          >
            <img 
              src={d4Logo} 
              alt="D4 Logo" 
              className="w-24 h-24 rounded-lg bg-white shadow-xl mb-6 p-2 transform hover:rotate-6 transition-transform duration-300" 
            />
            <h1 className="text-3xl font-bold text-white mb-2">Welcome to D4</h1>
            <p className="text-blue-100 text-center max-w-md">
              {isLogin ? 'A Step towards automation' : 'Join thousands of businesses'}
            </p>
          </motion.div>

          <div className="mt-16 grid grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
                className="bg-white bg-opacity-10 p-4 rounded-lg backdrop-blur-sm border border-white border-opacity-10"
              >
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-white mx-auto">
                  <path d="M3 3h18v18H3z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M12 8v8m-4-4h8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </motion.div>
            ))}
          </div>

          <motion.div 
            className="absolute bottom-8 left-0 right-0 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1 }}
          >
            <p className="text-blue-200 text-sm">Efficient • Secure • Reliable</p>
          </motion.div>
        </div>
      </div>

      {/* Right: Auth card with animations */}
      <div className="flex flex-1 items-center justify-center py-12 px-4 relative">
        <div className="absolute top-4 right-4 md:hidden">
          <img src={d4Logo} alt="D4 Logo" className="w-10 h-10 rounded bg-white shadow" />
        </div>

        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 relative overflow-hidden"
        >
          {/* Decorative elements */}
          <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-blue-50 opacity-60"></div>
          <div className="absolute -bottom-16 -left-16 w-32 h-32 rounded-full bg-blue-50 opacity-40"></div>
          
          <div className="relative z-10">
            <div className="mb-8 text-center">
              <motion.h2 
                className="text-2xl font-bold text-gray-900 mb-2"
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.5 }}
              >
                {isLogin ? 'Sign in to your workspace' : 'Create your workspace account'}
              </motion.h2>
              <motion.p 
                className="text-gray-500"
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                {isLogin ? 'Enter your credentials to access your workspace.' : 'Sign up to get started.'}
              </motion.p>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              <AnimatePresence mode="wait">
                {!isLogin && (
                  <motion.div
                    key="name"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <Input
                      label="Full Name"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      error={errors.name}
                      placeholder="Enter your full name"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.div
                initial={{ x: -10, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.5 }}
              >
                <Input
                  label="Email Address"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  error={errors.email}
                  placeholder="Enter your email"
                />
              </motion.div>

              <motion.div
                initial={{ x: -10, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.4, duration: 0.5 }}
              >
                <Input
                  label="Password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  error={errors.password}
                  placeholder="Enter your password"
                />
              </motion.div>

              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.5 }}
              >
                <Button
                  type="submit"
                  className="w-full"
                  loading={loading}
                >
                  {isLogin ? 'Sign In' : 'Sign Up'}
                </Button>
              </motion.div>

              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.6, duration: 0.5 }}
              >
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={handleGuestLogin}
                  loading={loading}
                >
                  Continue as Guest
                </Button>
              </motion.div>
            </form>

            <motion.div 
              className="text-center mt-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.5 }}
            >
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-[#0a2b53] hover:text-blue-700 font-medium transition-colors duration-200"
              >
                {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
              </button>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AuthPage;
