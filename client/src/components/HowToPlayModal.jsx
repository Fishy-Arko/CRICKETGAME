import React, { useState } from 'react';
import { BookOpen, Flame, HelpCircle, Shield, Target, X, Zap } from 'lucide-react';

export function HowToPlayModal({ initialTab = 'bat', onClose }) {
  const [tab, setTab] = useState(initialTab); // bat | bowl | tips

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-5">
      <div className="glass-dark relative flex max-h-[92dvh] w-full max-w-2xl animate-pop-in flex-col rounded-3xl border-2 border-amber-400/55 p-4 shadow-2xl sm:p-6">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-black text-white">How to Play</h2>
            <p className="text-xs text-slate-300">Master batting, bowling & classroom mind-games!</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-black/40 p-1.5">
          {[
            { id: 'bat', label: '🏏 How to Bat' },
            { id: 'bowl', label: '⚾ How to Bowl' },
            { id: 'tips', label: '⚡ Controls & Chaos' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-xl py-2 text-xs font-extrabold transition ${
                tab === t.id
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="mt-4 space-y-3 overflow-y-auto pr-1 text-left text-xs text-slate-100">
          {tab === 'bat' && (
            <>
              <div className="rounded-2xl border border-amber-300/30 bg-amber-500/10 p-3.5">
                <div className="flex items-center gap-1.5 font-display text-sm font-black text-amber-300">
                  <Target className="h-4 w-4" /> Step 1: Choose Which Side to Play
                </div>
                <p className="mt-1 text-slate-200">
                  Instead of guessing the ball, pick your shot direction: <strong>← Off Side</strong> (windows), <strong>↑ Straight</strong> (down the pitch), or <strong>Leg Side →</strong> (door). Playing with the ball&apos;s line boosts power &amp; cuts wicket risk!
                </p>
              </div>

              <div className="rounded-2xl border border-sky-300/30 bg-sky-500/10 p-3.5">
                <div className="font-display text-sm font-black text-sky-300">Step 2: Pick Your Shot</div>
                <ul className="mt-1.5 space-y-1 text-slate-200">
                  <li><strong>Defend (Safe):</strong> Protects your wicket, scores 0–1.</li>
                  <li><strong>Single / Double:</strong> Rotates strike smoothly (watch for run-outs!).</li>
                  <li><strong>Four:</strong> High reward drive — beats desks on good timing.</li>
                  <li><strong>Six (Boom or Bust!):</strong> Results <em>only</em> in <strong>6</strong>, <strong>Swing &amp; Miss (0)</strong>, or <strong>OUT</strong>!</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-emerald-300/30 bg-emerald-500/10 p-3.5">
                <div className="font-display text-sm font-black text-emerald-300">Step 3: Live Run Odds &amp; Rhythm Momentum</div>
                <p className="mt-1 text-slate-200">
                  Every shot shows exact live percentages for <strong>0, 1, 2, 4, 6 &amp; OUT</strong>! Fresh batters get high <strong>1 &amp; 2</strong> chances — play balls to build <strong>Rhythm</strong> (Fresh → Red Hot) so <strong>4 &amp; 6</strong> odds soar! Hitting a <strong>Six</strong> resets Rhythm back to normal.
                </p>
              </div>

              <div className="rounded-2xl border border-fuchsia-300/30 bg-fuchsia-500/10 p-3.5">
                <div className="flex items-center gap-1.5 font-display text-sm font-black text-fuchsia-300">
                  <Flame className="h-4 w-4" /> Batting Power-Ups
                </div>
                <ul className="mt-1.5 space-y-1 text-slate-200">
                  <li><strong>Free Hit (after No Ball):</strong> You cannot get bowled/caught! Swing for 6!</li>
                  <li><strong>ON FIRE Streak:</strong> Hit 2+ boundaries in a row for a 3D flame aura &amp; batting boost.</li>
                  <li><strong>2× Runs Over (1x/innings):</strong> Doubles every legal run for 6 balls!</li>
                  <li><strong>DRS Review (1x/innings):</strong> Batting team only — challenge LBW decisions!</li>
                </ul>
              </div>
            </>
          )}

          {tab === 'bowl' && (
            <>
              <div className="rounded-2xl border border-orange-300/30 bg-orange-500/10 p-3.5">
                <div className="font-display text-sm font-black text-orange-300">Step 1: Pace vs Spin Styles</div>
                <p className="mt-1 text-slate-200">
                  <strong>PACE Bowlers:</strong> Inswing, Outswing, Bouncer, Reverse Swing, Yorker.<br />
                  <strong>SPIN Bowlers:</strong> Googly, Doosra, Leg Spin, Off Spin.
                </p>
                <p className="mt-1 text-[11px] text-amber-200">
                  Tip: Check the <strong>🎯 Scout</strong> hint when picking your bowler — spin crushes pace-heavy batters on <em>Chalk Dusty</em> pitches!
                </p>
              </div>

              <div className="rounded-2xl border border-cyan-300/30 bg-cyan-500/10 p-3.5">
                <div className="flex items-center gap-1.5 font-display text-sm font-black text-cyan-300">
                  <Shield className="h-4 w-4" /> Step 2: Set Your Field Preset
                </div>
                <ul className="mt-1.5 space-y-1 text-slate-200">
                  <li><strong>Attacking:</strong> Tighter ring — higher wicket chance, slightly more 4s.</li>
                  <li><strong>Balanced:</strong> Standard classroom spread.</li>
                  <li><strong>Boundary:</strong> Fielders drop deep near desks — cuts down 4s!</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-purple-300/30 bg-purple-500/10 p-3.5">
                <div className="font-display text-sm font-black text-purple-300">Step 3: Mind Games &amp; Fatigue</div>
                <ul className="mt-1.5 space-y-1 text-slate-200">
                  <li><strong>Mix Your Lines:</strong> Don&apos;t spam one ball — opponents who swing to the right side crush predictable lines!</li>
                  <li><strong>Watch for SIX Hunters:</strong> Hit batters chasing 6s with <em>Yorker</em>, <em>Reverse Swing</em>, or <em>Googly</em>!</li>
                  <li><strong>Tough Ball (2/over):</strong> Cuts boundary odds and raises wicket threat — at a small Wide/No-Ball risk!</li>
                  <li><strong>Rotate Bowlers:</strong> Overused bowlers show <strong>TIRED</strong> and lose sharpness.</li>
                  <li><strong>Thunder Over (1x/innings):</strong> Boosts wicket chances for 6 straight balls!</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-yellow-300/40 bg-yellow-500/10 p-3.5">
                <div className="flex items-center gap-1.5 font-display text-sm font-black text-yellow-300">
                  <Zap className="h-4 w-4" /> Secret Legend Matchup
                </div>
                <p className="mt-1 text-slate-200">
                  <strong>99 OVR Shreyan Panda</strong> is the <em>ONLY</em> bowler who can dismiss <strong>DOOMARKO</strong>. When bowling against anyone else, DOOMARKO hits every ball for 6!
                </p>
              </div>
            </>
          )}

          {tab === 'tips' && (
            <>
              <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
                <div className="font-display text-sm font-black text-amber-300">Desktop Keyboard Hotkeys</div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                  <span><kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono">1–5</kbd> Pick Shot / Delivery</span>
                  <span><kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono">Q / W / E</kbd> Off / Straight / Leg</span>
                  <span><kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono">R</kbd> Slow-Mo Replay</span>
                  <span><kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono">C</kbd> Cycle 3D Camera</span>
                  <span><kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono">S</kbd> Full Scorecard</span>
                </div>
              </div>

              <div className="rounded-2xl border border-rose-300/30 bg-rose-500/10 p-3.5">
                <div className="flex items-center gap-1.5 font-display text-sm font-black text-rose-300">
                  <HelpCircle className="h-4 w-4" /> Classroom Chaos Rules
                </div>
                <ul className="mt-1.5 space-y-1 text-slate-200">
                  <li><strong>2 Sixes in a row:</strong> Shatters the classroom window!</li>
                  <li><strong>3 Sixes in a row:</strong> Smashes the ceiling fan!</li>
                  <li><strong>Teacher / Principal Raids:</strong> Everyone scrambles back to their desks (and cheerleaders duck)!</li>
                  <li><strong>Tied Match:</strong> Goes straight to a sudden-death <strong>Super Over</strong>!</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-emerald-300/30 bg-emerald-500/10 p-3.5">
                <div className="font-display text-sm font-black text-emerald-300">Mobile Tips</div>
                <p className="mt-1 text-slate-200">
                  Controls auto-hide during every 3D ball animation so you see the full pitch. Tap <strong>View Pitch</strong> anytime to peek around, and swipe from center left/right on menus to navigate!
                </p>
              </div>
            </>
          )}
        </div>

        <button
          onClick={onClose}
          className="mt-4 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 font-display text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110"
        >
          Got It — Let&apos;s Play!
        </button>
      </div>
    </div>
  );
}
