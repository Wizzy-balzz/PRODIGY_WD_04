import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { MiloLogo } from '../components/common/MiloLogo';
import { MiloMascot } from '../components/illustrations/MiloMascot';
import { useAuthStore } from '../store/useAuthStore';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(identifier, password);
      navigate('/chat');
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (username) => {
    setIdentifier(username);
    setPassword('MiloDemo123!');
  };

  return (
    <div className="min-h-screen bg-ivory dark:bg-darkbg text-ink dark:text-white flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <MiloLogo to="/" />
        <Link to="/register" className="text-sm font-medium hover:underline">
          Need an account? <span className="font-semibold">Create one</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-4xl w-full grid md:grid-cols-2 gap-8 items-center bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-[2rem] p-6 sm:p-10 shadow-float">
          <div className="hidden md:flex flex-col items-center justify-center text-center p-6 rounded-3xl bg-gradient-to-br from-periwinkle/45 to-palecyan/55 dark:from-lavender/10 dark:to-cyan/10">
            <MiloMascot variant="login" className="w-56 h-56" />
            <h2 className="mt-4 font-heading font-bold text-xl">Welcome back to MILO</h2>
            <p className="mt-1 text-sm text-ink/70 dark:text-white/70">
              Your conversations are waiting right where you left them.
            </p>
          </div>

          <div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl">Sign in</h1>
            <p className="mt-1 text-sm text-ink/65 dark:text-white/65">
              Enter your email or username to continue.
            </p>

            {error && (
              <div className="mt-4 p-3 rounded-2xl bg-coral/15 border border-coral/40 text-coral text-sm font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1.5">
                  Email or Username
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="maya or maya@milo.local"
                  className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-3 text-sm focus:outline-none focus:border-lavender"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-3 pr-11 text-sm focus:outline-none focus:border-lavender"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink/50 dark:text-white/50"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity shadow-soft"
              >
                {loading ? 'Signing in...' : 'Sign In'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Local Dev Demo Quick-Fill */}
            <div className="mt-6 pt-5 border-t border-muted dark:border-darkborder">
              <p className="text-xs font-mono text-ink/55 dark:text-white/55 mb-2">
                Local Dev Demo Accounts (Password: MiloDemo123!)
              </p>
              <div className="flex flex-wrap gap-2">
                {['maya', 'arjun', 'hana', 'liam'].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => fillDemo(u)}
                    className="px-3 py-1 rounded-xl text-xs font-mono bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder hover:border-lavender transition-colors"
                  >
                    @{u}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
