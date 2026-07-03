import React from 'react';

export default function Logo({ size = 32, showText = true, textColor = '#1e293b' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer shield */}
        <path
          d="M32 4L8 14V34C8 47.5 18.5 58.5 32 62C45.5 58.5 56 47.5 56 34V14L32 4Z"
          fill="url(#shieldGrad)"
          opacity="0.15"
        />
        <path
          d="M32 4L8 14V34C8 47.5 18.5 58.5 32 62C45.5 58.5 56 47.5 56 34V14L32 4Z"
          stroke="url(#shieldGrad)"
          strokeWidth="2"
          fill="none"
        />
        {/* Eye outer shape */}
        <ellipse cx="32" cy="34" rx="14" ry="9" fill="url(#shieldGrad)" opacity="0.2" />
        <path
          d="M18 34C18 34 23.5 24 32 24C40.5 24 46 34 46 34C46 34 40.5 44 32 44C23.5 44 18 34 18 34Z"
          stroke="url(#shieldGrad)"
          strokeWidth="2"
          fill="none"
          strokeLinejoin="round"
        />
        {/* Eye iris */}
        <circle cx="32" cy="34" r="6" fill="url(#shieldGrad)" opacity="0.4" />
        {/* Eye pupil */}
        <circle cx="32" cy="34" r="3" fill="url(#shieldGrad)" />
        {/* Eye shine */}
        <circle cx="34" cy="32" r="1.2" fill="white" opacity="0.9" />
        {/* Scan lines */}
        <line x1="18" y1="34" x2="22" y2="34" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.6" />
        <line x1="42" y1="34" x2="46" y2="34" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.6" />
        <line x1="32" y1="24" x2="32" y2="28" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.6" />
        <line x1="32" y1="40" x2="32" y2="44" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.6" />

        <defs>
          <linearGradient id="shieldGrad" x1="8" y1="4" x2="56" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
        </defs>
      </svg>

      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
          <span style={{
            fontSize: size * 0.44,
            fontWeight: 800,
            color: textColor,
            letterSpacing: '-0.5px'
          }}>
            ISentinel
            <span style={{ color: '#0ea5e9' }}>Vault</span>
          </span>
          <span style={{
            fontSize: size * 0.22,
            color: '#94a3b8',
            fontWeight: 500,
            letterSpacing: '0.5px',
            textTransform: 'uppercase'
          }}>
            Secure · Monitor · Protect
          </span>
        </div>
      )}
    </div>
  );
}