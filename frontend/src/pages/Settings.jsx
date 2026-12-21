import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bell, CheckCheck, Moon, Sun, Volume2 } from 'lucide-react';
import { MiloLogo } from '../components/common/MiloLogo';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';

export default function Settings() {
  const user = useAuthStore((s) => s.user);
  const theme = useAuthStore((s) => s.theme);
  const toggleTheme = useAuthStore((s) => s.toggleTheme);
  const updateSettings = useAuthStore((s) => s.updateSettings);
  const addToast = useChatStore((s) => s.addToast);

  const settings = user?.settings || {
    browserNotifications: false,
    soundEnabled: true,
    showReadReceipts: true,
  };

  const handleToggleBrowserNotif = async () => {
    const next = !settings.browserNotifications;
    if (next && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        addToast('Browser notification permission was not granted', 'error');
        return;
      }
    }
    await updateSettings({ browserNotifications: next });
    addToast('Notification preference saved', 'success');
  };

  return (
    <div className="min-h-screen bg-ivory dark:bg-darkbg text-ink dark:text-white">
      <header className="h-16 border-b border-muted dark:border-darkborder bg-white/80 dark:bg-darkcard/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 h-full flex items-center gap-4">
          <Link to="/chat" className="p-2 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <MiloLogo to="/chat" size="sm" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div>
          <h1 className="font-heading font-bold text-3xl">Settings</h1>
          <p className="text-sm text-ink/65 dark:text-white/65 mt-1">
            Customize your MILO appearance, notifications, and privacy.
          </p>
        </div>

        <div className="bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-[2rem] divide-y divide-muted dark:divide-darkborder shadow-soft">
          {/* Theme */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-periwinkle/60 flex items-center justify-center text-ink">
                {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </div>
              <div>
                <p className="font-semibold text-sm">Appearance Theme</p>
                <p className="text-xs text-ink/60 dark:text-white/60">
                  Switch between Warm Ivory light mode and Deep Ink dark mode
                </p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className="px-4 py-2 rounded-xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder text-xs font-semibold"
            >
              {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </button>
          </div>

          {/* Browser Notifications */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-palecyan flex items-center justify-center text-ink">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm">Browser Notifications</p>
                <p className="text-xs text-ink/60 dark:text-white/60">
                  Show desktop alerts when new messages arrive (requires permission)
                </p>
              </div>
            </div>
            <button
              onClick={handleToggleBrowserNotif}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                settings.browserNotifications
                  ? 'bg-success/20 text-success'
                  : 'bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder'
              }`}
            >
              {settings.browserNotifications ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          {/* Sound */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-periwinkle/60 flex items-center justify-center text-ink">
                <Volume2 className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm">Message Sounds</p>
                <p className="text-xs text-ink/60 dark:text-white/60">
                  Play subtle audio feedback for incoming messages
                </p>
              </div>
            </div>
            <button
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                settings.soundEnabled
                  ? 'bg-success/20 text-success'
                  : 'bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder'
              }`}
            >
              {settings.soundEnabled ? 'On' : 'Off'}
            </button>
          </div>

          {/* Read Receipts */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-palecyan flex items-center justify-center text-ink">
                <CheckCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm">Read Receipts</p>
                <p className="text-xs text-ink/60 dark:text-white/60">
                  Let others know when you have read their messages
                </p>
              </div>
            </div>
            <button
              onClick={() => updateSettings({ showReadReceipts: !settings.showReadReceipts })}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                settings.showReadReceipts
                  ? 'bg-success/20 text-success'
                  : 'bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder'
              }`}
            >
              {settings.showReadReceipts ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
