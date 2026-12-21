import React from 'react';
import { Link } from 'react-router-dom';

export function MiloLogo({ to = '/', size = 'md' }) {
  const sizes = {
    sm: 'w-7 h-7 text-sm',
    md: 'w-9 h-9 text-base',
    lg: 'w-11 h-11 text-lg',
  };

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${sizes[size]} rounded-2xl bg-gradient-to-br from-lavender via-periwinkle to-cyan flex items-center justify-center shadow-soft border border-white/70 transition-transform duration-200 group-hover:scale-105`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-ink" fill="none" stroke="currentColor" strokeWidth="2.3">
          <path
            d="M4 12C4 7.58 7.58 4 12 4C16.42 4 20 7.58 20 12C20 16.42 16.42 20 12 20H5.5L4 21.5V12Z"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="12" r="1.2" fill="currentColor" />
          <circle cx="14.5" cy="12" r="1.2" fill="currentColor" />
        </svg>
      </div>
      <span className="font-heading font-bold tracking-tight text-xl text-ink dark:text-white">
        MILO
      </span>
    </Link>
  );
}
