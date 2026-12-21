import React, { useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  FileText,
  Download,
  Reply,
  RotateCcw,
  SmilePlus,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { UserAvatar } from '../common/UserAvatar';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '✨', '🎉', '👀'];

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MessageBubble({
  message,
  isMine,
  showSenderName,
  onReply,
  onDelete,
  onReact,
  onRetry,
  onCopy,
}) {
  const [showReactionBar, setShowReactionBar] = useState(false);

  return (
    <div
      className={`group flex items-end gap-2.5 ${isMine ? 'justify-end' : 'justify-start'}`}
    >
      {!isMine && (
        <UserAvatar
          name={message.sender?.fullName}
          avatarUrl={message.sender?.avatarUrl}
          size="xs"
        />
      )}

      <div className={`max-w-[78%] sm:max-w-[68%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
        {showSenderName && !isMine && (
          <span className="text-xs font-medium text-ink/60 dark:text-white/60 mb-1 ml-1">
            {message.sender?.fullName}
          </span>
        )}

        <div className="relative flex items-center gap-1.5">
          {/* Action buttons on hover (left side for mine) */}
          {isMine && !message.isDeleted && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowReactionBar((v) => !v)}
                title="React"
                className="p-1.5 rounded-xl hover:bg-muted/60 dark:hover:bg-white/10 text-ink/60 dark:text-white/60"
              >
                <SmilePlus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onReply(message)}
                title="Reply"
                className="p-1.5 rounded-xl hover:bg-muted/60 dark:hover:bg-white/10 text-ink/60 dark:text-white/60"
              >
                <Reply className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onCopy(message.content)}
                title="Copy"
                className="p-1.5 rounded-xl hover:bg-muted/60 dark:hover:bg-white/10 text-ink/60 dark:text-white/60"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              {!message.isOptimistic && (
                <button
                  type="button"
                  onClick={() => onDelete(message.id)}
                  title="Delete"
                  className="p-1.5 rounded-xl hover:bg-coral/15 text-ink/60 hover:text-coral dark:text-white/60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Bubble */}
          <div
            className={`rounded-2xl px-4 py-2.5 shadow-sm border ${
              message.isDeleted
                ? 'bg-muted/40 dark:bg-darkcard/60 border-muted dark:border-darkborder italic text-ink/50 dark:text-white/50'
                : isMine
                ? 'bg-periwinkle/85 dark:bg-lavender/25 border-lavender/50 dark:border-lavender/30 text-ink dark:text-white rounded-br-md'
                : 'bg-white dark:bg-darkcard border-muted dark:border-darkborder text-ink dark:text-white rounded-bl-md'
            }`}
          >
            {/* Reply Preview */}
            {message.replyTo && !message.isDeleted && (
              <div className="mb-2 pl-2.5 border-l-2 border-lavender text-xs bg-ivory/70 dark:bg-white/5 rounded-r-lg py-1 pr-2">
                <p className="font-semibold text-ink/80 dark:text-white/80">
                  {message.replyTo.senderName}
                </p>
                <p className="truncate text-ink/60 dark:text-white/60 max-w-xs">
                  {message.replyTo.content}
                </p>
              </div>
            )}

            {/* Attachments */}
            {!message.isDeleted && message.attachments?.length > 0 && (
              <div className="space-y-2 mb-2">
                {message.attachments.map((att) =>
                  att.fileKind === 'image' ? (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl overflow-hidden border border-muted dark:border-darkborder max-w-xs"
                    >
                      <img
                        src={att.url}
                        alt={att.originalName}
                        loading="lazy"
                        className="max-h-60 w-full object-cover"
                      />
                    </a>
                  ) : (
                    <a
                      key={att.id}
                      href={att.url}
                      download={att.originalName}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder hover:border-lavender transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-palecyan dark:bg-cyan/20 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-ink dark:text-cyan" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{att.originalName}</p>
                        <p className="text-[11px] font-mono text-ink/50 dark:text-white/50">
                          {formatBytes(att.fileSize)}
                        </p>
                      </div>
                      <Download className="w-4 h-4 text-ink/50 dark:text-white/50 shrink-0" />
                    </a>
                  )
                )}
              </div>
            )}

            {/* Text Content */}
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
              {message.content}
            </p>

            {/* Footer: Timestamp & Receipts */}
            <div className="mt-1 flex items-center justify-end gap-1.5">
              <span className="text-[10px] font-mono text-ink/50 dark:text-white/50">
                {formatTime(message.createdAt)}
              </span>
              {isMine && !message.isDeleted && (
                <span className="inline-flex items-center">
                  {message.deliveryStatus === 'sending' && (
                    <span className="w-2.5 h-2.5 rounded-full border border-ink/40 border-t-transparent animate-spin" />
                  )}
                  {message.deliveryStatus === 'sent' && (
                    <Check className="w-3.5 h-3.5 text-ink/45 dark:text-white/45" />
                  )}
                  {message.deliveryStatus === 'delivered' && (
                    <CheckCheck className="w-3.5 h-3.5 text-ink/50 dark:text-white/50" />
                  )}
                  {message.deliveryStatus === 'read' && (
                    <CheckCheck className="w-3.5 h-3.5 text-sky-600 dark:text-cyan" />
                  )}
                  {message.deliveryStatus === 'failed' && (
                    <button
                      type="button"
                      onClick={() => onRetry(message)}
                      className="inline-flex items-center gap-1 text-[11px] text-coral font-medium hover:underline"
                    >
                      <AlertCircle className="w-3 h-3" />
                      <RotateCcw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Action buttons on hover (right side for incoming) */}
          {!isMine && !message.isDeleted && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowReactionBar((v) => !v)}
                title="React"
                className="p-1.5 rounded-xl hover:bg-muted/60 dark:hover:bg-white/10 text-ink/60 dark:text-white/60"
              >
                <SmilePlus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onReply(message)}
                title="Reply"
                className="p-1.5 rounded-xl hover:bg-muted/60 dark:hover:bg-white/10 text-ink/60 dark:text-white/60"
              >
                <Reply className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onCopy(message.content)}
                title="Copy"
                className="p-1.5 rounded-xl hover:bg-muted/60 dark:hover:bg-white/10 text-ink/60 dark:text-white/60"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Quick Emoji Reaction Picker */}
          {showReactionBar && (
            <div
              className={`absolute -top-10 ${
                isMine ? 'right-0' : 'left-0'
              } z-20 flex items-center gap-1 bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-full px-2 py-1 shadow-float`}
            >
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onReact(message.id, emoji);
                    setShowReactionBar(false);
                  }}
                  className="hover:scale-125 transition-transform px-1 text-sm"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Existing Reactions */}
        {message.reactions?.length > 0 && !message.isDeleted && (
          <div className="mt-1 flex flex-wrap gap-1 px-1">
            {message.reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                onClick={() => onReact(message.id, r.emoji)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${
                  r.reactedByMe
                    ? 'bg-periwinkle/70 dark:bg-lavender/30 border-lavender text-ink dark:text-white'
                    : 'bg-white dark:bg-darkcard border-muted dark:border-darkborder text-ink/75 dark:text-white/75'
                }`}
              >
                <span>{r.emoji}</span>
                <span className="font-mono text-[11px]">{r.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
