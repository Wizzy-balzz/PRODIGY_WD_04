import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { MiloLogo } from '../components/common/MiloLogo';
import { UserAvatar } from '../components/common/UserAvatar';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';

export default function Profile() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const addToast = useChatStore((s) => s.addToast);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [statusText, setStatusText] = useState(user?.statusText || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ fullName, statusText, bio });
      addToast('Profile updated', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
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

      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-[2rem] p-6 sm:p-8 shadow-soft">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-muted dark:border-darkborder">
            <UserAvatar
              name={user?.fullName}
              avatarUrl={user?.avatarUrl}
              showPresence
              isOnline
              size="xl"
            />
            <div>
              <h1 className="font-heading font-bold text-2xl">{user?.fullName}</h1>
              <p className="text-sm font-mono text-ink/60 dark:text-white/60">
                @{user?.username} · {user?.email}
              </p>
              <span className="inline-block mt-2 px-3 py-1 rounded-full bg-success/15 text-success text-xs font-mono">
                Online
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1.5">
                Status Line
              </label>
              <input
                type="text"
                maxLength={120}
                value={statusText}
                onChange={(e) => setStatusText(e.target.value)}
                className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1.5">
                Bio
              </label>
              <textarea
                rows={4}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender resize-none"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink text-sm font-semibold hover:opacity-90 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
