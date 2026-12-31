import React from 'react';

/**
 * Upgraded stylized SVG avatar portraits for boys, girls, legends, and DOOMARKO.
 * Distinct silhouettes, layered hair, expressive eyes, blush/shading, and athletic jerseys!
 */
export function AvatarSvg({ config = {}, gender = 'M', isGodarko = false, size = 72, className = '' }) {
  const skin = config.skin || '#d9a06c';
  const hair = config.hair || '#1e1b18';
  const jersey = config.jersey || '#2563eb';
  const accent = config.accent || '#60a5fa';
  const style = config.style || (gender === 'F' ? 'ponytail' : 'spiky');
  const accessory = isGodarko ? 'god_crown' : (config.accessory || 'none');
  const isGirl = gender === 'F' || ['ponytail', 'bob', 'braid'].includes(style);

  if (isGodarko) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="doomBg" cx="50%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.6" />
            <stop offset="55%" stopColor="#3b0764" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#090412" stopOpacity="1" />
          </radialGradient>
          <linearGradient id="doomGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="doomMask" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>

        <circle cx="50" cy="50" r="47" fill="url(#doomBg)" stroke="#facc15" strokeWidth="3.2" />
        <path d="M12 94 C15 66, 30 58, 50 58 C70 58, 85 66, 88 94 Z" fill="#065f46" stroke="#10b981" strokeWidth="1.4" />
        <path d="M26 92 L34 65 L50 78 L66 65 L74 92" stroke="url(#doomGold)" strokeWidth="2.8" fill="none" />
        <circle cx="33" cy="68" r="4.5" fill="url(#doomGold)" />
        <circle cx="67" cy="68" r="4.5" fill="url(#doomGold)" />
        <path d="M22 64 C18 32, 32 14, 50 14 C68 14, 82 32, 78 64 L68 58 L32 58 Z" fill="#064e3b" stroke="#34d399" strokeWidth="1.2" />
        <ellipse cx="50" cy="44" rx="19" ry="22" fill="#05080d" />
        <path d="M35 32 L50 28 L65 32 L64 56 L50 63 L36 56 Z" fill="url(#doomMask)" stroke="#e2e8f0" strokeWidth="1" />
        <path d="M33 36 L50 40 L67 36 L65 30 L50 33 L35 30 Z" fill="#475569" />
        <g stroke="#0f172a" strokeWidth="1.8">
          <line x1="42" y1="53" x2="58" y2="53" />
          <line x1="44" y1="56.5" x2="56" y2="56.5" />
          <line x1="50" y1="45" x2="50" y2="50" />
        </g>
        <path d="M37 41 L46 43 L44 46 L37 45 Z" fill="#fde047" />
        <path d="M63 41 L54 43 L56 46 L63 45 Z" fill="#fde047" />
        <circle cx="42" cy="43.5" r="1.4" fill="#ffffff" />
        <circle cx="58" cy="43.5" r="1.4" fill="#ffffff" />
        <path
          d="M31 24 L34 11 L43 18 L50 6 L57 18 L66 11 L69 24 Z"
          fill="url(#doomGold)"
          stroke="#fef08a"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const gradId = `av_${jersey.replace('#', '')}_${isGirl ? 'f' : 'm'}`;
  const shadeId = `sh_${jersey.replace('#', '')}`;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="50%" cy="30%" r="72%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.6" />
          <stop offset="58%" stopColor={jersey} stopOpacity="0.32" />
          <stop offset="100%" stopColor="#090e1c" stopOpacity="0.98" />
        </radialGradient>
        <linearGradient id={shadeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skin} />
          <stop offset="100%" stopColor="rgba(0,0,0,0.16)" />
        </linearGradient>
        <linearGradient id="godGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      {/* Backdrop disc with crisp athletic rim */}
      <circle cx="50" cy="50" r="47.5" fill={`url(#${gradId})`} stroke={accent} strokeWidth="2.4" />
      <circle cx="50" cy="50" r="43.5" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />

      {/* Back Hair Layer for Girls (rich flowing silhouettes!) */}
      {isGirl && style === 'ponytail' && (
        <g>
          <path d="M62 28 C82 32, 88 54, 78 74 C72 60, 72 44, 62 38 Z" fill={hair} />
          <circle cx="67" cy="31" r="4.5" fill={accent} />
        </g>
      )}
      {isGirl && style === 'braid' && (
        <g>
          <path d="M66 34 C76 42, 78 56, 74 72 C68 62, 66 48, 62 39 Z" fill={hair} />
          <circle cx="71" cy="48" r="3.5" fill={hair} />
          <circle cx="72" cy="56" r="3.2" fill={hair} />
          <circle cx="72" cy="64" r="3" fill={hair} />
          <rect x="69" y="68" width="6" height="3.5" rx="1.5" fill={accent} />
        </g>
      )}
      {isGirl && style === 'bob' && (
        <path d="M24 58 C21 20, 79 20, 76 58 C70 64, 64 62, 62 56 L38 56 C36 62, 30 64, 24 58 Z" fill={hair} />
      )}

      {/* Shoulders & Modern Athletic Cricket Jersey */}
      {isGirl ? (
        <g>
          <path d="M18 93 C20 71, 34 64, 50 64 C66 64, 80 71, 82 93 Z" fill={jersey} />
          <path d="M36 64 L50 82 L64 64 Z" fill={accent} />
          <path d="M26 78 Q50 88 74 78" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" fill="none" />
        </g>
      ) : (
        <g>
          <path d="M13 94 C15 69, 30 62, 50 62 C70 62, 85 69, 87 94 Z" fill={jersey} />
          {/* Broad athletic collar + diagonal accent */}
          <path d="M35 62 L50 81 L65 62 L60 62 L50 74 L40 62 Z" fill={accent} />
          <path d="M22 72 L30 92" stroke={accent} strokeWidth="4" strokeOpacity="0.65" />
          <path d="M78 72 L70 92" stroke={accent} strokeWidth="4" strokeOpacity="0.65" />
        </g>
      )}

      {/* Neck & soft shadow */}
      <rect x={isGirl ? 44 : 42.5} y="53" width={isGirl ? 12 : 15} height="14" rx="4" fill={skin} />
      <path d={isGirl ? 'M44 55 Q50 61 56 55 L56 59 L44 59 Z' : 'M42.5 55 Q50 62 57.5 55 L57.5 60 L42.5 60 Z'} fill="rgba(0,0,0,0.18)" />

      {/* Ears */}
      <circle cx={isGirl ? 32 : 29.5} cy="43" r="3.9" fill={skin} />
      <circle cx={isGirl ? 68 : 70.5} cy="43" r="3.9" fill={skin} />

      {/* Sculpted Face Shape (Sharper jaw for Boys, softer cheek contour for Girls) */}
      {isGirl ? (
        <path d="M31 38 C31 20, 69 20, 69 38 C69 52, 60 61, 50 62 C40 61, 31 52, 31 38 Z" fill={skin} />
      ) : (
        <path d="M29 36 C29 19, 71 19, 71 36 L69 50 C67 57, 58 63, 50 63 C42 63, 33 57, 31 50 Z" fill={skin} />
      )}

      {/* Nose subtle line */}
      <path d="M50 43 L48.5 49 L51.5 49" stroke="rgba(90,46,31,0.38)" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />

      {/* Subtle warm cheek blush for Girls */}
      {isGirl && (
        <g opacity="0.28">
          <ellipse cx="38" cy="49" rx="4.2" ry="2.2" fill="#fb7185" />
          <ellipse cx="62" cy="49" rx="4.2" ry="2.2" fill="#fb7185" />
        </g>
      )}

      {/* Front Styled Hair */}
      {isGirl ? (
        style === 'bob' ? (
          <path d="M28 40 C27 17, 73 17, 72 40 C66 28, 56 26, 48 31 C40 26, 33 30, 28 40 Z" fill={hair} />
        ) : (
          <path d="M29 39 C29 17, 71 17, 71 39 C64 26, 52 24, 42 30 C35 28, 32 32, 29 39 Z" fill={hair} />
        )
      ) : style === 'spiky' || style === 'royal' ? (
        <path d="M27 37 C26 17, 42 10, 50 16 C57 8, 72 17, 73 37 L67 27 L58 31 L50 20 L42 30 L34 25 Z" fill={hair} />
      ) : style === 'curly' ? (
        <g fill={hair}>
          <circle cx="34" cy="25" r="9.5" />
          <circle cx="48" cy="19" r="10.5" />
          <circle cx="62" cy="23" r="10" />
          <circle cx="30" cy="34" r="6" />
          <circle cx="70" cy="34" r="6" />
        </g>
      ) : style === 'fade' ? (
        <path d="M29 34 C29 16, 44 13, 55 15 C66 17, 71 23, 71 34 L67 26 C56 22, 42 22, 33 27 Z" fill={hair} />
      ) : (
        <path d="M28 36 C28 16, 72 16, 72 36 C65 25, 53 23, 44 27 C36 24, 31 29, 28 36 Z" fill={hair} />
      )}

      {/* Expressive Eyes */}
      {isGirl ? (
        <g>
          <ellipse cx="42" cy="42.5" rx="3.3" ry="3.6" fill="#1e1b18" />
          <ellipse cx="58" cy="42.5" rx="3.3" ry="3.6" fill="#1e1b18" />
          {/* Eyelash wing */}
          <path d="M37.5 40 Q42 38 45.5 40" stroke="#111827" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M54.5 40 Q58 38 62.5 40" stroke="#111827" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {/* Eye sparkle */}
          <circle cx="43.1" cy="41.2" r="1.2" fill="#ffffff" />
          <circle cx="59.1" cy="41.2" r="1.2" fill="#ffffff" />
          <path d="M37 35.5 Q42 33 46.5 35" stroke="#2c1e16" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M53.5 35 Q58 33 63 35.5" stroke="#2c1e16" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <ellipse cx="42" cy="42.5" rx="2.9" ry="2.7" fill="#18181b" />
          <ellipse cx="58" cy="42.5" rx="2.9" ry="2.7" fill="#18181b" />
          <circle cx="43" cy="41.5" r="1" fill="#ffffff" />
          <circle cx="59" cy="41.5" r="1" fill="#ffffff" />
          {/* Confident sharper brows */}
          <path d="M36.5 36.5 L46.5 38" stroke="#1c1917" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M63.5 36.5 L53.5 38" stroke="#1c1917" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* Confident athletic smile */}
      <path
        d={isGirl ? 'M43 52.5 Q50 58 57 52.5' : 'M42.5 53 Q50 58.5 57.5 52.5'}
        stroke={isGirl ? '#be123c' : '#5a2e1f'}
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Accessories */}
      {accessory === 'glasses' && (
        <g stroke="#0f172a" strokeWidth="2.1" fill="rgba(186,230,253,0.22)">
          <rect x="33.5" y="37.5" width="13.5" height="9" rx="3" />
          <rect x="53" y="37.5" width="13.5" height="9" rx="3" />
          <line x1="47" y1="41.5" x2="53" y2="41.5" />
        </g>
      )}
      {accessory === 'shades' && (
        <g fill="#0f172a" stroke="#facc15" strokeWidth="1.2">
          <path d="M32.5 37.5 H47 L45 45.5 H34.5 Z" />
          <path d="M53 37.5 H67.5 L65.5 45.5 H55 Z" />
          <line x1="47" y1="39.5" x2="53" y2="39.5" strokeWidth="2" />
        </g>
      )}
      {accessory === 'headband' && (
        <rect x="29" y="27.5" width="42" height="5" rx="2.5" fill={accent} />
      )}
      {accessory === 'bandana' && (
        <path d="M28 29 Q50 22 72 29 L71 34.5 Q50 28 29 34.5 Z" fill={accent} />
      )}
      {accessory === 'crown' && (
        <path
          d="M32 23 L35 10 L44 17 L50 6 L56 17 L65 10 L68 23 Z"
          fill="url(#godGold)"
          stroke="#fef08a"
          strokeWidth="1.4"
        />
      )}
    </svg>
  );
}
