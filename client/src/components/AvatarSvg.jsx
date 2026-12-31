import React, { useState } from 'react';

/**
 * Crisp original SVG avatar portrait generator for official classroom players.
 * For the legendary GODARKO card, renders the real portrait photo inside a royal
 * gold-and-purple crown halo!
 */
export function AvatarSvg({ config = {}, isGodarko = false, size = 72, className = '' }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (isGodarko && !imgFailed) {
    return (
      <div
        className={`relative shrink-0 select-none ${className}`}
        style={{ width: size, height: size }}
      >
        {/* Outer gold & purple animated halo */}
        <div
          className="absolute inset-0 rounded-full p-[3px] shadow-[0_0_20px_rgba(250,204,21,0.75)]"
          style={{
            background: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 45%, #7e22ce 100%)',
          }}
        >
          <img
            src="/assets/godarko-face.jpg"
            alt="GODARKO"
            onError={() => setImgFailed(true)}
            className="h-full w-full rounded-full object-cover object-top"
            draggable={false}
          />
        </div>

        {/* Royal golden crown resting on top */}
        <svg
          viewBox="0 0 60 28"
          className="pointer-events-none absolute -top-[16%] left-1/2 w-[62%] -translate-x-1/2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="godCrownTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <path
            d="M6 25 L10 8 L22 17 L30 3 L38 17 L50 8 L54 25 Z"
            fill="url(#godCrownTop)"
            stroke="#fef08a"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="30" cy="18" r="2.6" fill="#7e22ce" />
        </svg>
      </div>
    );
  }

  const skin = config.skin || '#d9a06c';
  const hair = config.hair || '#1e1b18';
  const jersey = config.jersey || '#2563eb';
  const accent = config.accent || '#60a5fa';
  const style = config.style || 'spiky';
  const accessory = isGodarko ? 'god_crown' : (config.accessory || 'none');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`bg_${isGodarko ? 'god' : jersey.replace('#', '')}`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={isGodarko ? '#facc15' : accent} stopOpacity="0.45" />
          <stop offset="100%" stopColor={isGodarko ? '#2e1065' : '#0f172a'} stopOpacity="0.95" />
        </radialGradient>
        <linearGradient id="godGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      <circle
        cx="50"
        cy="50"
        r="48"
        fill={`url(#bg_${isGodarko ? 'god' : jersey.replace('#', '')})`}
        stroke={isGodarko ? '#facc15' : accent}
        strokeWidth={isGodarko ? '3.5' : '2'}
      />

      <path d="M16 92 C18 70, 32 64, 50 64 C68 64, 82 70, 84 92 Z" fill={jersey} />
      <path d="M38 64 L50 79 L62 64 Z" fill={accent} />

      <rect x="43" y="54" width="14" height="14" rx="4" fill={skin} />
      <ellipse cx="50" cy="43" rx="20" ry="22" fill={skin} />
      <circle cx="30" cy="44" r="4.2" fill={skin} />
      <circle cx="70" cy="44" r="4.2" fill={skin} />

      {style === 'spiky' || style === 'royal' ? (
        <path d="M29 38 C28 19, 44 13, 52 17 C60 12, 72 20, 71 38 L66 28 L58 31 L50 22 L41 31 L34 27 Z" fill={hair} />
      ) : style === 'curly' ? (
        <g fill={hair}>
          <circle cx="35" cy="27" r="9" />
          <circle cx="48" cy="21" r="10" />
          <circle cx="62" cy="25" r="9.5" />
          <circle cx="31" cy="37" r="6" />
          <circle cx="69" cy="37" r="6" />
        </g>
      ) : style === 'ponytail' || style === 'braid' ? (
        <g fill={hair}>
          <path d="M30 39 C29 19, 71 19, 70 39 C64 27, 36 27, 30 39 Z" />
          <path d="M68 35 C80 40, 82 58, 74 68 C70 60, 72 48, 66 42 Z" />
        </g>
      ) : style === 'bob' ? (
        <path d="M27 52 C25 18, 75 18, 73 52 L67 52 C68 30, 32 30, 33 52 Z" fill={hair} />
      ) : (
        <path d="M30 39 C30 18, 70 18, 70 39 C64 29, 36 29, 30 39 Z" fill={hair} />
      )}

      <g>
        <circle cx="42" cy="43" r="2.8" fill="#1e1b18" />
        <circle cx="58" cy="43" r="2.8" fill="#1e1b18" />
        <circle cx="43" cy="42" r="0.9" fill="#ffffff" />
        <circle cx="59" cy="42" r="0.9" fill="#ffffff" />
        <path d="M37 37 Q42 35 46 37" stroke="#2c1e16" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M54 37 Q58 35 63 37" stroke="#2c1e16" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </g>

      <path d="M43 52 Q50 58 57 52" stroke="#5a2e1f" strokeWidth="2.2" fill="none" strokeLinecap="round" />

      {accessory === 'glasses' && (
        <g stroke="#1e293b" strokeWidth="2.2" fill="rgba(186,230,253,0.22)">
          <rect x="34" y="38" width="13" height="9" rx="3" />
          <rect x="53" y="38" width="13" height="9" rx="3" />
          <line x1="47" y1="42" x2="53" y2="42" />
        </g>
      )}
      {accessory === 'shades' && (
        <g fill="#0f172a" stroke="#facc15" strokeWidth="1.2">
          <path d="M33 38 H47 L45 46 H35 Z" />
          <path d="M53 38 H67 L65 46 H55 Z" />
          <line x1="47" y1="40" x2="53" y2="40" strokeWidth="2" />
        </g>
      )}
      {accessory === 'headband' && (
        <rect x="30" y="29" width="40" height="5" rx="2" fill={accent} />
      )}
      {accessory === 'bandana' && (
        <path d="M29 31 Q50 24 71 31 L70 36 Q50 30 30 36 Z" fill={accent} />
      )}
      {(accessory === 'crown' || accessory === 'god_crown') && (
        <path
          d="M32 25 L35 12 L44 19 L50 8 L56 19 L65 12 L68 25 Z"
          fill="url(#godGold)"
          stroke="#fef08a"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}
