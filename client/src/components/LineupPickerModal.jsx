import React, { useState } from 'react';
import { Crown, LogOut, Shield, Swords, Zap } from 'lucide-react';
import { AvatarSvg } from './AvatarSvg.jsx';

/**
 * Interactive lineup selection overlay shown when:
 *  - Choosing Striker & Non-Striker openers (batting team)
 *  - Choosing Next Batter after a wicket (batting team)
 *  - Choosing Bowler for the next over (bowling team)
 */
export function LineupPickerModal({
  mode, // 'openers' | 'nextBatter' | 'bowler'
  teamName,
  candidates = [],
  canPick = true,
  striker = null,
  isMultiplayer = false,
  onConfirmOpeners,
  onConfirmBatter,
  onConfirmBowler,
  onExit,
}) {
  const [strikerSlot, setStrikerSlot] = useState(candidates[0]?.slot ?? 0);
  const [nonStrikerSlot, setNonStrikerSlot] = useState(candidates[1]?.slot ?? 1);
  const [selectedSlot, setSelectedSlot] = useState(() => {
    const firstValid = candidates.find((c) => !c.disabled);
    return firstValid?.slot ?? 0;
  });

  if (!canPick) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
        <div className="glass-dark w-full max-w-md animate-pop-in rounded-3xl border border-amber-400/40 p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
            {mode === 'bowler' ? <Shield className="h-6 w-6 animate-pulse" /> : <Swords className="h-6 w-6 animate-pulse" />}
          </div>
          <h3 className="mt-3 font-display text-2xl font-bold text-white">
            {mode === 'openers'
              ? 'Selecting Openers...'
              : mode === 'nextBatter'
                ? 'Choosing Next Batter...'
                : 'Choosing Bowler...'}
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            Waiting for <span className="font-bold text-amber-300">{teamName}</span> to lock their lineup.
          </p>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider text-rose-200 transition hover:bg-rose-500/30 active:scale-95"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isMultiplayer ? 'Quit & Forfeit Match' : 'Leave Match'}
            </button>
          )}
        </div>
      </div>
    );
  }

  const renderBadge = (p) => {
    if (p.isGodarko) {
      return (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-yellow-300 px-1.5 py-0.5 text-[9px] font-black uppercase text-purple-950">
          <Crown className="h-2.5 w-2.5" /> DOOM
        </span>
      );
    }
    if (p.isShreyanLegend) {
      return (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-400 px-1.5 py-0.5 text-[9px] font-black uppercase text-slate-950">
          <Crown className="h-2.5 w-2.5" /> SLAYER
        </span>
      );
    }
    if (mode === 'bowler') {
      return (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
            p.bowlingStyle === 'spin'
              ? 'bg-purple-500/30 text-purple-200 border border-purple-400/40'
              : 'bg-orange-500/30 text-orange-200 border border-orange-400/40'
          }`}
        >
          {p.bowlingStyle === 'spin' ? 'SPIN' : 'PACE'}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-200">
        {p.role}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-5">
      <div className="glass-dark flex max-h-[92dvh] w-full max-w-3xl animate-pop-in flex-col rounded-2xl border border-amber-400/45 p-3 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
              {teamName}
            </div>
            <h3 className="font-display text-2xl font-extrabold text-white">
              {mode === 'openers'
                ? 'Choose Your Opening Pair'
                : mode === 'nextBatter'
                  ? 'Wicket Fallen! Send Next Batter'
                  : 'Choose Bowler for This Over'}
            </h3>
            {mode === 'bowler' && candidates.some((c) => c.disabled) && (
              <p className="text-[11px] font-bold text-emerald-300">
                Over Complete! Strike has rotated to the other end.
              </p>
            )}
            {mode === 'bowler' && striker && (
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-black text-cyan-200">
                🎯 Scout: {striker.name} is{' '}
                {striker.isGodarko
                  ? 'only vulnerable to SHREYAN PANDA!'
                  : striker.bowlingStyle === 'spin'
                    ? 'stronger vs spin — try PACE!'
                    : 'weaker vs spin — try GOOGLY/SPIN!'}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {mode === 'openers' && (
              <div className="flex gap-2 text-[11px] font-bold">
                <span className="rounded-lg bg-amber-400/20 px-2.5 py-1 text-amber-300">
                  ⚡ Striker: {candidates.find((c) => c.slot === strikerSlot)?.name || '—'}
                </span>
                <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-sky-300">
                  Other End: {candidates.find((c) => c.slot === nonStrikerSlot)?.name || '—'}
                </span>
              </div>
            )}
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                title={isMultiplayer ? 'Quit & Forfeit Match' : 'Leave Match'}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-400/35 bg-rose-500/15 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-200 transition hover:bg-rose-500/30 active:scale-95"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isMultiplayer ? 'Forfeit' : 'Exit'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
          {candidates.map((p) => {
            const isStriker = mode === 'openers' && strikerSlot === p.slot;
            const isNonStriker = mode === 'openers' && nonStrikerSlot === p.slot;
            const isPicked = mode !== 'openers' && selectedSlot === p.slot;
            const disabled = Boolean(p.disabled);

            return (
              <button
                type="button"
                key={p.id}
                disabled={disabled}
                onClick={() => {
                  if (mode === 'openers') {
                    if (p.slot === strikerSlot) return;
                    if (p.slot === nonStrikerSlot) {
                      // swap ends smoothly
                      setNonStrikerSlot(strikerSlot);
                      setStrikerSlot(p.slot);
                    } else if (strikerSlot === null) {
                      setStrikerSlot(p.slot);
                    } else {
                      setNonStrikerSlot(p.slot);
                    }
                  } else {
                    setSelectedSlot(p.slot);
                  }
                }}
                className={`relative flex flex-col items-center rounded-2xl border-2 p-2.5 text-center transition ${
                  p.isGodarko
                    ? 'godarko-foil border-yellow-300'
                    : p.isShreyanLegend
                      ? 'bg-gradient-to-br from-emerald-800 via-teal-900 to-amber-700 border-emerald-300'
                      : isStriker || isPicked
                        ? 'border-amber-300 bg-amber-400/20 shadow-lg'
                        : isNonStriker
                          ? 'border-sky-400 bg-sky-500/20'
                          : 'border-white/10 bg-white/5 hover:border-white/30'
                } ${disabled ? 'cursor-not-allowed opacity-40' : 'active:scale-95'}`}
              >
                {isStriker && (
                  <span className="absolute left-1.5 top-1.5 rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                    STRIKER
                  </span>
                )}
                {isNonStriker && (
                  <span className="absolute left-1.5 top-1.5 rounded bg-sky-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                    OTHER END
                  </span>
                )}

                <div className="mt-1">
                  <AvatarSvg config={p.avatarConfig} gender={p.gender} isGodarko={p.isGodarko} size={46} />
                </div>
                <div className="mt-1.5 w-full truncate font-display text-xs font-bold text-white">
                  {p.name}
                </div>
                <div className="mt-0.5 flex items-center gap-1">{renderBadge(p)}</div>

                <div className="mt-1.5 flex gap-2 text-[10px] font-bold text-slate-200">
                  <span className="text-amber-300">BAT {p.batting}</span>
                  <span className="text-cyan-300">BWL {p.bowling}</span>
                </div>
                {disabled && (
                  <div className="mt-1 text-[9px] font-bold text-rose-300">Bowled last over</div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-3 sm:flex-row">
          {mode === 'openers' && (
            <button
              type="button"
              onClick={() => {
                const tmp = strikerSlot;
                setStrikerSlot(nonStrikerSlot);
                setNonStrikerSlot(tmp);
              }}
              className="rounded-2xl bg-white/10 px-4 py-2.5 text-xs font-extrabold text-slate-100 hover:bg-white/20"
            >
              Swap Ends
            </button>
          )}

          <button
            type="button"
            disabled={mode === 'openers' && strikerSlot === nonStrikerSlot}
            onClick={() => {
              if (mode === 'openers') onConfirmOpeners(strikerSlot, nonStrikerSlot);
              else if (mode === 'nextBatter') onConfirmBatter(selectedSlot);
              else onConfirmBowler(selectedSlot);
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 py-2.5 font-display text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {mode === 'openers'
              ? 'Send Openers to Pitch'
              : mode === 'nextBatter'
                ? 'Send Batter to Crease'
                : 'Confirm Bowler'}
          </button>
        </div>
      </div>
    </div>
  );
}
