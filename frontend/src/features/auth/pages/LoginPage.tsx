import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { useSettingsContext } from '@/features/settings/context/SettingsContext';

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // First-run setup state
  const [adminName, setAdminName] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const { login, createInitialAdmin, isAuthenticated, needsFirstRunSetup } = useAuth();
  const { settings } = useSettingsContext();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error('Please enter username and password.');
      return;
    }

    try {
      setSubmitting(true);
      await login(username, password);
      toast.success('Welcome back!');
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      toast.error('Authentication Error', { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitialSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminName.trim()) {
      toast.error('Full Name is required');
      return;
    }
    if (!adminUsername.trim() || adminUsername.trim().length < 3) {
      toast.error('Username must be at least 3 characters');
      return;
    }
    if (!adminPassword || adminPassword.length < 8) {
      toast.error('Password must be at least 8 characters long');
      return;
    }
    if (adminPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      setSubmitting(true);
      await createInitialAdmin({
        name: adminName.trim(),
        username: adminUsername.trim(),
        password: adminPassword,
      });
      toast.success('Administrator Account Created!');
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Setup failed';
      toast.error('Setup Error', { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const shopTitle = settings.shopName || 'Tailor Shop';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-900 flex items-center justify-center p-6 transition-colors duration-200">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative w-full max-w-[960px] min-h-[580px] rounded-2xl overflow-hidden shadow-2xl shadow-slate-300/40 dark:shadow-black/60 flex flex-col md:flex-row bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700"
      >
        {/* ── LEFT PANEL ── */}
        <div
          className="hidden md:flex flex-col justify-between w-[44%] flex-shrink-0 p-10 relative overflow-hidden"
          style={{
            background: 'linear-gradient(145deg, #0D3791 0%, #1a4faa 50%, #0a2660 100%)',
          }}
        >
          {/* Subtle grid overlay */}
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />

          {/* Decorative circles */}
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white opacity-5" />
          <div className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-white opacity-5" />

          {/* Top: Shop name */}
          <div className="relative z-10">
            <p className="text-white text-xl font-bold tracking-tight">{shopTitle}</p>
            <p className="text-blue-200 text-sm mt-0.5 opacity-80">Management System</p>
          </div>

          {/* Middle: Features */}
          <div className="relative z-10 flex-1 flex flex-col justify-center py-8">
            <div className="space-y-3">
              {['Manage customers & measurements', 'Track orders & worker assignments', '100% Offline & Secure'].map((text, i) => (
                <motion.div
                  key={text}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-300 flex-shrink-0" />
                  <p className="text-blue-100 text-sm">{text}</p>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-10"
            >
              <h2 className="text-white text-3xl font-bold leading-tight">
                Your shop,<br />professionally managed.
              </h2>
            </motion.div>
          </div>

          {/* Bottom: Version badge */}
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 text-blue-200 text-xs font-medium border border-white/10">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              v1.0 — Offline Desktop Edition
            </span>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="flex-1 bg-white dark:bg-slate-800 flex flex-col justify-center px-10 py-12">
          <div className="w-full max-w-[360px] mx-auto">
            {needsFirstRunSetup ? (
              /* FIRST-RUN ADMIN CREATION FORM */
              <div className="space-y-4">
                <div className="mb-6">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 rounded-lg text-xs font-semibold mb-2">
                    <ShieldCheck size={14} /> INITIAL SYSTEM SETUP
                  </div>
                  <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                    Create User Account
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Set up your user account to manage your tailor shop.
                  </p>
                </div>

                <form onSubmit={handleInitialSetupSubmit} className="space-y-3.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1 font-sans">Full Name *</label>
                    <input
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Enter full name"
                      className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791]"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1 font-sans">Username *</label>
                    <input
                      type="text"
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value)}
                      placeholder="Enter username"
                      className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791]"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1 font-sans">Password (min 8 chars) *</label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791]"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1 font-sans">Confirm Password *</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791]"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 bg-[#0D3791] dark:bg-blue-600 hover:bg-[#0a2a6e] text-white rounded-xl font-bold text-xs shadow-sm transition-all disabled:opacity-50 mt-2 cursor-pointer"
                  >
                    {submitting ? 'Creating User...' : 'Create Account & Launch'}
                  </button>
                </form>
              </div>
            ) : (
              /* STANDARD LOGIN FORM */
              <div>
                <div className="mb-6">
                  <h1 className="text-2xl font-bold text-[#0D3791] dark:text-blue-400 tracking-tight">
                    Sign in
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Enter your credentials to access your workspace
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1 font-sans">Username</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <User size={15} />
                      </div>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter username"
                        className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791]"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1 font-sans">Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Lock size={15} />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl pl-9 pr-9 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 bg-[#0D3791] dark:bg-blue-600 hover:bg-[#0a2a6e] text-white rounded-xl font-bold text-xs shadow-sm transition-all disabled:opacity-50 mt-2 cursor-pointer"
                  >
                    {submitting ? 'Authenticating...' : 'Sign In'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
