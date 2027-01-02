import React from 'react';
import { Crown, Mail, Sparkles } from 'lucide-react';

/**
 * Custom popup message sent directly by Admin Arko to a specific player!
 */
export function AdminMessageModal({ messages = [], onAck }) {
  if (!messages || messages.length === 0) return null;
  const latest = messages[messages.length - 1];
  const rawFrom = String(latest.from || 'ADMIN ARKO').trim();
  const fromLabel = rawFrom
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return (
    <div
      className="fixed inset-0 z-[135] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-msg-title"
    >
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-purple-300 bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 p-6 text-center shadow-[0_0_70px_rgba(168,85,247,0.5)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-yellow-300/80 bg-black/40 shadow-2xl">
          <Mail className="h-8 w-8 text-yellow-300" />
        </div>

        <span className="mt-3 inline-flex items-center gap-1 rounded-full border border-yellow-300/50 bg-yellow-300/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-yellow-200">
          <Crown className="h-3 w-3" />
          From {fromLabel}
        </span>

        <h2
          id="admin-msg-title"
          className="mt-2 font-display text-2xl font-black leading-tight text-white sm:text-3xl"
        >
          {latest.title || `Message from ${fromLabel}`}
        </h2>

        <div className="mt-4 rounded-2xl border border-white/15 bg-black/40 px-4 py-3.5 text-left text-sm font-semibold leading-relaxed text-amber-50 whitespace-pre-wrap">
          {latest.message}
        </div>

        {messages.length > 1 && (
          <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-purple-200">
            <Sparkles className="h-3 w-3" />
            +{messages.length - 1} earlier message{messages.length > 2 ? 's' : ''}
          </div>
        )}

        <button
          type="button"
          onClick={onAck}
          className="mt-5 w-full rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 py-3 font-display text-base font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-[0.98]"
        >
          Got It!
        </button>
      </div>
    </div>
  );
}
