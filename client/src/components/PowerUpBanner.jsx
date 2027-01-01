import React from 'react';
import { Sparkles } from 'lucide-react';
import { POWER_UP_ICONS } from './PowerUpDock.jsx';

export function PowerUpBanner({ notice }) {
  if (!notice) return null;
  const Icon = POWER_UP_ICONS[notice.icon] || Sparkles;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex justify-center px-3 sm:top-20">
      <div
        className="animate-pop-in flex items-center gap-2.5 rounded-2xl border-2 px-5 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)]"
        style={{
          background: 'linear-gradient(125deg, rgba(15,23,42,0.94), rgba(59,7,100,0.92))',
          borderColor: notice.color || '#fde047',
        }}
      >
        <Icon className="h-6 w-6 animate-bounce" style={{ color: notice.color || '#fde047' }} />
        <div className="text-left">
          <div className="font-display text-sm font-black uppercase tracking-wider text-white sm:text-base">
            {notice.title}
          </div>
          {notice.sub && (
            <div className="text-[10px] font-bold text-amber-200">{notice.sub}</div>
          )}
        </div>
      </div>
    </div>
  );
}
