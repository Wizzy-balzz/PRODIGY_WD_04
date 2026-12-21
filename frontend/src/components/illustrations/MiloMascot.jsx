import React from 'react';

/**
 * Original MILO Mascot Character
 * Clean black-and-white ink line art (#24232B) with soft pastel lavender & cyan highlights.
 * Variants:
 *  - hero
 *  - login
 *  - register
 *  - empty-conversations
 *  - no-search
 *  - no-notifications
 *  - offline
 *  - delivered
 *  - welcome
 *  - error
 */
export function MiloMascot({ variant = 'hero', className = 'w-64 h-64', label }) {
  const isSadOrOffline = variant === 'offline' || variant === 'error';
  const isCurious = variant === 'no-search';
  const isWink = variant === 'delivered' || variant === 'welcome';

  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={label || `Milo mascot illustration (${variant})`}
    >
      <defs>
        <linearGradient id="miloGlow" x1="20" y1="20" x2="240" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D9D5FC" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#DDF7F7" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id="miloHoodie" x1="80" y1="150" x2="180" y2="235" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D9D5FC" />
        </linearGradient>
      </defs>

      {/* Soft pastel backdrop aura */}
      <circle cx="130" cy="136" r="94" fill="url(#miloGlow)" />
      <circle cx="195" cy="70" r="14" fill="#8DE2EB" fillOpacity="0.45" />
      <circle cx="58" cy="186" r="10" fill="#B8AEF4" fillOpacity="0.45" />

      {/* Variant-specific background props */}
      {variant === 'hero' && (
        <g>
          <rect x="176" y="42" width="54" height="32" rx="14" fill="#FFFFFF" stroke="#24232B" strokeWidth="2.5" />
          <circle cx="192" cy="58" r="3" fill="#B8AEF4" />
          <circle cx="203" cy="58" r="3" fill="#8DE2EB" />
          <circle cx="214" cy="58" r="3" fill="#B8AEF4" />
          <path d="M188 74L180 84L198 74" fill="#FFFFFF" stroke="#24232B" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      )}

      {variant === 'delivered' && (
        <g>
          <path
            d="M188 52L232 38L206 78L198 62L188 52Z"
            fill="#8DE2EB"
            stroke="#24232B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M198 62L232 38" stroke="#24232B" strokeWidth="2" />
          <path d="M168 86C174 80 180 74 186 70" stroke="#B8AEF4" strokeWidth="2.5" strokeDasharray="4 4" strokeLinecap="round" />
        </g>
      )}

      {variant === 'no-notifications' && (
        <g>
          <path
            d="M198 54C198 46 204 40 212 40C220 40 226 46 226 54V66L232 72H192L198 66V54Z"
            fill="#D9D5FC"
            stroke="#24232B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="212" cy="76" r="3.5" fill="#24232B" />
          <path d="M234 42L240 36M190 42L184 36" stroke="#8DE2EB" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {variant === 'welcome' && (
        <g>
          <path d="M52 56L55 64L63 67L55 70L52 78L49 70L41 67L49 64L52 56Z" fill="#B8AEF4" stroke="#24232B" strokeWidth="2" />
          <path d="M210 58L213 65L220 68L213 71L210 78L207 71L200 68L207 65L210 58Z" fill="#8DE2EB" stroke="#24232B" strokeWidth="2" />
        </g>
      )}

      {/* Character Body - Casual Hoodie */}
      <path
        d="M74 224C74 184 96 164 130 164C164 164 186 184 186 224H74Z"
        fill="url(#miloHoodie)"
        stroke="#24232B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Hoodie Collar & Cyan Drawstrings */}
      <path
        d="M102 168C110 180 150 180 158 168"
        fill="#DDF7F7"
        stroke="#24232B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M118 176V198" stroke="#24232B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M142 176V194" stroke="#24232B" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="118" cy="200" r="3" fill="#8DE2EB" stroke="#24232B" strokeWidth="2" />
      <circle cx="142" cy="196" r="3" fill="#B8AEF4" stroke="#24232B" strokeWidth="2" />

      {/* Neck */}
      <rect x="119" y="148" width="22" height="20" rx="8" fill="#FFF6F0" stroke="#24232B" strokeWidth="2.8" />

      {/* Headphones Band */}
      <path
        d="M72 114C72 76 98 54 130 54C162 54 188 76 188 114"
        stroke="#24232B"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M72 114C72 76 98 54 130 54C162 54 188 76 188 114"
        stroke="#B8AEF4"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Headphone Ear Cups */}
      <rect x="64" y="102" width="16" height="32" rx="8" fill="#8DE2EB" stroke="#24232B" strokeWidth="2.8" />
      <rect x="180" y="102" width="16" height="32" rx="8" fill="#8DE2EB" stroke="#24232B" strokeWidth="2.8" />

      {/* Head */}
      <circle cx="130" cy="112" r="46" fill="#FFF6F0" stroke="#24232B" strokeWidth="3" />

      {/* Hair - Clean Anime-inspired Bangs & Tuft */}
      <path
        d="M84 106C84 74 106 58 132 58C158 58 176 76 176 106C168 94 156 88 144 96C136 86 122 86 114 96C104 88 92 94 84 106Z"
        fill="#24232B"
      />
      <path
        d="M124 58C128 46 140 44 144 54C138 56 134 58 132 62"
        fill="#24232B"
        stroke="#24232B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Soft Lavender Hair Highlight */}
      <path
        d="M106 72C116 66 134 65 148 70"
        stroke="#B8AEF4"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Rosy Cheeks */}
      <ellipse cx="102" cy="126" rx="7" ry="4" fill="#E47F85" fillOpacity="0.45" />
      <ellipse cx="158" cy="126" rx="7" ry="4" fill="#E47F85" fillOpacity="0.45" />

      {/* Eyes */}
      {isSadOrOffline ? (
        <g>
          <path d="M103 116L115 119" stroke="#24232B" strokeWidth="3" strokeLinecap="round" />
          <path d="M157 116L145 119" stroke="#24232B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="109" cy="122" r="2.5" fill="#24232B" />
          <circle cx="151" cy="122" r="2.5" fill="#24232B" />
        </g>
      ) : isWink ? (
        <g>
          <ellipse cx="109" cy="116" rx="5.5" ry="7" fill="#24232B" />
          <circle cx="111" cy="113.5" r="2.2" fill="#FFFFFF" />
          <path d="M144 117C148 112 154 112 158 117" stroke="#24232B" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <ellipse cx="109" cy="116" rx="5.5" ry="7" fill="#24232B" />
          <circle cx="111" cy="113.5" r="2.2" fill="#FFFFFF" />
          <ellipse cx="151" cy="116" rx="5.5" ry="7" fill="#24232B" />
          <circle cx="153" cy="113.5" r="2.2" fill="#FFFFFF" />
        </g>
      )}

      {/* Mouth */}
      {isSadOrOffline ? (
        <path d="M122 136C126 132 134 132 138 136" stroke="#24232B" strokeWidth="2.8" strokeLinecap="round" />
      ) : isCurious ? (
        <circle cx="130" cy="134" r="3.5" fill="#E47F85" stroke="#24232B" strokeWidth="2.2" />
      ) : (
        <path d="M121 131C125 138 135 138 139 131" stroke="#24232B" strokeWidth="2.8" strokeLinecap="round" />
      )}

      {/* Foreground Props by Variant */}
      {variant === 'no-search' && (
        <g>
          <circle cx="176" cy="144" r="18" fill="#DDF7F7" fillOpacity="0.85" stroke="#24232B" strokeWidth="3" />
          <path d="M189 157L204 172" stroke="#24232B" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}

      {variant === 'login' && (
        <g>
          <rect x="172" y="154" width="32" height="26" rx="6" fill="#D9D5FC" stroke="#24232B" strokeWidth="2.5" />
          <path d="M180 154V146C180 141.5 183.5 138 188 138C192.5 138 196 141.5 196 146V154" stroke="#24232B" strokeWidth="2.5" />
          <circle cx="188" cy="167" r="3" fill="#24232B" />
        </g>
      )}

      {variant === 'register' && (
        <g>
          <rect x="166" y="148" width="40" height="30" rx="6" fill="#FFFFFF" stroke="#24232B" strokeWidth="2.5" />
          <path d="M174 159H198M174 167H190" stroke="#B8AEF4" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}

      {variant === 'empty-conversations' && (
        <g>
          <rect x="172" y="168" width="28" height="22" rx="6" fill="#FFFFFF" stroke="#24232B" strokeWidth="2.5" />
          <path d="M200 174H205C208 174 208 184 205 184H200" stroke="#24232B" strokeWidth="2.5" />
          <path d="M181 158C181 154 185 154 185 150M190 158C190 154 194 154 194 150" stroke="#8DE2EB" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {variant === 'offline' && (
        <g>
          <path d="M172 162L184 174M184 162L172 174" stroke="#E47F85" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M168 92C168 92 174 96 174 100C174 102.5 172 104 170 104C168 104 166 102.5 166 100C166 96 168 92 168 92Z" fill="#8DE2EB" stroke="#24232B" strokeWidth="1.8" />
        </g>
      )}

      {variant === 'error' && (
        <g>
          <rect x="170" y="56" width="52" height="28" rx="10" fill="#E47F85" fillOpacity="0.2" stroke="#24232B" strokeWidth="2.5" />
          <text x="180" y="75" fill="#24232B" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            404
          </text>
        </g>
      )}
    </svg>
  );
}
