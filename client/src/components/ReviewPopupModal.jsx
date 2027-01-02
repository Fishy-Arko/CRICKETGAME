import React from 'react';
import { ArrowRight, MessageSquarePlus, ShieldCheck, X } from 'lucide-react';

/**
 * One-time announcement popup appearing right after the Happy New Year 2027 popup,
 * inviting players to send feature requests, card ideas, or bug reports via Review.
 */
export function ReviewPopupModal({ onOpenReview, onClose }) {
  return (
    <div
      className="fixed inset-0 z-[74] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-popup-title"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-[520px] flex-col justify-between overflow-hidden overflow-y-auto rounded-3xl border-2 border-sky-300/70 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-5 text-center shadow-[0_0_50px_rgba(56,189,248,0.28)] sm:min-h-[420px] sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-1 flex-col items-center justify-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/60 bg-sky-400/20 shadow-lg">
          <MessageSquarePlus className="h-7 w-7 text-sky-300" />
        </div>

        <span className="mt-3 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.18em] text-amber-200">
          New Feature
        </span>

        <h2
          id="review-popup-title"
          className="mt-2 font-display text-2xl font-black leading-tight text-white sm:text-3xl"
        >
          You Can Now{' '}
          <span className="bg-gradient-to-r from-sky-300 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
            Review the Game!
          </span>
        </h2>

        <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-slate-300 sm:text-sm">
          Ask for <strong className="text-amber-300">new cards</strong>,{' '}
          <strong className="text-sky-300">features</strong>, or report{' '}
          <strong className="text-rose-300">any issue</strong> directly from the Home screen — we'll
          read it and resolve it! Just enter your <strong className="text-white">original name</strong> first.
        </p>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-[10px] font-bold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Private • Seen only by the game owner
        </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onOpenReview}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-400 to-amber-400 py-3 font-display text-sm font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-[0.98]"
          >
            Write a Review
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/15 bg-white/10 px-5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/20"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
