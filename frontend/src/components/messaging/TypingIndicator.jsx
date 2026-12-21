import React from 'react';

export function TypingIndicator({ typingUsers }) {
  if (!typingUsers || typingUsers.length === 0) return null;

  const names = typingUsers.map((u) => u.fullName).slice(0, 2);
  const label =
    typingUsers.length === 1
      ? `${names[0]} is typing`
      : typingUsers.length === 2
      ? `${names[0]} and ${names[1]} are typing`
      : `${names[0]} and ${typingUsers.length - 1} others are typing`;

  return (
    <div className="px-5 py-1.5 flex items-center gap-2 text-xs text-ink/60 dark:text-white/60">
      <div className="flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-lavender animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-cyan animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-lavender animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <span>{label}...</span>
    </div>
  );
}
