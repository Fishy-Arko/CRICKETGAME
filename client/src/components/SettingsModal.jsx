import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  Globe,
  MessageSquarePlus,
  Mic,
  MicOff,
  Music,
  RectangleHorizontal,
  Settings,
  Smartphone,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';

function ToggleRow({ icon: Icon, iconColor = 'text-amber-300', title, subtitle, enabled, onToggle, enabledLabel = 'ON', disabledLabel = 'OFF' }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-left transition hover:border-white/25 hover:bg-white/5 active:scale-[0.99]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
          <Icon className={`h-4 w-4 ${iconColor}`} />
        </span>
        <div className="min-w-0">
          <div className="truncate text-xs font-extrabold text-white">{title}</div>
          <div className="truncate text-[10px] font-medium text-slate-400">{subtitle}</div>
        </div>
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition ${
          enabled
            ? 'bg-emerald-400 text-slate-950 shadow'
            : 'bg-white/10 text-slate-300'
        }`}
      >
        {enabled ? enabledLabel : disabledLabel}
      </span>
    </button>
  );
}

export function SettingsModal({
  muted = false,
  onToggleMute,
  commentaryOn = true,
  onToggleCommentary,
  musicOn = false,
  onToggleMusic,
  lowGraphics = false,
  onToggleLowGraphics,
  onSetOrientation,
  authAccount = null,
  onOpenAuth,
  onOpenGuide,
  onOpenReview,
  canInstallApp = false,
  onInstallApp,
  onClose,
}) {
  const [isLandscape, setIsLandscape] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false
  );

  useEffect(() => {
    const sync = () => setIsLandscape(window.innerWidth > window.innerHeight);
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-dark relative max-h-[90dvh] w-full max-w-md animate-pop-in overflow-y-auto rounded-3xl border border-white/15 p-4 shadow-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 id="settings-modal-title" className="font-display text-lg font-black leading-none text-white">
                Settings
              </h2>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Audio • Display • Account • Support
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-xl bg-white/10 p-1.5 text-slate-300 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Audio & Commentary */}
        <div className="mt-4 space-y-2">
          <div className="px-1 text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">
            Audio &amp; Commentary
          </div>
          <ToggleRow
            icon={muted ? VolumeX : Volume2}
            iconColor={muted ? 'text-rose-300' : 'text-emerald-300'}
            title="Sound Effects"
            subtitle="Bat hits, wickets, crowd cheers & chimes"
            enabled={!muted}
            onToggle={onToggleMute}
          />
          {onToggleCommentary && (
            <ToggleRow
              icon={commentaryOn ? Mic : MicOff}
              iconColor={commentaryOn ? 'text-sky-300' : 'text-slate-400'}
              title="Voice Commentary"
              subtitle="Spoken live commentary during matches"
              enabled={commentaryOn}
              onToggle={onToggleCommentary}
            />
          )}
          {onToggleMusic && (
            <ToggleRow
              icon={Music}
              iconColor={musicOn ? 'text-amber-300' : 'text-slate-400'}
              title="Background Music"
              subtitle="Ambient classroom music loop"
              enabled={musicOn}
              onToggle={onToggleMusic}
            />
          )}
        </div>

        {/* Display & Performance */}
        <div className="mt-4 space-y-2">
          <div className="px-1 text-[10px] font-black uppercase tracking-[0.18em] text-sky-300">
            Display &amp; Performance
          </div>
          {onToggleLowGraphics && (
            <ToggleRow
              icon={Zap}
              iconColor={lowGraphics ? 'text-emerald-300' : 'text-slate-300'}
              title="Battery Saver (Eco 3D)"
              subtitle="Lower 3D resolution for smoother FPS"
              enabled={lowGraphics}
              onToggle={onToggleLowGraphics}
            />
          )}
          {onSetOrientation && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/35 px-3.5 py-2.5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <Smartphone className="h-4 w-4 text-purple-300" />
                </span>
                <div>
                  <div className="text-xs font-extrabold text-white">Screen Layout</div>
                  <div className="text-[10px] font-medium text-slate-400">Switch phone orientation</div>
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-slate-900 p-0.5 ring-1 ring-white/10">
                <button
                  type="button"
                  onClick={() => onSetOrientation('portrait')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold transition ${
                    !isLandscape ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  Port
                </button>
                <button
                  type="button"
                  onClick={() => onSetOrientation('landscape')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold transition ${
                    isLandscape ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <RectangleHorizontal className="h-3 w-3" />
                  Land
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Account, Guide & Review */}
        <div className="mt-4 space-y-2">
          <div className="px-1 text-[10px] font-black uppercase tracking-[0.18em] text-purple-300">
            Account, Guide &amp; Support
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {onOpenAuth && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition hover:bg-white/10 ${
                  authAccount
                    ? 'border-emerald-400/45 bg-emerald-500/10 text-emerald-100'
                    : 'border-cyan-400/45 bg-cyan-500/10 text-cyan-100'
                }`}
              >
                <Globe className={`h-4 w-4 shrink-0 ${authAccount ? 'text-emerald-300' : 'text-cyan-300'}`} />
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold">{authAccount ? 'Synced ✓' : 'Login / Sync'}</div>
                  <div className="truncate text-[10px] text-slate-300/80">
                    {authAccount ? authAccount.identifier : 'Save across devices'}
                  </div>
                </div>
              </button>
            )}
            {onOpenGuide && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGuide();
                }}
                className="flex items-center gap-2.5 rounded-2xl border border-sky-400/35 bg-sky-500/10 px-3 py-2.5 text-left text-sky-100 transition hover:bg-white/10"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-sky-300" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold">How to Play</div>
                  <div className="truncate text-[10px] text-slate-300/80">Batting &amp; bowling guide</div>
                </div>
              </button>
            )}
            {onOpenReview && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReview();
                }}
                className="flex items-center gap-2.5 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-3 py-2.5 text-left text-amber-100 transition hover:bg-white/10 sm:col-span-2"
              >
                <MessageSquarePlus className="h-4 w-4 shrink-0 text-amber-300" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold">Review / Support / Admin Panel</div>
                  <div className="truncate text-[10px] text-slate-300/80">Report bugs, request cards, reset password help, or open Admin</div>
                </div>
              </button>
            )}
          </div>
          {canInstallApp && onInstallApp && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onInstallApp();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-300/80 bg-emerald-400 py-2.5 text-xs font-black text-slate-950 shadow-lg transition hover:brightness-110"
            >
              <Download className="h-4 w-4" />
              Install App on Device
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
