import React, { useState } from 'react';
import { X, Hash, Lock } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';

export function CreateRoomModal({ open, onClose }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const createRoom = useChatStore((s) => s.createRoom);
  const addToast = useChatStore((s) => s.addToast);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await createRoom({ name: name.trim(), description: description.trim(), isPrivate });
      addToast(`Room "${name.trim()}" created`, 'success');
      setName('');
      setDescription('');
      setIsPrivate(false);
      onClose();
    } catch (err) {
      addToast(err.message || 'Failed to create room', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
      <div className="bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-3xl max-w-md w-full p-6 shadow-float">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-bold text-xl text-ink dark:text-white">
            Create a Chat Room
          </h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1.5">
              Room Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Design Lounge"
              className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this room about?"
              className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm focus:outline-none focus:border-lavender resize-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsPrivate((v) => !v)}
            className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-colors ${
              isPrivate
                ? 'bg-periwinkle/30 border-lavender'
                : 'bg-ivory dark:bg-darkbg border-muted dark:border-darkborder'
            }`}
          >
            <div className="flex items-center gap-3">
              {isPrivate ? <Lock className="w-4 h-4 text-ink dark:text-lavender" /> : <Hash className="w-4 h-4 text-ink/60 dark:text-white/60" />}
              <div>
                <p className="text-sm font-semibold">{isPrivate ? 'Private Room' : 'Public Room'}</p>
                <p className="text-xs text-ink/60 dark:text-white/60">
                  {isPrivate ? 'Only invited members can view and join' : 'Anyone on MILO can discover and join'}
                </p>
              </div>
            </div>
            <span className={`w-10 h-6 rounded-full p-1 transition-colors ${isPrivate ? 'bg-lavender' : 'bg-muted dark:bg-darkborder'}`}>
              <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${isPrivate ? 'translate-x-4' : 'translate-x-0'}`} />
            </span>
          </button>

          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-2xl text-sm font-medium border border-muted dark:border-darkborder">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || name.trim().length < 2}
              className="px-5 py-2.5 rounded-2xl text-sm font-semibold bg-ink text-white dark:bg-lavender dark:text-ink hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
