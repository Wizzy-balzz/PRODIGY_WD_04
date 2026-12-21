import React, { useEffect, useState } from 'react';
import { Search, X, MessageSquarePlus } from 'lucide-react';
import { api } from '../../services/api';
import { useChatStore } from '../../store/useChatStore';
import { UserAvatar } from '../common/UserAvatar';
import { MiloMascot } from '../illustrations/MiloMascot';

export function NewChatModal({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const startDirectConversation = useChatStore((s) => s.startDirectConversation);
  const onlineUserIds = useChatStore((s) => s.onlineUserIds);
  const addToast = useChatStore((s) => s.addToast);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get('/users/search', { params: { q: query, limit: 20 } });
        if (active) setUsers(res.data.data.users);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    };
    const timer = setTimeout(load, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query]);

  if (!open) return null;

  const handleStart = async (userId) => {
    try {
      await startDirectConversation(userId);
      onClose();
    } catch (err) {
      addToast(err.message || 'Could not start conversation', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
      <div className="bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-3xl max-w-md w-full p-6 shadow-float">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-bold text-xl text-ink dark:text-white">
            Find People on MILO
          </h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 relative">
          <Search className="w-4 h-4 text-ink/40 dark:text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or @username..."
            autoFocus
            className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
          />
        </div>

        <div className="mt-4 max-h-72 overflow-y-auto space-y-2">
          {loading ? (
            <p className="text-center text-sm text-ink/50 py-6">Searching...</p>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center py-4 text-center">
              <MiloMascot variant="no-search" className="w-32 h-32" />
              <p className="text-sm font-medium text-ink/70 dark:text-white/70">No matching users found</p>
            </div>
          ) : (
            users.map((u) => {
              const isOnline = onlineUserIds.has(u.id) || u.presenceStatus === 'online';
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleStart(u.id)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-ivory dark:hover:bg-white/5 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      name={u.fullName}
                      avatarUrl={u.avatarUrl}
                      showPresence
                      isOnline={isOnline}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{u.fullName}</p>
                      <p className="text-xs font-mono text-ink/50 dark:text-white/50 truncate">
                        @{u.username}
                      </p>
                    </div>
                  </div>
                  <span className="p-2 rounded-xl bg-periwinkle/50 dark:bg-lavender/20 text-ink dark:text-lavender">
                    <MessageSquarePlus className="w-4 h-4" />
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
