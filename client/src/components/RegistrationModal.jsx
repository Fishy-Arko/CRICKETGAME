import React, { useState } from 'react';
import { Bot, Globe, Swords, X, Copy, Check, ArrowRight, Loader2 } from 'lucide-react';
import { DIFFICULTIES } from '../data/constants.js';

export function RegistrationModal({
  initialMode = 'ai',
  defaultName = 'Player 1',
  pitchConditions = [],
  chaosModifiers = [],
  onClose,
  onStartLocalOrAI,
  onStartMatchmake,
  onCancelMatchmake,
  onMatchmakeFallbackNow,
  matchmaking = null,
  onCreateRoom,
  onJoinRoom,
  onSpectateRoom,
  openRooms = [],
  onRefreshOpenRooms,
  waitingRoom = null,
  busy = false,
  error = '',
}) {
  const [mode, setMode] = useState(initialMode);
  const [p1Name, setP1Name] = useState(defaultName);
  const [p2Name, setP2Name] = useState('Player 2');
  const [difficulty, setDifficulty] = useState('Medium');
  const [maxOvers, setMaxOvers] = useState(5);
  const [pitchCondition, setPitchCondition] = useState('');
  const [chaosRules, setChaosRules] = useState([]);
  const [isPublicRoom, setIsPublicRoom] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [mpAction, setMpAction] = useState('matchmake'); // matchmake | create | join
  const [copied, setCopied] = useState(false);

  const toggleChaosRule = (ruleId) => {
    setChaosRules((prev) =>
      prev.includes(ruleId) ? prev.filter((r) => r !== ruleId) : [...prev, ruleId]
    );
  };

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (matchmaking) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
        <div className="glass-dark w-full max-w-md animate-pop-in rounded-3xl border border-emerald-400/50 p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-emerald-400/60 bg-emerald-500/20 text-emerald-300">
            <Globe className="h-7 w-7 animate-pulse" />
          </div>
          <h2 className="mt-3 font-display text-2xl font-black text-white">Finding Real Player...</h2>
          <p className="mt-1 text-xs text-slate-300">
            Matching you against active players searching online right now.
          </p>

          <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-black/40 p-4">
            <div className="flex items-center justify-center gap-2 text-sm font-black text-emerald-300">
              <Loader2 className="h-4 w-4 animate-spin" />
              Live Matchmaking • {matchmaking.secondsLeft}s
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-amber-200/90">
              If no real player joins in {matchmaking.secondsLeft}s, you&apos;ll face{' '}
              <strong className="text-white">Mirror Squad</strong> (your saved Playing XI)!
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={onMatchmakeFallbackNow}
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-black text-slate-950 shadow transition hover:brightness-110"
            >
              Play Mirror Squad Now →
            </button>
            <button
              type="button"
              onClick={onCancelMatchmake}
              className="w-full rounded-xl bg-white/10 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/20"
            >
              Cancel Search
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (waitingRoom) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div className="glass-dark w-full max-w-md animate-pop-in rounded-3xl border border-sky-400/40 p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
            <Globe className="h-6 w-6 animate-pulse" />
          </div>
          <h2 className="mt-3 font-display text-2xl font-bold text-white">Room Created!</h2>
          <p className="mt-1 text-sm text-slate-300">
            Share this 6-character code with your opponent on another device.
          </p>

          <div className="mt-4 flex items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-amber-400/70 bg-amber-500/10 py-4">
            <span className="font-display text-4xl font-extrabold tracking-[0.28em] text-amber-300">
              {waitingRoom.roomCode}
            </span>
            <button
              onClick={() => copyCode(waitingRoom.roomCode)}
              className="rounded-xl bg-amber-400/20 p-2 text-amber-200 transition hover:bg-amber-400/35"
              title="Copy room code"
            >
              {copied ? <Check className="h-5 w-5 text-emerald-300" /> : <Copy className="h-5 w-5" />}
            </button>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-sky-200">
            <Loader2 className="h-4 w-4 animate-spin" />
            Waiting for Player 2 to enter the classroom...
          </div>

          <button
            onClick={onClose}
            className="mt-5 w-full rounded-xl bg-white/10 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/20"
          >
            Cancel Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-4">
      <div className="glass-dark relative max-h-[92dvh] w-full max-w-lg animate-pop-in overflow-y-auto rounded-3xl border border-white/15 p-4 shadow-2xl sm:p-5">
        <button
          onClick={onClose}
          className="absolute right-3.5 top-3.5 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-xl font-bold text-white sm:text-2xl">Team Setup</h2>
        <p className="text-[11px] text-slate-300">Confirm your team name & match mode before heading to the toss.</p>

        {/* Mode tabs */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-black/40 p-1.5">
          {[
            { id: 'ai', label: 'vs AI', icon: Bot },
            { id: 'multiplayer', label: 'Multiplayer', icon: Globe },
            { id: 'local', label: 'Local 2P', icon: Swords },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setMode(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                  mode === tab.id
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Player names */}
        <div className="mt-4 space-y-3">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              {mode === 'multiplayer' && mpAction === 'join' ? 'Your Team Name' : 'Team 1 Name'}
            </label>
            <input
              type="text"
              maxLength={22}
              value={p1Name}
              onChange={(e) => setP1Name(e.target.value)}
              placeholder="Enter custom name..."
              className="mt-1 w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-400"
            />
          </div>

          {mode === 'local' && (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Team 2 Name
              </label>
              <input
                type="text"
                maxLength={22}
                value={p2Name}
                onChange={(e) => setP2Name(e.target.value)}
                placeholder="Enter Player 2 name..."
                className="mt-1 w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-400"
              />
            </div>
          )}

          {mode === 'ai' && (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                AI Difficulty
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      difficulty === d.id
                        ? 'border-amber-400 bg-amber-400/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{d.label}</div>
                    <div className="text-[10px] text-slate-300/80">{d.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {(mode !== 'multiplayer' || mpAction === 'create' || mpAction === 'matchmake') && (
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Match Format (Overs per Innings)
                </label>
                <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                  {[2, 3, 5, 10, 20].map((ov) => (
                    <button
                      key={ov}
                      type="button"
                      onClick={() => setMaxOvers(ov)}
                      className={`rounded-xl border py-2 text-center text-xs font-extrabold transition ${
                        maxOvers === ov
                          ? 'border-amber-300 bg-amber-400 text-slate-950 shadow'
                          : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {ov} OV
                    </button>
                  ))}
                </div>
              </div>

              {pitchConditions.length > 0 && (
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Classroom Pitch Condition
                  </label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPitchCondition('')}
                      className={`rounded-lg border px-2.5 py-1 text-[10px] font-extrabold transition ${
                        !pitchCondition ? 'border-emerald-300 bg-emerald-400 text-slate-950' : 'border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      Random
                    </button>
                    {pitchConditions.map((pc) => (
                      <button
                        key={pc.id}
                        type="button"
                        onClick={() => setPitchCondition(pc.id)}
                        title={pc.desc}
                        className={`rounded-lg border px-2.5 py-1 text-[10px] font-extrabold transition ${
                          pitchCondition === pc.id ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {pc.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {chaosModifiers.length > 0 && (
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
                    Chaos Sandbox Modifiers (Optional)
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {chaosModifiers.map((cm) => {
                      const active = chaosRules.includes(cm.id);
                      if (cm.id === 'boss_mode' && mode !== 'ai') return null;
                      return (
                        <button
                          key={cm.id}
                          type="button"
                          onClick={() => toggleChaosRule(cm.id)}
                          className={`rounded-xl border px-2.5 py-1.5 text-left transition ${
                            active
                              ? 'border-fuchsia-300 bg-fuchsia-500/25 text-white'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <div className="text-[10px] font-black">{active ? '✓ ' : ''}{cm.label}</div>
                          <div className="text-[9px] text-slate-300/80">{cm.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {mode === 'multiplayer' && mpAction === 'matchmake' && (
                <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-100">
                  Matches you live against active real players online! If no one is searching after <strong>10 seconds</strong>, you&apos;ll automatically play against <strong className="text-amber-200">Mirror Squad</strong> (built from your saved Playing XI).
                </div>
              )}

              {mode === 'multiplayer' && mpAction === 'create' && (
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-200">
                  <input
                    type="checkbox"
                    checked={isPublicRoom}
                    onChange={(e) => setIsPublicRoom(e.target.checked)}
                    className="h-4 w-4 accent-amber-400"
                  />
                  List room in Public Open Lobby
                </label>
              )}
            </div>
          )}

          {mode === 'multiplayer' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => setMpAction('matchmake')}
                  className={`rounded-xl border py-2 text-[11px] font-bold transition ${
                    mpAction === 'matchmake'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  Quick Match
                </button>
                <button
                  onClick={() => setMpAction('create')}
                  className={`rounded-xl border py-2 text-[11px] font-bold transition ${
                    mpAction === 'create'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  Create Room
                </button>
                <button
                  onClick={() => {
                    setMpAction('join');
                    onRefreshOpenRooms?.();
                  }}
                  className={`rounded-xl border py-2 text-[11px] font-bold transition ${
                    mpAction === 'join'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  Join / Lobby
                </button>
              </div>

              {mpAction === 'join' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      6-Character Room Code
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                      placeholder="e.g. ARKO26"
                      className="mt-1 w-full rounded-xl border border-sky-400/50 bg-slate-900 px-3.5 py-2.5 text-center font-display text-2xl font-extrabold tracking-[0.28em] text-sky-300 outline-none focus:border-amber-400"
                    />
                  </div>
                  {openRooms.length > 0 && (
                    <div className="space-y-1.5 rounded-xl border border-sky-400/25 bg-black/35 p-2.5">
                      <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-sky-300">
                        <span>Open Classroom Matches</span>
                        <button type="button" onClick={onRefreshOpenRooms} className="underline">Refresh</button>
                      </div>
                      {openRooms.map((r) => (
                        <button
                          key={r.roomCode}
                          type="button"
                          onClick={() => onJoinRoom(r.roomCode, p1Name.trim() || 'Player 2')}
                          className="flex w-full items-center justify-between rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500/30"
                        >
                          <span>{r.hostName} ({r.maxOvers} OV)</span>
                          <span className="font-mono text-amber-300">{r.roomCode} →</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
            {error}
          </div>
        )}

        <button
          disabled={busy || (mode === 'multiplayer' && mpAction === 'join' && joinCode.length !== 6)}
          onClick={() => {
            if (mode === 'multiplayer') {
              if (mpAction === 'matchmake') {
                onStartMatchmake?.(p1Name.trim() || 'Player 1', maxOvers, {
                  pitchCondition: pitchCondition || null,
                  chaosRules,
                });
              } else if (mpAction === 'create') {
                onCreateRoom(p1Name.trim() || 'Player 1', maxOvers, {
                  isPublic: isPublicRoom,
                  pitchCondition: pitchCondition || null,
                  chaosRules,
                });
              } else {
                onJoinRoom(joinCode, p1Name.trim() || 'Player 2');
              }
            } else {
              onStartLocalOrAI({
                mode,
                aiDifficulty: difficulty,
                maxOvers,
                pitchCondition: pitchCondition || null,
                chaosRules,
                player1Name: p1Name.trim() || 'Player 1',
                player2Name: mode === 'local' ? (p2Name.trim() || 'Player 2') : undefined,
              });
            }
          }}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 py-3 font-display text-base font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
          {mode === 'multiplayer'
            ? mpAction === 'matchmake'
              ? 'Find Real Opponent'
              : mpAction === 'create'
                ? 'Generate Room Code'
                : 'Enter Classroom Room'
            : 'Head to the Toss'}
        </button>

        {mode === 'multiplayer' && mpAction === 'join' && onSpectateRoom && (
          <button
            type="button"
            disabled={busy || joinCode.length !== 6}
            onClick={() => onSpectateRoom(joinCode, p1Name.trim() || 'Spectator')}
            className="mt-2 w-full rounded-xl border border-cyan-400/50 bg-cyan-500/15 py-2 text-xs font-extrabold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-40"
          >
            👀 Watch Live as Spectator
          </button>
        )}
      </div>
    </div>
  );
}
