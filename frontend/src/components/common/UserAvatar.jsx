import React from 'react';

const AVATAR_COLORS = [
  'bg-periwinkle text-ink',
  'bg-palecyan text-ink',
  'bg-lavender/50 text-ink',
  'bg-cyan/40 text-ink',
];

export function UserAvatar({
  name = 'M',
  avatarUrl = null,
  isOnline = false,
  showPresence = false,
  size = 'md',
}) {
  const sizeClasses = {
    xs: 'w-7 h-7 text-xs',
    sm: 'w-9 h-9 text-sm',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-2xl',
  };

  const dotSizes = {
    xs: 'w-2 h-2',
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
    xl: 'w-4 h-4',
  };

  const initials = (name || 'M')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const colorIdx = (name || 'M').charCodeAt(0) % AVATAR_COLORS.length;

  return (
    <div className="relative inline-flex shrink-0">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          loading="lazy"
          className={`${sizeClasses[size]} rounded-2xl object-cover border border-muted dark:border-darkborder`}
        />
      ) : (
        <div
          className={`${sizeClasses[size]} ${AVATAR_COLORS[colorIdx]} rounded-2xl font-heading font-semibold flex items-center justify-center border border-white/60 dark:border-darkborder`}
        >
          {initials}
        </div>
      )}

      {showPresence && (
        <span
          title={isOnline ? 'Online' : 'Offline'}
          className={`absolute -bottom-0.5 -right-0.5 ${dotSizes[size]} rounded-full border-2 border-white dark:border-darkcard ${
            isOnline ? 'bg-success' : 'bg-muted dark:bg-gray-600'
          }`}
        />
      )}
    </div>
  );
}
