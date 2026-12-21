import React, { useRef, useState } from 'react';
import { Paperclip, Send, Smile, X, FileText, Image as ImageIcon } from 'lucide-react';
import { api } from '../../services/api';
import { wsClient } from '../../services/wsClient';
import { useChatStore } from '../../store/useChatStore';

const EMOJIS = [
  '😀', '😂', '🥰', '😎', '🤩', '🙌',
  '👍', '❤️', '✨', '🔥', '🎉', '☕',
  '💡', '🚀', '👀', '🙏', '💬', '🎧',
];

export function ChatComposer({ activeTarget, currentUser }) {
  const [text, setText] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);
  const fileInputRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  const replyingTo = useChatStore((s) => s.replyingTo);
  const setReplyingTo = useChatStore((s) => s.setReplyingTo);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const addToast = useChatStore((s) => s.addToast);

  const emitTyping = (isTyping) => {
    if (!activeTarget) return;
    wsClient.send(isTyping ? 'typing:start' : 'typing:stop', {
      conversationId: activeTarget.type === 'conversation' ? activeTarget.id : null,
      roomId: activeTarget.type === 'room' ? activeTarget.id : null,
    });
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    if (val.length <= 4000) {
      setText(val);
    }

    if (!isTypingRef.current && val.trim().length > 0) {
      isTypingRef.current = true;
      emitTyping(true);
    }
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        emitTyping(false);
      }
    }, 2000);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      addToast('File must be 10MB or smaller', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadProgress(10);
      const res = await api.post('/attachments/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
      setPendingFiles((prev) => [...prev, res.data.data.attachment]);
      setUploadProgress(null);
    } catch (err) {
      setUploadProgress(null);
      addToast(err.message || 'File upload failed', 'error');
    }
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed && pendingFiles.length === 0) return;

    if (isTypingRef.current) {
      isTypingRef.current = false;
      clearTimeout(typingTimerRef.current);
      emitTyping(false);
    }

    const hasImage = pendingFiles.some((f) => f.fileKind === 'image');
    const messageType =
      pendingFiles.length > 0 ? (hasImage ? 'image' : 'file') : 'text';

    sendMessage(
      {
        content: trimmed || (hasImage ? 'Shared an image' : 'Shared a file'),
        messageType,
        attachmentIds: pendingFiles.map((f) => f.id),
        optimisticAttachments: pendingFiles,
      },
      currentUser
    );

    setText('');
    setPendingFiles([]);
    setShowEmojis(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-muted dark:border-darkborder bg-white/80 dark:bg-darkcard/90 backdrop-blur-md px-4 py-3">
      {/* Reply Banner */}
      {replyingTo && (
        <div className="mb-2.5 flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-periwinkle/40 dark:bg-lavender/15 border border-lavender/40 text-xs">
          <div className="min-w-0">
            <span className="font-semibold text-ink dark:text-white">
              Replying to {replyingTo.sender?.fullName}:{' '}
            </span>
            <span className="text-ink/70 dark:text-white/70 truncate">
              {replyingTo.content}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            aria-label="Cancel reply"
            className="text-ink/60 hover:text-ink dark:text-white/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pending Attachments */}
      {pendingFiles.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-2">
          {pendingFiles.map((f) => (
            <div
              key={f.id}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-palecyan/70 dark:bg-cyan/15 border border-cyan/40 text-xs"
            >
              {f.fileKind === 'image' ? (
                <ImageIcon className="w-3.5 h-3.5" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span className="max-w-[140px] truncate font-medium">{f.originalName}</span>
              <button
                type="button"
                onClick={() => setPendingFiles((prev) => prev.filter((x) => x.id !== f.id))}
                aria-label="Remove attachment"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upload Progress */}
      {uploadProgress !== null && (
        <div className="mb-2.5">
          <div className="h-1.5 w-full rounded-full bg-muted dark:bg-darkborder overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-lavender to-cyan transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="relative flex items-end gap-2">
        {/* Emoji Toggle */}
        <button
          type="button"
          onClick={() => setShowEmojis((v) => !v)}
          aria-label="Insert emoji"
          className="p-2.5 rounded-2xl text-ink/60 hover:text-ink hover:bg-muted/50 dark:text-white/60 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
        >
          <Smile className="w-5 h-5" />
        </button>

        {showEmojis && (
          <div className="absolute bottom-14 left-0 z-30 bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-2xl p-3 shadow-float grid grid-cols-6 gap-1.5">
            {EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setText((prev) => prev + em)}
                className="w-8 h-8 rounded-xl hover:bg-periwinkle/40 dark:hover:bg-white/10 flex items-center justify-center text-lg transition-transform hover:scale-110"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {/* Attachment Upload */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
          onChange={handleFileSelect}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach image or document"
          className="p-2.5 rounded-2xl text-ink/60 hover:text-ink hover:bg-muted/50 dark:text-white/60 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        {/* Textarea */}
        <div className="flex-1 relative">
          <textarea
            rows={1}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
            className="w-full resize-none rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-4 py-2.5 text-sm text-ink dark:text-white placeholder:text-ink/40 dark:placeholder:text-white/40 focus:outline-none focus:border-lavender max-h-32"
          />
          {text.length > 3500 && (
            <span className="absolute right-3 bottom-1.5 text-[10px] font-mono text-ink/50">
              {text.length}/4000
            </span>
          )}
        </div>

        {/* Send Button */}
        <button
          type="button"
          onClick={handleSend}
          disabled={!text.trim() && pendingFiles.length === 0}
          aria-label="Send message"
          className="p-2.5 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink hover:opacity-90 disabled:opacity-40 transition-all shadow-soft"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
