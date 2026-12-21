import React from 'react';
import { MessageCircle, Send, Sparkles, Bell } from 'lucide-react';

/**
 * Lightweight CSS-3D & Glassmorphic Decorative Objects
 * Respects prefers-reduced-motion automatically via index.css.
 */
export function Floating3DScene({ className = '' }) {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
      {/* 3D Lavender Sphere */}
      <div className="absolute -top-6 -left-6 w-16 h-16 rounded-full milo-3d-sphere animate-float-slow opacity-90" />

      {/* 3D Cyan Sphere */}
      <div className="absolute bottom-4 -right-4 w-12 h-12 rounded-full milo-3d-sphere-cyan animate-float-reverse opacity-90" />

      {/* Floating 3D Speech Bubble Card */}
      <div className="absolute top-6 -right-8 milo-3d-bubble rounded-2xl px-3.5 py-2.5 flex items-center gap-2 animate-float-reverse border border-white/80">
        <div className="w-7 h-7 rounded-xl bg-lavender/40 flex items-center justify-center text-ink">
          <MessageCircle className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <div className="w-16 h-2 rounded-full bg-ink/20" />
          <div className="w-10 h-1.5 rounded-full bg-ink/10" />
        </div>
      </div>

      {/* Floating 3D Paper Plane Badge */}
      <div className="absolute -bottom-3 left-4 milo-3d-cyan rounded-2xl p-2.5 animate-float-slow border border-white/80">
        <Send className="w-4 h-4 text-ink" />
      </div>

      {/* Floating 3D Notification Pill */}
      <div className="absolute top-1/2 -left-10 milo-3d-bubble rounded-full px-3 py-1.5 flex items-center gap-1.5 animate-float-slow border border-white/80">
        <Bell className="w-3.5 h-3.5 text-ink" />
        <span className="w-2 h-2 rounded-full bg-success" />
      </div>

      {/* Sparkle Accent */}
      <div className="absolute bottom-14 right-8 text-lavender animate-pulse-soft">
        <Sparkles className="w-5 h-5" />
      </div>
    </div>
  );
}
