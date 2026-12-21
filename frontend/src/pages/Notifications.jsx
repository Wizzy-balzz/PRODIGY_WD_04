import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCheck } from 'lucide-react';
import { MiloLogo } from '../components/common/MiloLogo';
import { MiloMascot } from '../components/illustrations/MiloMascot';
import { useChatStore } from '../store/useChatStore';

export default function Notifications() {
  const notifications = useChatStore((s) => s.notifications);
  const loadSidebarData = useChatStore((s) => s.loadSidebarData);
  const markNotificationRead = useChatStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useChatStore((s) => s.markAllNotificationsRead);
  const selectTarget = useChatStore((s) => s.selectTarget);
  const navigate = useNavigate();

  useEffect(() => {
    loadSidebarData().catch(() => {});
  }, [loadSidebarData]);

  const handleOpen = async (n) => {
    if (!n.isRead) {
      await markNotificationRead(n.id);
    }
    if (n.referenceType === 'conversation' || n.referenceType === 'room') {
      await selectTarget(n.referenceType, n.referenceId);
      navigate('/chat');
    }
  };

  return (
    <div className="min-h-screen bg-ivory dark:bg-darkbg text-ink dark:text-white">
      <header className="h-16 border-b border-muted dark:border-darkborder bg-white/80 dark:bg-darkcard/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/chat" className="p-2 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <MiloLogo to="/chat" size="sm" />
          </div>
          {notifications.length > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-periwinkle/60 dark:bg-lavender/20 text-xs font-semibold"
            >
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </button>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="font-heading font-bold text-3xl">Notifications</h1>

        {notifications.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center">
            <MiloMascot variant="no-notifications" className="w-48 h-48" />
            <p className="mt-3 font-medium text-ink/70 dark:text-white/70">
              You are all caught up!
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => handleOpen(n)}
                className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                  n.isRead
                    ? 'bg-white/60 dark:bg-darkcard/60 border-muted dark:border-darkborder'
                    : 'bg-white dark:bg-darkcard border-lavender shadow-soft'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm">{n.title}</p>
                  {!n.isRead && <span className="w-2.5 h-2.5 rounded-full bg-lavender" />}
                </div>
                <p className="mt-1 text-xs text-ink/70 dark:text-white/70">{n.body}</p>
                <p className="mt-2 text-[10px] font-mono text-ink/45 dark:text-white/45">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
