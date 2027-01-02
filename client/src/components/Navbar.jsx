import React from 'react';
import { Coins, Crown, ShoppingBag, Users, Volume2, VolumeX, Home, Trophy, Zap, UserPlus } from 'lucide-react';

export function Navbar({ screen, onNavigate, profile, muted, onToggleMute, lowGraphics = false, onToggleLowGraphics, pendingInvitesCount = 0 }) {
  const navItems = [
    { id: 'home', label: 'Play', icon: Home },
    { id: 'cards', label: 'My Team', icon: Users },
    { id: 'friends', label: 'Friends', icon: UserPlus },
    { id: 'shop', label: 'Shop', icon: ShoppingBag },
    { id: 'leaderboard', label: 'Ranks', icon: Trophy },
  ];

  return (
    <>
      {/* TOP BAR (minimal status strip on mobile; full navbar on sm+ desktop/tablet) */}
      <header className="pointer-events-auto fixed left-0 right-0 top-0 z-40 px-2 pt-2 sm:px-5 sm:pt-3">
        <div className="glass-dark mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-2xl border border-amber-300/15 px-3 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.55)] sm:px-4 sm:py-2">
          {/* Brand */}
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 text-left transition hover:opacity-90"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-yellow-500 to-purple-700 font-display text-base font-extrabold text-slate-950 shadow-lg sm:h-9 sm:w-9 sm:text-lg">
              C
            </div>
            <div>
              <div className="font-display text-xs font-bold leading-none tracking-wide text-white sm:text-sm">
                CRICKET <span className="text-amber-300">CLASSROOM</span>
              </div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-300 sm:text-[10px]">
                Edition
              </div>
            </div>
          </button>

          {/* Desktop / Tablet inline tabs */}
          <nav className="hidden items-center gap-1 rounded-xl bg-white/5 p-1 sm:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.id === 'friends' && pendingInvitesCount > 0 && (
                    <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                      {pendingInvitesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right badges */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {profile?.godarkoUnlocked && (
              <span
                title="DOOMARKO Unlocked!"
                className="hidden items-center gap-1 rounded-full bg-gradient-to-r from-emerald-700 via-purple-700 to-amber-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow md:inline-flex"
              >
                <Crown className="h-3 w-3 text-yellow-200" />
                DOOMARKO
              </span>
            )}

            <div
              className={`flex items-center gap-1 rounded-xl border px-2 py-1 text-xs font-extrabold sm:gap-1.5 sm:px-2.5 ${
                profile?.infiniteCoins
                  ? 'border-yellow-300/70 bg-gradient-to-r from-amber-500/30 to-purple-700/40 text-yellow-200'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
              }`}
            >
              <Coins className="h-3.5 w-3.5 shrink-0" />
              <span>{profile?.infiniteCoins ? '∞' : (profile?.chalkCoins ?? 1200)}</span>
            </div>

            {onToggleLowGraphics && (
              <button
                onClick={onToggleLowGraphics}
                title={lowGraphics ? 'Battery Saver ON (tap for High Quality 3D)' : 'Battery Saver OFF (tap for smoother performance)'}
                aria-label="Toggle battery saver graphics"
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                  lowGraphics ? 'bg-emerald-500/30 text-emerald-200 ring-1 ring-emerald-400/50' : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white"
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION DOCK (< 640px only) */}
      <nav
        aria-label="Mobile Navigation"
        className="pointer-events-auto fixed bottom-0 left-0 right-0 z-40 px-2.5 pt-1 safe-bottom sm:hidden"
      >
        <div className="glass-dark mx-auto grid grid-cols-5 gap-1 rounded-2xl border border-white/15 p-1.5 shadow-[0_-10px_36px_rgba(0,0,0,0.55)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 transition active:scale-95 ${
                  active
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 shadow-lg'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {item.id === 'friends' && pendingInvitesCount > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                      {pendingInvitesCount}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-extrabold tracking-wide">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
