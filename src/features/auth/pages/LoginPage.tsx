import { useState, useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { loginSchema } from '../schemas/loginSchema';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';

interface LoginFormValues {
  username: string;
  password: string;
  rememberMe: boolean;
}

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema) as never,
    defaultValues: { username: '', password: '', rememberMe: false },
  });

  const onSubmit: SubmitHandler<LoginFormValues> = async (data) => {
    await new Promise((r) => setTimeout(r, 700));
    const success = login(data.username, data.password, data.rememberMe);
    if (success) {
      toast.success('Welcome back, Admin!');
      navigate('/dashboard', { replace: true });
    } else {
      toast.error('Invalid credentials', {
        description: 'Please check your username and password.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative w-full max-w-[960px] min-h-[580px] rounded-2xl overflow-hidden shadow-2xl shadow-slate-300/40 flex flex-col md:flex-row"
      >
        {/* ── LEFT PANEL ── hidden on small screens */}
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

          {/* Top: Shop name text only (no logo) */}
          <div className="relative z-10">
            <p className="text-white text-xl font-bold tracking-tight">Tailor Pro</p>
            <p className="text-blue-200 text-sm mt-0.5 opacity-80">Management System</p>
          </div>

          {/* Middle: Tagline */}
          <div className="relative z-10 flex-1 flex flex-col justify-center py-8">
            <div className="space-y-3">
              {['Manage customers effortlessly', 'Track orders end-to-end', 'Grow your tailor business'].map((text, i) => (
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
              v1.0 — Module 1
            </span>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="flex-1 bg-white flex flex-col justify-center px-10 py-12">
          <div className="w-full max-w-[360px] mx-auto">
            {/* Heading */}
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-[#0D3791] tracking-tight">
                Sign in
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Enter your credentials to access your workspace
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <Input
                id="username"
                label="Username"
                placeholder="e.g. admin"
                autoComplete="username"
                error={errors.username?.message}
                leftIcon={<User size={15} />}
                {...register('username')}
              />

              <Input
                id="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                autoComplete="current-password"
                error={errors.password?.message}
                leftIcon={<Lock size={15} />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
                {...register('password')}
              />

              {/* Remember Me row */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    id="rememberMe"
                    type="checkbox"
                    className="w-4 h-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                    {...register('rememberMe')}
                  />
                  <span className="text-sm text-slate-500">Remember me</span>
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className="w-full !bg-[#0D3791] hover:!bg-[#0a2a6e] !shadow-none mt-2"
              >
                Sign In
              </Button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-6">
              <div className="flex-1 h-px bg-slate-100" />
              <span className="text-xs text-slate-300 font-medium">demo credentials</span>
              <div className="flex-1 h-px bg-slate-100" />
            </div>

            {/* Credential hint */}
            <div className="flex items-center justify-center gap-6 text-sm">
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-0.5">Username</p>
                <code className="text-[#0D3791] font-semibold text-sm">admin</code>
              </div>
              <div className="w-px h-8 bg-slate-100" />
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-0.5">Password</p>
                <code className="text-[#0D3791] font-semibold text-sm">admin123</code>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
