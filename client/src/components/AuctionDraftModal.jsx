import React, { useMemo, useState } from 'react';
import { Gavel, Sparkles, X, ArrowRight } from 'lucide-react';
import { AvatarSvg } from './AvatarSvg.jsx';

export function AuctionDraftModal({ cards = [], onStartDraftMatch, onClose }) {
  const pool = useMemo(
    () =>
      cards
        .filter((c) => !c.isGodarko)
        .sort((a, b) => b.overall - a.overall),
    [cards]
  );

  const [purse, setPurse] = useState(1000);
  const [idx, setIdx] = useState(0);
  const [drafted, setDrafted] = useState([]);
  const [bid, setBid] = useState(80);
  const [aiMessage, setAiMessage] = useState('AI is ready to bid!');

  const current = pool[idx];
  const complete = drafted.length >= 11 || !current;

  const basePrice = current ? Math.max(40, Math.round((current.overall - 40) * 2.2)) : 60;

  const handleRaiseBid = () => {
    const nextBid = bid + 30;
    if (nextBid > purse) return setAiMessage('Not enough Auction Points left!');
    setBid(nextBid);
    // Simple smart AI bid response
    if (current && nextBid < basePrice + 40 && Math.random() < 0.45) {
      setAiMessage(`AI counters with ${nextBid + 20} pts! Raise or Pass!`);
    } else {
      setAiMessage(`Leading bid: ${nextBid} pts — tap SOLD to sign ${current?.name}!`);
    }
  };

  const handleSignPlayer = () => {
    if (!current || bid > purse) return;
    setPurse((p) => p - bid);
    setDrafted((d) => [...d, current]);
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    const nxt = pool[nextIdx];
    setBid(nxt ? Math.max(40, Math.round((nxt.overall - 40) * 2)) : 50);
    setAiMessage(`SOLD! ${current.name} joins your Draft XI!`);
  };

  const handlePass = () => {
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    const nxt = pool[nextIdx];
    setBid(nxt ? Math.max(40, Math.round((nxt.overall - 40) * 2)) : 50);
    setAiMessage(`AI picked up ${current?.name || 'player'}. Next lot!`);
  };

  const handleAutoFinish = () => {
    const needed = 11 - drafted.length;
    const draftedIds = new Set(drafted.map((d) => d.id));
    const extras = pool.slice(idx).filter((c) => !draftedIds.has(c.id)).slice(0, needed);
    const finalXI = [...drafted, ...extras].map((c) => c.id);
    onStartDraftMatch(finalXI);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="glass-dark relative max-h-[92vh] w-full max-w-lg animate-pop-in overflow-y-auto rounded-3xl border-2 border-amber-400/60 p-5 shadow-2xl sm:p-6">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center justify-between gap-2 pr-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
              <Gavel className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-white">Classroom Auction Draft</h2>
              <p className="text-[11px] text-slate-300">Draft up to 11 players against the AI!</p>
            </div>
          </div>
          <div className="rounded-xl border border-amber-300/50 bg-amber-400/15 px-3 py-1 text-right">
            <div className="text-[9px] font-bold uppercase text-amber-200">Purse</div>
            <div className="font-display text-base font-black text-amber-300">{purse}</div>
          </div>
        </div>

        <div className="mt-3 rounded-xl bg-white/5 px-3 py-1.5 text-center text-[11px] font-bold text-sky-200">
          {aiMessage}
        </div>

        {!complete && current ? (
          <div className="mt-4 rounded-2xl border border-white/15 bg-black/45 p-4 text-center">
            <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              Lot #{idx + 1} • {current.rarity} {current.role}
            </div>
            <div className="my-2 flex justify-center">
              <AvatarSvg config={current.avatarConfig} gender={current.gender} size={82} />
            </div>
            <h3 className="font-display text-2xl font-black text-white">{current.name}</h3>
            <div className="mt-1 flex justify-center gap-3 text-xs font-extrabold">
              <span className="text-amber-300">BAT {current.batting}</span>
              <span className="text-cyan-300">BOWL {current.bowling}</span>
              <span className="text-emerald-300">OVR {current.overall}</span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                onClick={handlePass}
                className="rounded-xl bg-white/10 py-2.5 text-xs font-extrabold text-slate-200 hover:bg-white/20"
              >
                Pass
              </button>
              <button
                onClick={handleRaiseBid}
                disabled={bid + 30 > purse}
                className="rounded-xl border border-sky-400/50 bg-sky-500/20 py-2.5 text-xs font-extrabold text-sky-200 hover:bg-sky-500/35 disabled:opacity-40"
              >
                +30 ({bid + 30})
              </button>
              <button
                onClick={handleSignPlayer}
                disabled={bid > purse}
                className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-black text-slate-950 hover:brightness-110 disabled:opacity-40"
              >
                SOLD! {bid}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-5 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-emerald-300" />
            <h3 className="mt-1 font-display text-xl font-black text-white">Draft XI Ready!</h3>
            <p className="text-xs text-emerald-100">Signed {drafted.length} classmates • Remaining Purse: {purse}</p>
          </div>
        )}

        {/* Drafted list chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {drafted.map((p) => (
            <span key={p.id} className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
              {p.name}
            </span>
          ))}
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
            {drafted.length}/11 Signed
          </span>
        </div>

        <button
          onClick={complete ? () => onStartDraftMatch(drafted.map((d) => d.id)) : handleAutoFinish}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3 font-display text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
        >
          {complete ? 'Launch Draft Match!' : 'Auto-Fill Remaining & Play'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
