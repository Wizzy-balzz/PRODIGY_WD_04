import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { MiloLogo } from '../components/common/MiloLogo';
import { MiloMascot } from '../components/illustrations/MiloMascot';
import { useAuthStore } from '../store/useAuthStore';

export default function Register() {
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();

  const updateField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/chat');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory dark:bg-darkbg text-ink dark:text-white flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <MiloLogo to="/" />
        <Link to="/login" className="text-sm font-medium hover:underline">
          Already have an account? <span className="font-semibold">Sign in</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="max-w-4xl w-full grid md:grid-cols-2 gap-8 items-center bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-[2rem] p-6 sm:p-10 shadow-float">
          <div className="hidden md:flex flex-col items-center justify-center text-center p-6 rounded-3xl bg-gradient-to-br from-palecyan/60 to-periwinkle/45 dark:from-cyan/10 dark:to-lavender/10">
            <MiloMascot variant="register" className="w-56 h-56" />
            <h2 className="mt-4 font-heading font-bold text-xl">Join the MILO space</h2>
            <p className="mt-1 text-sm text-ink/70 dark:text-white/70">
              Create your account in seconds and start real-time conversations.
            </p>
          </div>

          <div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl">Create Account</h1>
            <p className="mt-1 text-sm text-ink/65 dark:text-white/65">
              Set up your MILO identity.
            </p>

            {error && (
              <div className="mt-4 p-3 rounded-2xl bg-coral/15 border border-coral/40 text-coral text-sm font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={updateField('fullName')}
                  placeholder="Maya Lin"
                  className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={form.username}
                    onChange={updateField('username')}
                    placeholder="maya_lin"
                    className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={updateField('email')}
                    placeholder="maya@example.com"
                    className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={updateField('password')}
                    placeholder="Min 8 chars, include letter & number"
                    className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 pr-11 text-sm focus:outline-none focus:border-lavender"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label="Toggle password"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink/50 dark:text-white/50"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1">
                  Confirm Password
                </label>
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={form.confirmPassword}
                  onChange={updateField('confirmPassword')}
                  placeholder="Re-enter password"
                  className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity shadow-soft"
              >
                {loading ? 'Creating account...' : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
