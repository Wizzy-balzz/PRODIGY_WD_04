import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  FileUp,
  Lock,
  Menu,
  MessageSquare,
  Radio,
  Sparkles,
  Users,
  X,
  Moon,
  Sun,
} from 'lucide-react';
import { MiloLogo } from '../components/common/MiloLogo';
import { MiloMascot } from '../components/illustrations/MiloMascot';
import { Floating3DScene } from '../components/illustrations/Floating3DScene';
import { useAuthStore } from '../store/useAuthStore';

const FEATURES = [
  {
    icon: MessageSquare,
    title: 'Instant Messaging',
    desc: 'Sub-second WebSocket delivery with real acknowledgements, typing indicators, and message replies.',
    accent: 'bg-periwinkle/60',
  },
  {
    icon: Lock,
    title: 'Private Conversations',
    desc: 'Protected 1-to-1 threads with strict participant authorization and persistent MySQL history.',
    accent: 'bg-palecyan/80',
  },
  {
    icon: Users,
    title: 'Group Chat Rooms',
    desc: 'Create public or private spaces for study groups, teams, and communities with role controls.',
    accent: 'bg-lavender/35',
  },
  {
    icon: Radio,
    title: 'Online Presence',
    desc: 'Live online, away, and last-seen indicators powered by server-side heartbeat tracking.',
    accent: 'bg-cyan/35',
  },
  {
    icon: FileUp,
    title: 'File Sharing',
    desc: 'Share images, PDFs, and documents securely with magic-byte validation and participant-only access.',
    accent: 'bg-periwinkle/60',
  },
  {
    icon: Bell,
    title: 'Smart Notifications',
    desc: 'Real-time unread counters, in-app notification feeds, and optional browser alerts.',
    accent: 'bg-palecyan/80',
  },
];

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const theme = useAuthStore((s) => s.theme);
  const toggleTheme = useAuthStore((s) => s.toggleTheme);

  return (
    <div className="min-h-screen bg-ivory dark:bg-darkbg text-ink dark:text-white flex flex-col">
      {/* Announcement Bar */}
      <div className="bg-gradient-to-r from-periwinkle via-palecyan to-periwinkle text-ink py-2 px-4 text-center text-xs sm:text-sm font-medium border-b border-muted/60">
        <span className="inline-flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" />
          Good conversations deserve a better place.
        </span>
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-40 bg-ivory/85 dark:bg-darkbg/85 backdrop-blur-md border-b border-muted/70 dark:border-darkborder">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <MiloLogo to="/" />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-ink/75 dark:text-white/75">
            <a href="#top" className="hover:text-ink dark:hover:text-white transition-colors">Home</a>
            <a href="#features" className="hover:text-ink dark:hover:text-white transition-colors">Features</a>
            <a href="#preview" className="hover:text-ink dark:hover:text-white transition-colors">Preview</a>
            <a href="#community" className="hover:text-ink dark:hover:text-white transition-colors">Community</a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-muted dark:border-darkborder hover:bg-muted/40 dark:hover:bg-white/10"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {isAuthenticated ? (
              <Link
                to="/chat"
                className="px-5 py-2.5 rounded-2xl text-sm font-semibold bg-ink text-white dark:bg-lavender dark:text-ink hover:opacity-90 transition-opacity"
              >
                Open Chat
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-2xl text-sm font-medium hover:bg-muted/50 dark:hover:bg-white/10 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2.5 rounded-2xl text-sm font-semibold bg-ink text-white dark:bg-lavender dark:text-ink hover:opacity-90 transition-opacity shadow-soft"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl border border-muted dark:border-darkborder"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-muted dark:border-darkborder bg-ivory dark:bg-darkbg px-4 py-4 space-y-3">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium py-1">Features</a>
            <a href="#preview" onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium py-1">Preview</a>
            <a href="#community" onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium py-1">Community</a>
            <div className="pt-2 flex flex-col gap-2">
              {isAuthenticated ? (
                <Link to="/chat" className="w-full text-center py-2.5 rounded-2xl bg-ink text-white font-semibold text-sm">
                  Open Chat
                </Link>
              ) : (
                <>
                  <Link to="/login" className="w-full text-center py-2.5 rounded-2xl border border-muted font-medium text-sm">
                    Login
                  </Link>
                  <Link to="/register" className="w-full text-center py-2.5 rounded-2xl bg-ink text-white font-semibold text-sm">
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="top" className="relative overflow-hidden py-16 sm:py-24">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-lavender/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-cyan/25 blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-darkcard border border-muted dark:border-darkborder text-xs font-mono uppercase tracking-wider shadow-soft">
              <span className="w-2 h-2 rounded-full bg-success" />
              Real-Time WebSocket Messaging
            </div>

            <h1 className="font-heading font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight">
              Your people. Your space.{' '}
              <span className="bg-gradient-to-r from-lavender via-ink to-cyan dark:from-lavender dark:via-white dark:to-cyan bg-clip-text text-transparent">
                Your conversations.
              </span>
            </h1>

            <p className="text-lg text-ink/75 dark:text-white/75 max-w-xl leading-relaxed">
              Meet, message, and stay connected. A little more human, a lot more connected.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink font-semibold text-sm hover:opacity-90 transition-all shadow-float"
              >
                Start Chatting
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white dark:bg-darkcard border border-muted dark:border-darkborder font-semibold text-sm hover:border-lavender transition-colors"
              >
                Explore MILO
              </a>
            </div>
          </div>

          {/* Hero Visual Composition */}
          <div className="relative flex items-center justify-center">
            <div className="relative w-80 h-80 sm:w-96 sm:h-96 rounded-[2.5rem] bg-gradient-to-br from-white via-periwinkle/35 to-palecyan/50 dark:from-darkcard dark:via-lavender/10 dark:to-cyan/10 border border-white/80 dark:border-darkborder shadow-float flex items-center justify-center">
              <Floating3DScene className="inset-0 absolute" />
              <MiloMascot variant="hero" className="w-64 h-64 sm:w-72 sm:h-72 relative z-10" />
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section id="features" className="py-20 border-t border-muted/60 dark:border-darkborder bg-white/50 dark:bg-darkcard/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-widest text-ink/50 dark:text-white/50">
              Built for Real Connection
            </p>
            <h2 className="mt-2 font-heading font-bold text-3xl sm:text-4xl tracking-tight">
              Everything you need for effortless conversations.
            </h2>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="group p-6 rounded-3xl bg-white dark:bg-darkcard border border-muted dark:border-darkborder shadow-soft hover:shadow-float hover:-translate-y-1 transition-all duration-200"
                >
                  <div className={`w-12 h-12 rounded-2xl ${f.accent} flex items-center justify-center text-ink mb-5 group-hover:scale-105 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading font-bold text-lg">{f.title}</h3>
                  <p className="mt-2 text-sm text-ink/70 dark:text-white/70 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Communication Preview Section */}
      <section id="preview" className="py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-mono uppercase tracking-widest text-ink/50 dark:text-white/50">
              Interface Preview
            </p>
            <h2 className="mt-2 font-heading font-bold text-3xl sm:text-4xl">
              Calm, focused, and distraction-free.
            </h2>
          </div>

          <div className="rounded-[2rem] bg-white dark:bg-darkcard border border-muted dark:border-darkborder shadow-float overflow-hidden grid md:grid-cols-12">
            {/* Mock Sidebar */}
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-muted dark:border-darkborder p-4 space-y-3 bg-ivory/60 dark:bg-darkbg/50">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="font-heading font-bold text-sm">Messages</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-periwinkle text-ink">3 online</span>
              </div>
              {[
                { name: 'Maya Lin', msg: 'Just sent the updated palette!', online: true, active: true },
                { name: 'Design Lounge', msg: 'Owen: Warm ivory looks crisp', online: true, active: false },
                { name: 'Arjun Mehta', msg: 'WebSocket heartbeat is live.', online: false, active: false },
              ].map((item) => (
                <div
                  key={item.name}
                  className={`flex items-center gap-3 p-3 rounded-2xl ${
                    item.active ? 'bg-white dark:bg-darkcard shadow-soft border border-muted dark:border-darkborder' : ''
                  }`}
                >
                  <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-periwinkle to-palecyan flex items-center justify-center font-heading font-bold text-ink text-sm">
                    {item.name[0]}
                    <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${item.online ? 'bg-success' : 'bg-muted'}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{item.name}</p>
                    <p className="text-xs text-ink/60 dark:text-white/60 truncate">{item.msg}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Mock Center Thread */}
            <div className="md:col-span-8 p-6 flex flex-col justify-between min-h-[300px]">
              <div className="space-y-4">
                <div className="flex justify-start">
                  <div className="bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder rounded-2xl rounded-bl-md px-4 py-2.5 max-w-sm">
                    <p className="text-sm">Hey! Are you ready to test the new MILO workspace?</p>
                    <span className="text-[10px] font-mono text-ink/45 dark:text-white/45">10:14 AM</span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="bg-periwinkle/85 dark:bg-lavender/25 border border-lavender/50 rounded-2xl rounded-br-md px-4 py-2.5 max-w-sm text-ink dark:text-white">
                    <p className="text-sm">Yes! Real-time delivery and read receipts feel super smooth.</p>
                    <span className="text-[10px] font-mono text-ink/50 dark:text-white/50">10:15 AM · Read</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-ink/55 dark:text-white/55">
                  <span className="w-2 h-2 rounded-full bg-lavender animate-pulse" />
                  Maya is typing...
                </div>
              </div>
              <div className="mt-6 rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-3 text-sm text-ink/45 dark:text-white/45 flex items-center justify-between">
                <span>Write a message...</span>
                <span className="px-3 py-1 rounded-xl bg-ink text-white dark:bg-lavender dark:text-ink text-xs font-semibold">
                  Send
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Community Section */}
      <section id="community" className="py-20 bg-gradient-to-br from-periwinkle/35 via-ivory to-palecyan/40 dark:from-darkcard dark:via-darkbg dark:to-darkcard border-t border-muted/60 dark:border-darkborder">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-10 items-center">
          <div className="flex justify-center">
            <MiloMascot variant="welcome" className="w-60 h-60" />
          </div>
          <div className="space-y-4">
            <h2 className="font-heading font-bold text-3xl sm:text-4xl">
              Every conversation brings people closer.
            </h2>
            <p className="text-ink/75 dark:text-white/75 leading-relaxed">
              Whether you are collaborating with classmates, catching up with close friends, or hosting a creative community room, MILO keeps your conversations fast, private, and expressive.
            </p>
            <div className="pt-2">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink font-semibold text-sm hover:opacity-90"
              >
                Join MILO Today
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-muted dark:border-darkborder py-10 px-4 sm:px-6 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <MiloLogo to="/" size="sm" />
            <span className="text-xs text-ink/60 dark:text-white/60">
              Conversations Feel Better Here.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-ink/65 dark:text-white/65">
            <a href="#features" className="hover:text-ink dark:hover:text-white">Features</a>
            <Link to="/login" className="hover:text-ink dark:hover:text-white">Login</Link>
            <Link to="/register" className="hover:text-ink dark:hover:text-white">Create Account</Link>
            <span>Privacy</span>
            <span>Terms</span>
          </div>
          <p className="text-xs font-mono text-ink/50 dark:text-white/50">
            © {new Date().getFullYear()} MILO · Prodigy InfoTech Task 04
          </p>
        </div>
      </footer>
    </div>
  );
}
