import React from 'react';

export function ChatListSkeleton() {
  return (
    <div className="space-y-3 p-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-3 animate-pulse">
          <div className="w-11 h-11 rounded-2xl bg-muted dark:bg-darkborder shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-28 rounded-full bg-muted dark:bg-darkborder" />
            <div className="h-3 w-44 rounded-full bg-muted/70 dark:bg-darkborder/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MessagesSkeleton() {
  return (
    <div className="space-y-4 p-6">
      {[false, true, false, true].map((isMine, i) => (
        <div key={i} className={`flex ${isMine ? 'justify-end' : 'justify-start'} animate-pulse`}>
          <div
            className={`h-12 rounded-2xl ${
              isMine ? 'w-56 bg-periwinkle/60' : 'w-64 bg-muted dark:bg-darkborder'
            }`}
          />
        </div>
      ))}
    </div>
  );
}
