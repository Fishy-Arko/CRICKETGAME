import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { ClassroomScene } from './game3d/ClassroomScene.jsx';
import { IntroSplash } from './components/IntroSplash.jsx';
import { Navbar } from './components/Navbar.jsx';
import { HomeScreen } from './components/HomeScreen.jsx';
import { RegistrationModal } from './components/RegistrationModal.jsx';
import { TossScreen } from './components/TossScreen.jsx';
import { LineupPickerModal } from './components/LineupPickerModal.jsx';
import { MatchHUD } from './components/MatchHUD.jsx';
import {
  EventBanner,
  InningsBreakModal,
  MatchResultModal,
  ScorecardModal,
  SuperOverBreakModal,
} from './components/MatchOverlays.jsx';
import { DrsReviewModal } from './components/DrsReviewModal.jsx';
import { PlayerCardsView } from './components/PlayerCardsView.jsx';
import { ShopView } from './components/ShopView.jsx';
import { LeaderboardView } from './components/LeaderboardView.jsx';
import { StarterLegendModal } from './components/StarterLegendModal.jsx';
import { ManOfTheMatchOverlay } from './components/ManOfTheMatchOverlay.jsx';
import { DailyQuestsModal } from './components/DailyQuestsModal.jsx';
import { AuctionDraftModal } from './components/AuctionDraftModal.jsx';
import { CupBracketModal } from './components/CupBracketModal.jsx';
import { PracticeNetsModal } from './components/PracticeNetsModal.jsx';
import { CardRevealModal } from './components/CardRevealModal.jsx';
import { PackOpenModal } from './components/PackOpenModal.jsx';
import { HowToPlayModal } from './components/HowToPlayModal.jsx';
import { PowerUpBanner } from './components/PowerUpBanner.jsx';
import { RotateOverlay } from './components/RotateOverlay.jsx';
import { MarvelPopupModal } from './components/MarvelPopupModal.jsx';
import { NewYearPopupModal } from './components/NewYearPopupModal.jsx';
import { ReviewModal } from './components/ReviewModal.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { ReviewPopupModal } from './components/ReviewPopupModal.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { AdminBlessingModal } from './components/AdminBlessingModal.jsx';
import { AdminMessageModal } from './components/AdminMessageModal.jsx';
import { FriendsView } from './components/FriendsView.jsx';
import { api, getProfileId, saveProfileSnapshot, switchProfileId } from './services/api.js';
import { clearRoomSession, getSocket, loadRoomSession, saveRoomSession } from './services/socket.js';
import { soundEngine } from './audio/soundEngine.js';
import { triggerHaptic } from './utils/haptics.js';
import { useSwipeNavigation } from './hooks/useSwipeNavigation.js';

const CAMERA_MODES = ['broadcast', 'batting', 'bowler', 'blackboard'];

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [screen, setScreen] = useState('home'); // home | cards | shop | leaderboard | match
  const [profile, setProfile] = useState(null);
  const [teamName, setTeamName] = useState(() => localStorage.getItem('cricket_team_name') || '');
  const [teamEmblem, setTeamEmblem] = useState(() => localStorage.getItem('cricket_team_emblem') || '🦁');
  const [starterClaimedLocal, setStarterClaimedLocal] = useState(
    () => localStorage.getItem('arko_starter_legend_claimed_v1') === '1'
  );
  const [starterDismissed, setStarterDismissed] = useState(false);
  const [marvelPopupSeen, setMarvelPopupSeen] = useState(false);
  const [nyPopupSeen, setNyPopupSeen] = useState(false);
  const [reviewPopupSeen, setReviewPopupSeen] = useState(false);
  const [lowGraphics, setLowGraphics] = useState(() => {
    const saved = localStorage.getItem('cricket_low_gfx');
    if (saved === '1') return true;
    if (saved === '0') return false;
    // Auto-enable Eco 60fps mode on mobile/touch devices to eliminate lag!
    return typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 900);
  });
  const [showPracticeNets, setShowPracticeNets] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authAccount, setAuthAccount] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [guestConfirmed, setGuestConfirmed] = useState(false);
  const [guideTab, setGuideTab] = useState(null); // null | 'bat' | 'bowl' | 'tips'
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [cards, setCards] = useState([]);
  const [shopItems, setShopItems] = useState([]);
  const [achievementsCatalog, setAchievementsCatalog] = useState([]);
  const [tournamentRounds, setTournamentRounds] = useState([]);
  const [kitPresets, setKitPresets] = useState([]);
  const [pitchConditions, setPitchConditions] = useState([]);
  const [chaosModifiers, setChaosModifiers] = useState([]);
  const [quickChatTaunts, setQuickChatTaunts] = useState([]);
  const [streakRewards, setStreakRewards] = useState([100, 140, 180, 220, 280, 360, 500]);
  const [mysteryBoxPrice, setMysteryBoxPrice] = useState(250);
  const [cardPacks, setCardPacks] = useState([]);
  const [powerUpsCatalog, setPowerUpsCatalog] = useState([]);
  const [powerUpNotice, setPowerUpNotice] = useState(null);
  const [packResult, setPackResult] = useState(null);
  const [showQuestsModal, setShowQuestsModal] = useState(false);
  const [showAuctionDraft, setShowAuctionDraft] = useState(false);
  const [showCupBracket, setShowCupBracket] = useState(false);
  const [revealData, setRevealData] = useState(null);
  const [openRooms, setOpenRooms] = useState([]);
  const [serverWaking, setServerWaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [commentaryOn, setCommentaryOn] = useState(true);

  // Match & Multiplayer state
  const [match, setMatch] = useState(null);
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [isSpectator, setIsSpectator] = useState(false);
  const [spectatorCount, setSpectatorCount] = useState(0);
  const [roomCode, setRoomCode] = useState(null);
  const [mySlot, setMySlot] = useState(0);
  const [waitingRoom, setWaitingRoom] = useState(null);
  const [matchmaking, setMatchmaking] = useState(null); // { secondsLeft, playerName, maxOvers, opts }
  const [pendingLocks, setPendingLocks] = useState([false, false]);
  const [moveSeq, setMoveSeq] = useState(1);
  const [opponentConnected, setOpponentConnected] = useState(true);
  const [reactions, setReactions] = useState([]);
  const [pendingInvitesCount, setPendingInvitesCount] = useState(0);
  const [friendsInitialTab, setFriendsInitialTab] = useState('friends');

  // Registration modal
  const [showRegister, setShowRegister] = useState(false);
  const [registerMode, setRegisterMode] = useState('ai');
  const [busy, setBusy] = useState(false);
  const [regError, setRegError] = useState('');

  // Visuals & overlays
  const [cameraMode, setCameraMode] = useState('broadcast');
  const [animEvent, setAnimEvent] = useState(null);
  const [previewEvent, setPreviewEvent] = useState(null);
  const [isAdminPreviewing, setIsAdminPreviewing] = useState(false);
  const [lastReplayBall, setLastReplayBall] = useState(null);
  const [bannerEvent, setBannerEvent] = useState(null);
  const [animationHold, setAnimationHold] = useState(false);
  const [motmSeen, setMotmSeen] = useState(false);
  const [drsTracking, setDrsTracking] = useState(null);
  const [showScorecardModal, setShowScorecardModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const bannerTimerRef = useRef(null);
  const holdTimerRef = useRef(null);
  const matchmakingTimerRef = useRef(null);
  const matchmakingRef = useRef(null);
  const powerUpTimerRef = useRef(null);
  const navHistoryRef = useRef([]);
  const mySlotRef = useRef(0);
  const roomCodeRef = useRef(null);
  const isMultiplayerRef = useRef(false);
  const lastMatchIdRef = useRef(null);
  const lastBallSeqRef = useRef('');

  useEffect(() => { mySlotRef.current = mySlot; }, [mySlot]);
  useEffect(() => { roomCodeRef.current = roomCode; }, [roomCode]);
  useEffect(() => { isMultiplayerRef.current = isMultiplayer; }, [isMultiplayer]);

  const showPowerUpNotice = useCallback((notice, ms = 2400) => {
    setPowerUpNotice(notice);
    if (powerUpTimerRef.current) clearTimeout(powerUpTimerRef.current);
    powerUpTimerRef.current = setTimeout(() => setPowerUpNotice(null), ms);
  }, []);
  const lastDoomBatKeyRef = useRef('');
  const lastDoomBowlKeyRef = useRef('');
  const lastMarvelBatKeyRef = useRef('');
  const lastMarvelBowlKeyRef = useRef('');

  const navigateTo = useCallback((nextScreen) => {
    setScreen((prev) => {
      if (prev === nextScreen) return prev;
      if (prev !== 'match') {
        navHistoryRef.current = [...navHistoryRef.current.slice(-8), prev];
      }
      return nextScreen;
    });
  }, []);

  const toastTimerRef = useRef(null);
  const seenDeclineIdsRef = useRef(new Set());

  const showQuickToast = useCallback((text, durationMs = 4200) => {
    setToastMsg(text);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), durationMs);
  }, []);

  const handleDeclineNotice = useCallback((notice) => {
    if (!notice) return;
    if (notice.id) {
      if (seenDeclineIdsRef.current.has(notice.id)) return;
      seenDeclineIdsRef.current.add(notice.id);
    }
    const text = notice.message || `${notice.byName || 'Your friend'} doesn't want to play right now.`;
    showQuickToast(`❌ ${text}`, 5500);
    if (notice.roomCode && roomCodeRef.current === notice.roomCode) {
      setWaitingRoom((prev) => {
        if (prev && prev.roomCode === notice.roomCode) {
          setShowRegister(false);
          return null;
        }
        return prev;
      });
    }
  }, [showQuickToast]);

  const triggerBallFeedback = useCallback((ball, opts = {}) => {
    if (!ball) return;
    const triggerId = `${Date.now()}_${ball.seq}`;
    const banner = ball.chaosEvent?.type === 'WINDOW_BROKEN'
      ? 'WINDOW BROKEN!'
      : ball.chaosEvent?.type === 'CEILING_FAN_HIT'
        ? 'FAN SMASHED!'
        : ball.chaosEvent?.type === 'PRINCIPAL_ALERT'
          ? 'PRINCIPAL ALERT!'
          : ball.milestone
            ? ball.milestone.title
            : ball.shreyanSlayedGodarko
              ? 'DOOMARKO FALLS!'
              : ball.godarkoEvent
                ? ball.godarkoEvent === 'bowling'
                  ? 'DOOMARKO WICKET!'
                  : 'DOOMARKO SIX!'
                  : ball.unexpectedEvent
                    ? ball.unexpectedEvent.title
                    : ball.isWicket
                  ? `${ball.wicketType.toUpperCase()}!`
                  : ball.missedSix
                    ? 'SWING & MISS!'
                    : ball.runs === 6
                      ? 'MASSIVE SIX!'
                      : ball.runs === 4
                        ? 'CRACKING FOUR!'
                        : ball.isExtra
                          ? ball.extraType.toUpperCase()
                          : ball.toughBall
                            ? 'TOUGH BALL!'
                            : null;

    setAnimEvent({ triggerId, ball, banner, slowMo: false });
    setLastReplayBall(ball);
    setBannerEvent({ triggerId, ball });

    // Hold covering modals & slide bottom controls down so the full 3D animation shines!
    // On a match-winning ball, hold longer so players watch the winning shot/bowl AND the full victory dance!
    const baseHoldMs =
      ball.milestone ||
      ball.chaosEvent?.type === 'WINDOW_BROKEN' ||
      ball.chaosEvent?.type === 'CEILING_FAN_HIT' ||
      ball.unexpectedEvent?.type === 'TEACHER_SCOLDING' ||
      ball.unexpectedEvent?.type === 'PRINCIPAL_PATROL'
        ? 3800
        : ball.unexpectedEvent
          ? 3200
          : ball.shreyanSlayedGodarko || ball.godarkoEvent === 'bowling'
            ? 3400
            : ball.isWicket
              ? 2900
              : ball.overEnded || ball.runs >= 4
                ? 2400
                : 1800;
    const holdMs = opts?.isMatchEnd ? Math.max(baseHoldMs, 6400) : baseHoldMs;

    setAnimationHold(true);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      setAnimationHold(false);
    }, holdMs);

    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => {
      setBannerEvent(null);
    }, Math.max(2400, holdMs - 200));

    // Crazy Stadium SFX + Haptic Vibrations + Glass Shatter + School Bell!
    if (ball.chaosEvent?.type === 'WINDOW_BROKEN') {
      soundEngine.batCrack(1.0);
      soundEngine.glassShatter();
      triggerHaptic('window');
    } else if (ball.chaosEvent?.type === 'PRINCIPAL_ALERT') {
      soundEngine.schoolBell();
      soundEngine.sixCelebration();
      triggerHaptic('teacher');
    } else if (ball.chaosEvent?.type === 'CEILING_FAN_HIT') {
      soundEngine.glassShatter();
      soundEngine.airHorn(0.12);
      triggerHaptic('window');
    } else if (ball.unexpectedEvent) {
      const ut = ball.unexpectedEvent.type;
      if (ut === 'TEACHER_SCOLDING' || ut === 'PRINCIPAL_PATROL' || ut === 'RECESS_BELL') soundEngine.schoolBell();
      else if (ut === 'POWER_CUT') soundEngine.powerCut();
      else if (ut === 'WATER_BOTTLE_SAVE') soundEngine.bottleClang();
      else soundEngine.whistleAlert();
      if (ball.runs === 6) soundEngine.airHorn(0.25);
      triggerHaptic(ut === 'TEACHER_SCOLDING' || ut === 'PRINCIPAL_PATROL' ? 'teacher' : 'crack');
    } else if (ball.milestone) {
      soundEngine.milestoneFanfare();
      triggerHaptic('six');
    } else if (ball.shreyanSlayedGodarko || ball.godarkoEvent) {
      soundEngine.godarkoFanfare();
      triggerHaptic('window');
    } else if (ball.isWicket) {
      soundEngine.wicketShatter();
      triggerHaptic('wicket');
    } else if (ball.missedSix) {
      soundEngine.swingAndMiss();
    } else if (ball.runs === 6) {
      soundEngine.sixCelebration();
      triggerHaptic('six');
    } else if (ball.runs === 4) {
      soundEngine.fourCelebration();
      triggerHaptic('four');
    } else if (ball.runs >= 1) {
      soundEngine.batCrack(0.65);
      triggerHaptic('crack');
    } else {
      soundEngine.pitchBounce();
    }

    // Energetic spoken commentary for ALL major moments, streaks, target pressure & unexpected comedy!
    if (
      ball.unexpectedEvent ||
      ball.chaosEvent ||
      ball.milestone ||
      ball.shreyanSlayedGodarko ||
      ball.godarkoEvent ||
      ball.isWicket ||
      ball.missedSix ||
      ball.runs >= 4 ||
      ball.overEnded
    ) {
      soundEngine.speak(ball.commentary, {
        urgent: true,
        rate: ball.chaosEvent?.type === 'WINDOW_BROKEN' || ball.milestone ? 1.1 : 1.17,
        pitch: ball.isWicket || ball.runs === 6 || ball.chaosEvent ? 1.2 : 1.08,
      });
    }

    if (ball.overEnded) {
      showQuickToast('Over Complete! Strike rotated to the other end.');
    } else if (ball.strikeRotated && !ball.isWicket) {
      showQuickToast('Strike rotated!');
    }

    // Show Power-Up trigger pop-ups (Critical Strike +4 / Shield Saved / Second Chance / Expiry!)
    if (Array.isArray(ball.powerUpEvents) && ball.powerUpEvents.length > 0) {
      const ev0 = ball.powerUpEvents[0];
      soundEngine.powerUpActivate(ev0.id);
      showPowerUpNotice({ icon: ev0.id === 'shield' ? 'shield' : ev0.id === 'second_chance' ? 'rotate-ccw' : 'sparkles', title: ev0.label, color: '#fde047' }, 2400);
    } else if (Array.isArray(ball.expiredPowerUps) && ball.expiredPowerUps.length > 0) {
      soundEngine.powerUpExpire();
      showQuickToast(`${ball.expiredPowerUps[0].name} expired.`);
    }

    // Trigger energetic spoken target announcement when innings 1 finishes!
  }, [showQuickToast]);

  const refreshProfile = useCallback(async (displayName) => {
    const wakeTimer = setTimeout(() => setServerWaking(true), 1200);
    try {
      const data = await api.initProfile(displayName);
      setProfile(data.profile);
      setCards(data.cards || []);
      setShopItems(data.shopItems || []);
      if (data.achievementsCatalog) setAchievementsCatalog(data.achievementsCatalog);
      if (data.tournamentRounds) setTournamentRounds(data.tournamentRounds);
      if (data.kitPresets) setKitPresets(data.kitPresets);
      if (data.pitchConditions) setPitchConditions(data.pitchConditions);
      if (data.chaosModifiers) setChaosModifiers(data.chaosModifiers);
      if (data.quickChatTaunts) setQuickChatTaunts(data.quickChatTaunts);
      if (data.streakRewards) setStreakRewards(data.streakRewards);
      if (data.mysteryBoxPrice) setMysteryBoxPrice(data.mysteryBoxPrice);
      if (data.cardPacks) setCardPacks(data.cardPacks);
      if (data.powerUpsCatalog) setPowerUpsCatalog(data.powerUpsCatalog);
      if (!teamName && data.profile?.displayName && data.profile.displayName !== 'Challenger') {
        setTeamName(data.profile.displayName);
      }
      api.authStatus()
        .then((ar) => setAuthAccount(ar?.account || null))
        .catch(() => {})
        .finally(() => setAuthChecked(true));
    } catch (err) {
      console.warn('Could not connect to backend API yet:', err.message);
    } finally {
      clearTimeout(wakeTimer);
      setServerWaking(false);
    }
  }, [teamName]);

  // Auto-save full progression snapshot to localStorage so progress survives Render restarts!
  useEffect(() => {
    if (profile?.id) {
      saveProfileSnapshot(profile);
      if (profile.starterLegendClaimed || (profile.matchesPlayed || 0) > 0) {
        localStorage.setItem('arko_starter_legend_claimed_v1', '1');
        setStarterClaimedLocal(true);
      }
    }
  }, [profile]);

  useEffect(() => {
    refreshProfile();
    // Capture browser PWA install prompt for the one-tap "Install App" button!
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live presence heartbeat + auto-check for Admin Arko blessings (+coins) / custom popup messages / ban status!
  const presenceRef = useRef({ screen: 'home', inMatch: false, matchSummary: '' });
  useEffect(() => {
    const inMatch = screen === 'match' && Boolean(match);
    let summary = '';
    if (inMatch && match) {
      const opp = match.players?.[1]?.name || 'AI';
      const ov = match.scoreboard?.oversDisplay || '0.0';
      summary = `vs ${opp} • ${ov} ov`;
    }
    presenceRef.current = { screen, inMatch, matchSummary: summary };
  }, [screen, match]);

  useEffect(() => {
    if (!profile?.id) return;
    const sock = getSocket();
    const joinPresence = () => {
      sock.emit('presence:join', { profileId: profile.id, ...presenceRef.current });
    };
    joinPresence();
    sock.on('connect', joinPresence);
    const check = () => {
      joinPresence();
      api.checkProfileStatus(presenceRef.current).then((res) => {
        if (!res?.ok) return;
        setProfile((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            chalkCoins: Number.isFinite(res.chalkCoins) ? res.chalkCoins : prev.chalkCoins,
            infiniteCoins: Boolean(res.infiniteCoins ?? prev.infiniteCoins),
            adminMeta: res.adminMeta || prev.adminMeta,
          };
        });
      }).catch(() => {});
      api.getFriendsOverview().then((fr) => {
        if (Array.isArray(fr?.invites)) setPendingInvitesCount(fr.invites.length);
        if (Array.isArray(fr?.notices)) fr.notices.forEach((n) => handleDeclineNotice(n));
      }).catch(() => {});
    };
    check();
    const timer = setInterval(check, 25_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      sock.off('connect', joinPresence);
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(timer);
    };
  }, [profile?.id, screen, handleDeclineNotice]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, []);

  const handleToggleOrientation = useCallback(async (mode) => {
    soundEngine.click();
    localStorage.setItem('cricket_pref_orientation', mode);
    window.dispatchEvent(new Event('cricket-orientation-pref'));

    if (mode === 'landscape') {
      try {
        const el = document.documentElement;
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          if (el.requestFullscreen) await el.requestFullscreen();
          else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
        }
        if (window.screen?.orientation?.lock) {
          await window.screen.orientation.lock('landscape');
          showQuickToast('Switched to Landscape Mode!');
          return;
        }
      } catch {
        // Fallback hint when browser restricts programmatic lock (e.g. iOS Safari or desktop)
      }
      showQuickToast('Rotate your phone sideways for Landscape Mode!');
      return;
    }

    // Portrait mode
    try {
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock('portrait');
      } else {
        window.screen?.orientation?.unlock?.();
      }
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      }
      showQuickToast('Switched to Portrait Mode!');
      return;
    } catch {
      try {
        window.screen?.orientation?.unlock?.();
        if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
      } catch {}
    }
    showQuickToast('Rotate your phone upright for Portrait Mode!');
  }, [showQuickToast]);

  const handleSaveTeamName = useCallback(() => {
    const clean = teamName.trim().slice(0, 22);
    if (!clean) return;
    localStorage.setItem('cricket_team_name', clean);
    api.updateProfile({ displayName: clean }).then((res) => {
      if (res.profile) setProfile(res.profile);
    }).catch(() => {});
  }, [teamName]);

  // Single authoritative helper to apply a multiplayer room snapshot cleanly
  const applyRoomState = useCallback((state, explicitSlot = null) => {
    if (!state) return;
    const activeSlot = explicitSlot !== null && explicitSlot !== undefined ? explicitSlot : mySlotRef.current;
    if (explicitSlot !== null && explicitSlot !== undefined) {
      mySlotRef.current = explicitSlot;
      setMySlot(explicitSlot);
    }

    if (state.roomCode) {
      roomCodeRef.current = state.roomCode;
      setRoomCode(state.roomCode);
    }
    if (typeof state.moveSeq === 'number') setMoveSeq(state.moveSeq);
    if (Array.isArray(state.pendingLocks)) setPendingLocks(state.pendingLocks);
    setSpectatorCount(state.spectatorCount || 0);

    const opp = state.players?.find((p, idx) => p && idx !== activeSlot);
    if (opp) setOpponentConnected(opp.connected !== false);

    if (state.status === 'waiting') {
      setWaitingRoom(state);
    } else if (state.match) {
      const incomingMatchId = state.match.matchId;
      if (incomingMatchId && lastMatchIdRef.current && incomingMatchId !== lastMatchIdRef.current) {
        // New match / rematch started — clear all stale UI holds/overlays
        setMotmSeen(false);
        setAnimEvent(null);
        setLastReplayBall(null);
        setDrsTracking(null);
        if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
        setAnimationHold(false);
        setPendingLocks(state.pendingLocks || [false, false]);
        lastBallSeqRef.current = '';
      }
      if (incomingMatchId) lastMatchIdRef.current = incomingMatchId;

      setWaitingRoom(null);
      setShowRegister(false);
      isMultiplayerRef.current = true;
      setIsMultiplayer(true);
      setMatch(state.match);
      if (state.match.status === 'completed' && state.match.result?.reason === 'forfeit') {
        setMotmSeen(true);
      }
      setScreen('match');
    }
  }, []);

  const syncRoomFromServer = useCallback(() => {
    const socket = getSocket();
    const saved = loadRoomSession();
    if (saved?.roomCode && saved?.sessionToken) {
      socket.emit('room:reconnect', saved, (res) => {
        if (res?.ok && res.room) {
          applyRoomState(res.room, res.slot);
          setIsMultiplayer(true);
          isMultiplayerRef.current = true;
          if (res.room.match) setShowIntro(false);
        } else if (res?.error && /expired|not found|invalid/i.test(res.error)) {
          clearRoomSession();
        }
      });
      return;
    }
    if (isMultiplayerRef.current && roomCodeRef.current) {
      socket.emit('room:sync', {}, (res) => {
        if (res?.ok && res.room) applyRoomState(res.room, res.slot);
      });
    }
  }, [applyRoomState]);

  // Socket.IO listeners (registered ONCE using refs so mySlot changes NEVER drop events!)
  useEffect(() => {
    const socket = getSocket();

    const onRoomUpdate = (state) => {
      applyRoomState(state);
    };

    const onTossResult = ({ toss, room }) => {
      soundEngine.coinFlip();
      if (room) applyRoomState(room);
      else setMatch((prev) => (prev ? { ...prev, toss } : prev));
      setTimeout(() => {
        soundEngine.speak(`It is ${toss.result}! ${toss.winnerName} wins the toss!`, { rate: 1.12, pitch: 1.15 });
      }, 900);
    };

    const onMoveLocked = ({ moveSeq: seq, pendingLocks: locks }) => {
      if (typeof seq === 'number') setMoveSeq(seq);
      if (Array.isArray(locks)) setPendingLocks(locks);
      soundEngine.lockIn();
    };

    const onBallResolved = ({ ball, room }) => {
      const ballKey = ball && room?.match ? `${room.match.matchId}_${ball.seq}_${room.moveSeq}` : '';
      if (room) {
        applyRoomState(room);
        if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
        setAnimationHold(false);
        setPendingLocks(room.pendingLocks || [false, false]);
        if (room.match?.status === 'innings_break') {
          const inn1 = room.match.inningsSummaries?.[0];
          if (inn1) {
            setTimeout(() => {
              soundEngine.schoolBell();
              soundEngine.speak(
                `Innings complete! ${inn1.battingTeamName} posted ${inn1.runs} for ${inn1.wickets}! Target set: ${inn1.runs + 1} runs in ${(room.match.maxOvers || 5) * 6} balls!`,
                { urgent: true, rate: 1.1, pitch: 1.12 }
              );
            }, 2600);
          }
        }
        if (room.match?.status === 'completed') {
          setTimeout(() => {
            soundEngine.victoryFanfare();
            const mvp = room.match.result?.mvp;
            soundEngine.speak(
              `${room.match.result?.summary || 'Match over!'} Man of the match is ${mvp?.name || 'the champion'}!`,
              { urgent: true, rate: 1.08, pitch: 1.16 }
            );
          }, 2800);
          refreshProfile();
        }
      }
      if (!ballKey || lastBallSeqRef.current !== ballKey) {
        if (ballKey) lastBallSeqRef.current = ballKey;
        triggerBallFeedback(ball, { isMatchEnd: room?.match?.status === 'completed' });
      }
    };

    const onReaction = (data) => {
      if (data.isTaunt) soundEngine.tauntPop();
      setReactions((prev) => [...prev.slice(-4), data]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.at !== data.at));
      }, 3200);
    };

    const onDisconnected = ({ name, forfeitGraceSec, room }) => {
      if (room) applyRoomState(room);
      setOpponentConnected(false);
      showQuickToast(
        forfeitGraceSec
          ? `${name} disconnected — forfeit win in ${forfeitGraceSec}s if they don't return.`
          : `${name} disconnected. Waiting for reconnection...`
      );
    };

    const onRoomForfeited = ({ winnerSlot, summary, room }) => {
      if (room) applyRoomState(room);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      setAnimationHold(false);
      setPendingLocks([false, false]);
      setMotmSeen(true);
      setScreen('match');
      if (winnerSlot === mySlotRef.current) {
        soundEngine.victoryFanfare();
      }
      if (summary) {
        showQuickToast(`🏳️ ${summary}`);
        soundEngine.speak(summary, { urgent: true, rate: 1.08, pitch: 1.12 });
      }
      refreshProfile();
    };

    const onReconnected = ({ name, room }) => {
      setOpponentConnected(true);
      showQuickToast(`${name} reconnected!`);
      if (room) applyRoomState(room);
    };

    const onDrsResult = ({ tracking, room }) => {
      if (room) applyRoomState(room);
      setDrsTracking(tracking);
      soundEngine.schoolBell();
      soundEngine.speak(
        tracking.overturned
          ? `Decision overturned! ${tracking.batterName} is not out! Review retained!`
          : `Ball tracking confirms hitting stumps! ${tracking.batterName} is out!`,
        { urgent: true, rate: 1.08, pitch: 1.15 }
      );
    };

    const onPowerUpActivated = ({ powerUp, banner, instantReward, room }) => {
      if (room) applyRoomState(room);
      soundEngine.powerUpActivate(powerUp?.id);
      triggerHaptic(powerUp?.id === 'ultimate_power' ? 'window' : 'four');
      showPowerUpNotice({
        icon: powerUp?.icon,
        color: powerUp?.color,
        title: banner || `${powerUp?.name} ACTIVATED!`,
        sub: instantReward?.label || powerUp?.shortDesc,
      });
    };

    const onSocketConnect = () => {
      // Automatically rejoin & resync the live room after ANY mobile network drop or reconnect!
      const saved = loadRoomSession();
      if (saved?.roomCode && saved?.sessionToken) {
        socket.emit('room:reconnect', saved, (res) => {
          if (res?.ok && res.room) {
            applyRoomState(res.room, res.slot);
            if (res.room.match) setShowIntro(false);
          }
        });
      }
    };

    const onMatchmakeMatched = ({ roomCode: rc, slot, sessionToken, opponentName, room } = {}) => {
      if (matchmakingTimerRef.current) {
        clearInterval(matchmakingTimerRef.current);
        matchmakingTimerRef.current = null;
      }
      matchmakingRef.current = null;
      setMatchmaking(null);
      setBusy(false);
      if (rc && sessionToken) saveRoomSession(rc, sessionToken, slot ?? 0);
      setIsSpectator(false);
      setShowRegister(false);
      soundEngine.unlockChime();
      if (room) applyRoomState(room, slot ?? 0);
      showQuickToast(`Matched live against ${opponentName || 'Opponent'}!`);
    };
    socket.on('matchmake:matched', onMatchmakeMatched);
    socket.on('connect', onSocketConnect);
    socket.on('room:update', onRoomUpdate);
    socket.on('powerup:activated', onPowerUpActivated);
    socket.on('toss:result', onTossResult);
    socket.on('move:locked', onMoveLocked);
    socket.on('ball:resolved', onBallResolved);
    socket.on('drs:result', onDrsResult);
    socket.on('room:reaction', onReaction);
    socket.on('player:disconnected', onDisconnected);
    socket.on('player:reconnected', onReconnected);
    socket.on('room:forfeited', onRoomForfeited);

    // Instant Live Sync listeners (zero refresh/tap needed!)
    const onSocialInvite = ({ invite } = {}) => {
      soundEngine.unlockChime();
      if (invite?.fromName) {
        showQuickToast(`⚔️ ${invite.fromName} sent you a Match Request! (${invite.maxOvers || 3} OV)`);
      }
      api.getFriendsOverview().then((fr) => {
        if (Array.isArray(fr?.invites)) setPendingInvitesCount(fr.invites.length);
      }).catch(() => {});
      window.dispatchEvent(new Event('arko-social-sync'));
    };
    const onSocialInviteDeclined = (notice = {}) => {
      handleDeclineNotice(notice);
      api.getFriendsOverview().then((fr) => {
        if (Array.isArray(fr?.invites)) setPendingInvitesCount(fr.invites.length);
        if (Array.isArray(fr?.notices)) fr.notices.forEach((n) => handleDeclineNotice(n));
      }).catch(() => {});
      window.dispatchEvent(new Event('arko-social-sync'));
    };
    const onSocialUpdated = () => {
      api.getFriendsOverview().then((fr) => {
        if (Array.isArray(fr?.invites)) setPendingInvitesCount(fr.invites.length);
        if (Array.isArray(fr?.notices)) fr.notices.forEach((n) => handleDeclineNotice(n));
      }).catch(() => {});
      window.dispatchEvent(new Event('arko-social-sync'));
    };
    const onPresenceChanged = () => {
      window.dispatchEvent(new Event('arko-social-sync'));
    };
    const onAdminBlessing = ({ chalkCoins, gift } = {}) => {
      if (!gift) return;
      soundEngine.godarkoFanfare();
      setProfile((prev) => {
        if (!prev) return prev;
        const prevGifts = Array.isArray(prev.adminMeta?.pendingGifts) ? prev.adminMeta.pendingGifts : [];
        if (prevGifts.some((g) => g.id === gift.id)) return prev;
        return {
          ...prev,
          chalkCoins: Number.isFinite(chalkCoins) ? chalkCoins : prev.chalkCoins,
          adminMeta: {
            ...(prev.adminMeta || {}),
            pendingGifts: [...prevGifts, gift],
          },
        };
      });
    };
    const onAdminMessage = ({ message } = {}) => {
      if (!message) return;
      soundEngine.unlockChime();
      setProfile((prev) => {
        if (!prev) return prev;
        const prevMsgs = Array.isArray(prev.adminMeta?.pendingMessages) ? prev.adminMeta.pendingMessages : [];
        if (prevMsgs.some((m) => m.id === message.id)) return prev;
        return {
          ...prev,
          adminMeta: {
            ...(prev.adminMeta || {}),
            pendingMessages: [...prevMsgs, message],
          },
        };
      });
    };
    const onAdminBan = ({ banned, reason, banExpiresAt, banDurationLabel } = {}) => {
      setProfile((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          adminMeta: {
            ...(prev.adminMeta || {}),
            banned: Boolean(banned),
            banReason: banned ? (reason || 'Suspended by Admin Arko for exploiting bugs.') : '',
            banExpiresAt: banned ? (banExpiresAt || null) : null,
            banDurationLabel: banned ? (banDurationLabel || 'PERMANENT') : '',
          },
        };
      });
    };
    const onAdminCoinsDeducted = ({ chalkCoins, message } = {}) => {
      setProfile((prev) => {
        if (!prev) return prev;
        const prevMsgs = Array.isArray(prev.adminMeta?.pendingMessages) ? prev.adminMeta.pendingMessages : [];
        const nextMsgs = message && !prevMsgs.some((m) => m.id === message.id) ? [...prevMsgs, message] : prevMsgs;
        return {
          ...prev,
          chalkCoins: Number.isFinite(chalkCoins) ? chalkCoins : prev.chalkCoins,
          adminMeta: {
            ...(prev.adminMeta || {}),
            pendingMessages: nextMsgs,
          },
        };
      });
    };
    socket.on('social:invite', onSocialInvite);
    socket.on('social:invite_declined', onSocialInviteDeclined);
    socket.on('social:updated', onSocialUpdated);
    socket.on('presence:changed', onPresenceChanged);
    socket.on('admin:blessing', onAdminBlessing);
    socket.on('admin:coins_deducted', onAdminCoinsDeducted);
    socket.on('admin:message', onAdminMessage);
    socket.on('admin:ban', onAdminBan);

    return () => {
      socket.off('matchmake:matched', onMatchmakeMatched);
      socket.off('connect', onSocketConnect);
      socket.off('room:update', onRoomUpdate);
      socket.off('powerup:activated', onPowerUpActivated);
      socket.off('toss:result', onTossResult);
      socket.off('move:locked', onMoveLocked);
      socket.off('ball:resolved', onBallResolved);
      socket.off('drs:result', onDrsResult);
      socket.off('room:reaction', onReaction);
      socket.off('player:disconnected', onDisconnected);
      socket.off('player:reconnected', onReconnected);
      socket.off('room:forfeited', onRoomForfeited);
      socket.off('social:invite', onSocialInvite);
      socket.off('social:invite_declined', onSocialInviteDeclined);
      socket.off('social:updated', onSocialUpdated);
      socket.off('presence:changed', onPresenceChanged);
      socket.off('admin:blessing', onAdminBlessing);
      socket.off('admin:coins_deducted', onAdminCoinsDeducted);
      socket.off('admin:message', onAdminMessage);
      socket.off('admin:ban', onAdminBan);
    };
  }, [applyRoomState, triggerBallFeedback, refreshProfile, showQuickToast, showPowerUpNotice, handleDeclineNotice]);

  // Resync live multiplayer room whenever a mobile player switches back to the tab/app!
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        syncRoomFromServer();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [syncRoomFromServer]);

  // Auto-attempt landscape orientation lock when entering a live match on Android/PWA
  useEffect(() => {
    if (screen === 'match') {
      try {
        window.screen?.orientation?.lock?.('landscape')?.catch?.(() => {});
      } catch {
        // gracefully ignored on unsupported browsers
      }
    }
  }, [screen]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (powerUpTimerRef.current) clearTimeout(powerUpTimerRef.current);
    };
  }, []);

  // Auto-reconnect on reload
  useEffect(() => {
    syncRoomFromServer();
  }, [syncRoomFromServer]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleCommentary = () => {
    const next = !commentaryOn;
    setCommentaryOn(next);
    soundEngine.setCommentaryEnabled(next);
  };

  const handleToggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    soundEngine.setMusicEnabled(next);
    if (next) soundEngine.click();
  };

  const handleToggleLowGraphics = () => {
    setLowGraphics((prev) => {
      const next = !prev;
      localStorage.setItem('cricket_low_gfx', next ? '1' : '0');
      showQuickToast(next ? 'Battery Saver 3D ON' : 'High-Quality 3D ON');
      return next;
    });
  };

  const handleTeamEmblemChange = (em) => {
    setTeamEmblem(em);
    localStorage.setItem('cricket_team_emblem', em);
    soundEngine.click();
    showQuickToast(`Team Crest: ${em}`);
  };

  const handleReplayLastBall = () => {
    if (!lastReplayBall || animationHold) return;
    soundEngine.click();
    const triggerId = `replay_${Date.now()}`;
    setAnimEvent({ triggerId, ball: lastReplayBall, slowMo: true });
    setAnimationHold(true);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      setAnimationHold(false);
    }, 3400);
    showQuickToast('🎬 Slow-Mo Replay!');
  };

  const handleOpenRegister = (mode) => {
    soundEngine.click();
    setRegisterMode(mode);
    setRegError('');
    setWaitingRoom(null);
    setShowRegister(true);
    if (mode === 'multiplayer') {
      handleStartMatchmake(teamName.trim() || profile?.displayName || 'Player 1', 5, {
        pitchCondition: null,
        chaosRules: [],
      });
    }
  };

  const handleStartLocalOrAI = async ({ mode, aiDifficulty, maxOvers = 5, pitchCondition = null, chaosRules = [], player1Name, player2Name, mirrorOpponent = false }) => {
    setBusy(true);
    setRegError('');
    try {
      const res = await api.createMatch({
        mode,
        aiDifficulty,
        maxOvers,
        pitchCondition,
        chaosRules,
        mirrorOpponent,
        player1Name: player1Name || teamName || 'Team 1',
        player2Name,
        player1TeamIds: profile?.activeTeamIds,
      });
      clearRoomSession();
      isMultiplayerRef.current = false;
      roomCodeRef.current = null;
      mySlotRef.current = 0;
      lastMatchIdRef.current = res.match?.matchId || null;
      lastBallSeqRef.current = '';
      setIsMultiplayer(false);
      setIsSpectator(false);
      setRoomCode(null);
      setMySlot(0);
      setMatch(res.match);
      setShowRegister(false);
      setScreen('match');
      setMotmSeen(false);
      setLastReplayBall(null);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      setAnimationHold(false);
      setAnimEvent(null);
      soundEngine.click();
      if (res.match.pitchCondition) {
        showQuickToast(`Pitch: ${res.match.pitchCondition.label} (${res.match.pitchCondition.badge})`);
      }
    } catch (err) {
      setRegError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const stopMatchmakeTimer = () => {
    if (matchmakingTimerRef.current) {
      clearInterval(matchmakingTimerRef.current);
      matchmakingTimerRef.current = null;
    }
  };

  const launchMirrorSquadFallback = (cfg) => {
    if (!cfg) return;
    stopMatchmakeTimer();
    matchmakingRef.current = null;
    setMatchmaking(null);
    getSocket().emit('matchmake:cancel');
    showQuickToast('No active players right now — playing against Mirror Squad (your saved team)!');
    handleStartLocalOrAI({
      mode: 'ai',
      aiDifficulty: 'Medium',
      maxOvers: cfg?.maxOvers || 5,
      pitchCondition: cfg?.opts?.pitchCondition || null,
      chaosRules: cfg?.opts?.chaosRules || [],
      player1Name: cfg?.playerName || teamName || 'Team 1',
      mirrorOpponent: true,
    });
  };

  const handleCancelMatchmake = () => {
    stopMatchmakeTimer();
    matchmakingRef.current = null;
    setMatchmaking(null);
    setBusy(false);
    setShowRegister(false);
    getSocket().emit('matchmake:cancel');
  };

  const handleMatchmakeFallbackNow = () => {
    const cfg = matchmakingRef.current;
    launchMirrorSquadFallback(cfg);
  };

  const handleStartMatchmake = (playerName, maxOvers = 5, opts = {}) => {
    setBusy(true);
    setRegError('');
    stopMatchmakeTimer();
    const socket = getSocket();
    const cfg = { playerName: playerName || teamName || 'Team 1', maxOvers, opts };
    // Show the Finding Real Player overlay instantly (no flash of Team Setup!)
    matchmakingRef.current = cfg;
    setMatchmaking({ ...cfg, secondsLeft: 10 });
    socket.emit(
      'matchmake:join',
      {
        profileId: getProfileId(),
        playerName: cfg.playerName,
        maxOvers,
        pitchCondition: opts.pitchCondition || null,
        chaosRules: opts.chaosRules || [],
        teamCardIds: profile?.activeTeamIds,
      },
      (res) => {
        setBusy(false);
        if (!res?.ok) {
          matchmakingRef.current = null;
          setMatchmaking(null);
          return setRegError(res?.error || 'Could not start matchmaking.');
        }
        if (res.status === 'matched') {
          stopMatchmakeTimer();
          matchmakingRef.current = null;
          setMatchmaking(null);
          saveRoomSession(res.roomCode, res.sessionToken, res.slot);
          setIsSpectator(false);
          setShowRegister(false);
          soundEngine.unlockChime();
          applyRoomState(res.room, res.slot);
          showQuickToast(`Matched live against ${res.opponentName || 'Opponent'}!`);
          return;
        }
        const startSec = Number(res.timeoutSec) || 10;
        matchmakingRef.current = cfg;
        setMatchmaking({ ...cfg, secondsLeft: startSec });
        matchmakingTimerRef.current = setInterval(() => {
          setMatchmaking((prev) => {
            if (!prev) {
              stopMatchmakeTimer();
              return null;
            }
            if (prev.secondsLeft <= 1) {
              stopMatchmakeTimer();
              setTimeout(() => {
                if (matchmakingRef.current) launchMirrorSquadFallback(matchmakingRef.current);
              }, 0);
              return null;
            }
            return { ...prev, secondsLeft: prev.secondsLeft - 1 };
          });
        }, 1000);
      }
    );
  };

  const handleCreateRoom = (playerName, maxOvers = 5, opts = {}) => {
    setBusy(true);
    setRegError('');
    const socket = getSocket();
    socket.emit(
      'room:create',
      {
        profileId: getProfileId(),
        playerName: playerName || teamName || 'Team 1',
        maxOvers,
        isPublic: opts.isPublic !== false,
        pitchCondition: opts.pitchCondition || null,
        chaosRules: opts.chaosRules || [],
        teamCardIds: profile?.activeTeamIds,
      },
      (res) => {
        setBusy(false);
        if (!res?.ok) return setRegError(res?.error || 'Could not create room.');
        saveRoomSession(res.roomCode, res.sessionToken, res.slot);
        applyRoomState(res.room, res.slot);
      }
    );
  };

  const handleChallengeFriend = useCallback((friend, opts = {}) => {
    const overs = Number(opts.maxOvers) || 3;
    setBusy(true);
    setRegError('');
    setRegisterMode('multiplayer');
    showQuickToast(`Creating room for ${friend?.displayName || 'friend'}...`);
    const socket = getSocket();
    socket.emit(
      'room:create',
      {
        profileId: getProfileId(),
        playerName: teamName || profile?.displayName || 'Team 1',
        maxOvers: overs,
        isPublic: false,
        pitchCondition: opts.pitchCondition || null,
        chaosRules: Array.isArray(opts.chaosRules) ? opts.chaosRules : [],
        teamCardIds: profile?.activeTeamIds,
      },
      async (res) => {
        setBusy(false);
        if (!res?.ok) {
          showQuickToast(res?.error || 'Could not create room.');
          return;
        }
        saveRoomSession(res.roomCode, res.sessionToken, res.slot);
        applyRoomState(res.room, res.slot);
        setShowRegister(true);
        if (opts.tournamentId && opts.matchId) {
          try {
            await api.linkTournamentRoom(opts.tournamentId, opts.matchId, res.roomCode);
          } catch {}
        }
        const targetId = friend?.profileId || friend?.id;
        if (targetId && targetId !== getProfileId()) {
          try {
            await api.sendFriendInvite({
              toProfileId: targetId,
              roomCode: res.roomCode,
              maxOvers: overs,
              tournamentName: opts.tournamentName || '',
            });
            showQuickToast(`Match request sent to ${friend.displayName || 'friend'}! Room: ${res.roomCode}`);
          } catch {}
        }
      }
    );
  }, [teamName, profile, showQuickToast]);

  const handleJoinFriendRoom = (code) => {
    if (!code) return;
    setRegisterMode('multiplayer');
    setShowRegister(true);
    handleJoinRoom(code, teamName || profile?.displayName || 'Team 2');
  };

  const handleRefreshOpenRooms = () => {
    getSocket().emit('rooms:list', {}, (res) => {
      if (res?.ok) setOpenRooms(res.rooms || []);
    });
  };

  const handleJoinRoom = (code, playerName) => {
    setBusy(true);
    setRegError('');
    const socket = getSocket();
    socket.emit(
      'room:join',
      {
        roomCode: code,
        profileId: getProfileId(),
        playerName: playerName || teamName || 'Team 2',
        teamCardIds: profile?.activeTeamIds,
      },
      (res) => {
        setBusy(false);
        if (!res?.ok) return setRegError(res?.error || 'Could not join room.');
        saveRoomSession(res.roomCode, res.sessionToken, res.slot);
        setIsSpectator(false);
        setShowRegister(false);
        applyRoomState(res.room, res.slot);
      }
    );
  };

  const handleSpectateRoom = (code, playerName) => {
    setBusy(true);
    setRegError('');
    const socket = getSocket();
    socket.emit(
      'room:spectate',
      { roomCode: code, playerName: playerName || teamName || 'Spectator' },
      (res) => {
        setBusy(false);
        if (!res?.ok) return setRegError(res?.error || 'Could not spectate room.');
        setIsSpectator(true);
        setShowRegister(false);
        applyRoomState(res.room, -1);
        showQuickToast(`👀 Watching room ${res.roomCode} live!`);
      }
    );
  };

  const handleFlipToss = async (call) => {
    soundEngine.coinFlip();
    if (isMultiplayer) {
      getSocket().emit('toss:flip', { call }, (res) => {
        if (!res?.ok) {
          showQuickToast(res?.error || 'Could not flip toss.');
          syncRoomFromServer();
        }
      });
      return;
    }
    try {
      const res = await api.flipToss(match.matchId, call);
      setMatch(res.match);
      setTimeout(() => {
        soundEngine.speak(`It is ${res.toss.result}! ${res.toss.winnerName} wins the toss!`, { rate: 1.12, pitch: 1.15 });
      }, 950);
      if (res.aiDecision) {
        setTimeout(async () => {
          const decided = await api.decideToss(match.matchId, res.aiDecision);
          setMatch(decided.match);
        }, 1900);
      }
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleDecideToss = async (decision) => {
    soundEngine.click();
    if (isMultiplayer) {
      getSocket().emit('toss:decide', { decision }, (res) => {
        if (!res?.ok) {
          showQuickToast(res?.error || 'Could not apply toss decision.');
          syncRoomFromServer();
        }
      });
      return;
    }
    try {
      const res = await api.decideToss(match.matchId, decision);
      setMatch(res.match);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  // Lineup picker actions
  const handleConfirmOpeners = async (strikerSlot, nonStrikerSlot) => {
    soundEngine.click();
    if (isMultiplayer) {
      getSocket().emit('lineup:openers', { strikerSlot, nonStrikerSlot }, (res) => {
        if (!res?.ok) {
          showQuickToast(res?.error || 'Could not lock openers.');
          syncRoomFromServer();
        }
      });
      return;
    }
    try {
      const res = await api.selectOpeners(match.matchId, strikerSlot, nonStrikerSlot);
      setMatch(res.match);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleConfirmNextBatter = async (batterSlot) => {
    soundEngine.click();
    if (isMultiplayer) {
      getSocket().emit('lineup:nextBatter', { batterSlot }, (res) => {
        if (!res?.ok) {
          showQuickToast(res?.error || 'Could not select batter.');
          syncRoomFromServer();
        }
      });
      return;
    }
    try {
      const res = await api.selectNextBatter(match.matchId, batterSlot);
      setMatch(res.match);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleConfirmBowler = async (bowlerSlot) => {
    soundEngine.click();
    if (isMultiplayer) {
      getSocket().emit('lineup:bowler', { bowlerSlot }, (res) => {
        if (!res?.ok) {
          showQuickToast(res?.error || 'Could not select bowler.');
          syncRoomFromServer();
        }
      });
      return;
    }
    try {
      const res = await api.selectBowler(match.matchId, bowlerSlot);
      setMatch(res.match);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleSubmitMove = async (bowlMove, batMove) => {
    if (isMultiplayer) {
      const payload = { moveSeq, ...(bowlMove || {}), ...(batMove || {}) };
      setBusy(true);
      getSocket().emit('move:submit', payload, (res) => {
        setBusy(false);
        if (!res?.ok) {
          showQuickToast(res?.error || 'Move rejected.');
          syncRoomFromServer();
        }
      });
      return;
    }

    setBusy(true);
    soundEngine.lockIn();
    try {
      const res = await api.playBall(match.matchId, bowlMove, batMove);
      setMatch(res.match);
      if (res.profile) setProfile(res.profile);
      triggerBallFeedback(res.ball, { isMatchEnd: res.match?.status === 'completed' });
      if (Array.isArray(res.newlyUnlockedBadges) && res.newlyUnlockedBadges.length > 0) {
        const badgeNames = res.newlyUnlockedBadges.map((b) => b.title).join(', ');
        setTimeout(() => {
          soundEngine.unlockChime();
          showQuickToast(`Badge Unlocked: ${badgeNames}!`);
        }, 1200);
      } else if (res.ball?.bonusWon) {
        setTimeout(() => {
          soundEngine.unlockChime();
          showQuickToast(`Challenge Won! +${res.ball.bonusWon.reward} Chalk Coins!`);
        }, 1000);
      }
      if (res.match.status === 'innings_break') {
        const inn1 = res.match.inningsSummaries?.[0];
        if (inn1) {
          setTimeout(() => {
            soundEngine.schoolBell();
            soundEngine.speak(
              `Innings complete! ${inn1.battingTeamName} scored ${inn1.runs} for ${inn1.wickets}! Target set: ${inn1.runs + 1} runs in ${(res.match.maxOvers || 5) * 6} balls! Can ${inn1.bowlingTeamName} chase it down?!`,
              { urgent: true, rate: 1.1, pitch: 1.12 }
            );
          }, 2600);
        }
      }
      if (res.match.status === 'super_over_break') {
        setTimeout(() => {
          soundEngine.milestoneFanfare();
          soundEngine.speak('Match tied! We are going to a sudden-death Super Over! Six balls, two wickets!', { urgent: true, rate: 1.12, pitch: 1.2 });
        }, 2500);
      }
      if (res.match.status === 'completed') {
        setTimeout(() => {
          soundEngine.victoryFanfare();
          const mvp = res.match.result?.mvp;
          soundEngine.speak(
            `${res.match.result?.summary || 'Match over!'} Man of the match is ${mvp?.name || 'the champion'}!`,
            { urgent: true, rate: 1.08, pitch: 1.16 }
          );
        }, 2800);
      }
    } catch (err) {
      showQuickToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSetFieldPreset = async (preset) => {
    soundEngine.click();
    if (isMultiplayer) {
      getSocket().emit('match:field', { preset }, (res) => {
        if (!res?.ok) showQuickToast(res?.error || 'Could not change field.');
      });
      return;
    }
    try {
      const res = await api.setFieldPreset(match.matchId, preset);
      setMatch(res.match);
      showQuickToast(`Field set to ${preset.toUpperCase()}!`);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleActivatePowerOver = async (type) => {
    if (isMultiplayer) {
      getSocket().emit('match:powerOver', { type }, (res) => {
        if (!res?.ok) return showQuickToast(res?.error || 'Power Over unavailable.');
        soundEngine.milestoneFanfare();
        showQuickToast(type === 'double_runs' ? '⚡ DOUBLE RUNS OVER!' : '⚡ THUNDER OVER!');
      });
      return;
    }
    try {
      const res = await api.activatePowerOver(match.matchId, type);
      setMatch(res.match);
      soundEngine.milestoneFanfare();
      showQuickToast(
        type === 'double_runs'
          ? '⚡ DOUBLE RUNS OVER! All runs count 2× for 6 balls!'
          : '⚡ THUNDER OVER! Extra wicket firepower for 6 balls!'
      );
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleRequestDrs = async () => {
    soundEngine.schoolBell();
    if (isMultiplayer) {
      getSocket().emit('match:drs', {}, (res) => {
        if (!res?.ok) showQuickToast(res?.error || 'DRS unavailable.');
      });
      return;
    }
    try {
      const res = await api.requestDrs(match.matchId);
      setMatch(res.match);
      setDrsTracking(res.tracking);
      if (res.badge) {
        soundEngine.unlockChime();
        showQuickToast(`Badge Unlocked: ${res.badge.title}!`);
        refreshProfile();
      }
      soundEngine.speak(
        res.tracking.overturned
          ? `Decision overturned! ${res.tracking.batterName} is not out! Review retained!`
          : `Ball tracking confirms hitting stumps! ${res.tracking.batterName} stays out!`,
        { urgent: true, rate: 1.08, pitch: 1.15 }
      );
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleStartSuperOver = async () => {
    soundEngine.milestoneFanfare();
    if (isMultiplayer) {
      getSocket().emit('match:superOver', {}, (res) => {
        if (!res?.ok) {
          showQuickToast(res?.error || 'Could not start Super Over.');
          syncRoomFromServer();
        }
      });
      return;
    }
    try {
      const res = await api.startSuperOver(match.matchId);
      setMatch(res.match);
      setAnimEvent(null);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      setAnimationHold(false);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleNextInnings = async () => {
    soundEngine.click();
    if (isMultiplayer) {
      getSocket().emit('match:nextInnings', {}, (res) => {
        if (!res?.ok) {
          showQuickToast(res?.error || 'Could not start 2nd innings.');
          syncRoomFromServer();
        }
      });
      return;
    }
    const res = await api.nextInnings(match.matchId);
    setMatch(res.match);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    setAnimationHold(false);
    setAnimEvent(null);
  };

  const handleRematch = () => {
    if (isMultiplayer) {
      getSocket().emit('match:rematch');
      showQuickToast('Rematch vote sent! Waiting for opponent...');
      return;
    }
    handleStartLocalOrAI({
      mode: match.mode,
      aiDifficulty: match.aiDifficulty || 'Medium',
      maxOvers: match.maxOvers || 5,
      player1Name: match.players[0].name,
      player2Name: match.players[1].name,
      mirrorOpponent: match.players[1]?.name === 'Mirror Squad',
    });
  };

  const handleExitMatch = useCallback(() => {
    if (isMultiplayer) {
      const shouldForfeit = !isSpectator && match && match.status !== 'completed';
      getSocket().emit(shouldForfeit ? 'room:forfeit' : 'room:leave');
      clearRoomSession();
      if (shouldForfeit) {
        showQuickToast('🏳️ You quit the match. Opponent declared winner.');
      }
    }
    isMultiplayerRef.current = false;
    roomCodeRef.current = null;
    mySlotRef.current = 0;
    lastMatchIdRef.current = null;
    lastBallSeqRef.current = '';
    setMatch(null);
    setIsMultiplayer(false);
    setIsSpectator(false);
    setSpectatorCount(0);
    setLastReplayBall(null);
    setAnimEvent(null);
    setRoomCode(null);
    setMySlot(0);
    setOpponentConnected(true);
    setMotmSeen(false);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    setAnimationHold(false);
    setPendingLocks([false, false]);
    setScreen('home');
    refreshProfile();
  }, [isMultiplayer, isSpectator, match, refreshProfile, showQuickToast]);

  // Mobile center-origin swipe gestures:
  // Center -> Left  = Go Back
  // Center -> Right = Main Menu
  const handleSwipeBack = useCallback(() => {
    if (showIntro || screen === 'match') return;
    if (showScorecardModal) {
      setShowScorecardModal(false);
      showQuickToast('← Back');
      return;
    }
    if (showRegister) {
      if (waitingRoom) getSocket().emit('room:leave');
      setWaitingRoom(null);
      setShowRegister(false);
      showQuickToast('← Back');
      return;
    }
    if (navHistoryRef.current.length > 0) {
      const prev = navHistoryRef.current.pop();
      soundEngine.click();
      setScreen(prev || 'home');
      showQuickToast('← Back');
    } else if (screen !== 'home') {
      soundEngine.click();
      setScreen('home');
      showQuickToast('← Back');
    }
  }, [showIntro, showScorecardModal, showRegister, waitingRoom, screen, showQuickToast]);

  const handleSwipeHome = useCallback(() => {
    if (showIntro || screen === 'match') return;
    setShowScorecardModal(false);
    if (showRegister) {
      if (waitingRoom) getSocket().emit('room:leave');
      setWaitingRoom(null);
      setShowRegister(false);
    }
    if (screen !== 'home') {
      soundEngine.click();
      navHistoryRef.current = [];
      setScreen('home');
      showQuickToast('Main Menu →');
    }
  }, [showIntro, showRegister, waitingRoom, screen, showQuickToast]);

  const swipeHint = useSwipeNavigation({
    enabled: !showIntro && screen !== 'match' && screen !== 'leaderboard',
    onSwipeLeft: handleSwipeBack,
    onSwipeRight: handleSwipeHome,
  });

  const handleSendReaction = (emoji) => {
    getSocket().emit('room:reaction', { emoji });
  };

  const handleSendTaunt = (text) => {
    soundEngine.tauntPop();
    getSocket().emit('room:reaction', { text });
  };

  const handleOpenCrate = async () => {
    const res = await api.openCrate();
    setProfile(res.profile);
    if (res.cards) setCards(res.cards);
    soundEngine.crateOpen();
    setRevealData({ reward: res.reward });
    return res;
  };

  const handleOpenPack = async (packId) => {
    const res = await api.openPack(packId);
    setProfile(res.profile);
    if (res.cards) setCards(res.cards);
    soundEngine.crateOpen();
    setPackResult({ pack: res.pack, pulls: res.pulls || [] });
    return res;
  };

  const handleBuyPowerUp = async (powerUpId, qty = 1) => {
    const res = await api.buyPowerUp(powerUpId, qty);
    setProfile(res.profile);
    soundEngine.unlockChime();
    return res;
  };

  const handleActivatePowerUp = async (powerUpId, actorSlot = 0) => {
    if (isMultiplayer) {
      getSocket().emit('match:activatePowerUp', { powerUpId }, (res) => {
        if (!res?.ok) return showQuickToast(res?.error || 'Could not activate power-up.');
        if (res.profile) setProfile(res.profile);
      });
      return;
    }
    try {
      const res = await api.activatePowerUp(match.matchId, powerUpId, actorSlot);
      setMatch(res.match);
      if (res.profile) setProfile(res.profile);
      soundEngine.powerUpActivate(powerUpId);
      triggerHaptic(powerUpId === 'ultimate_power' ? 'window' : 'four');
      showPowerUpNotice({
        icon: res.activated?.icon,
        color: res.activated?.color,
        title: res.banner,
        sub: res.instantReward?.label || res.activated?.shortDesc,
      });
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleRedeemDust = async (cardId) => {
    const res = await api.redeemDust(cardId);
    setProfile(res.profile);
    if (res.cards) setCards(res.cards);
    soundEngine.godarkoFanfare();
    setRevealData({ card: res.card });
    return res;
  };

  const handleInstallApp = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    await installPromptEvent.userChoice.catch(() => {});
    setInstallPromptEvent(null);
  };

  const handleClaimStreak = async () => {
    try {
      const res = await api.claimStreak();
      setProfile(res.profile);
      soundEngine.unlockChime();
      showQuickToast(`Day ${res.day} Streak Claimed! +${res.reward} Chalk Coins!`);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleStartDraftMatch = async (draftTeamIds) => {
    setShowAuctionDraft(false);
    setBusy(true);
    try {
      const res = await api.createMatch({
        mode: 'ai',
        aiDifficulty: 'Medium',
        maxOvers: 3,
        player1Name: teamName.trim() || profile?.displayName || 'Draft XI',
        player1TeamIds: draftTeamIds,
      });
      clearRoomSession();
      isMultiplayerRef.current = false;
      roomCodeRef.current = null;
      mySlotRef.current = 0;
      lastMatchIdRef.current = res.match?.matchId || null;
      lastBallSeqRef.current = '';
      setIsMultiplayer(false);
      setIsSpectator(false);
      setRoomCode(null);
      setMySlot(0);
      setMatch(res.match);
      setScreen('match');
      setMotmSeen(false);
      setLastReplayBall(null);
      soundEngine.milestoneFanfare();
      showQuickToast('Auction Draft XI ready — head to the Toss!');
    } catch (err) {
      showQuickToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApplyPresetXI = async (preset) => {
    if (!profile) return;
    const owned = cards.filter(
      (c) =>
        (profile.ownedCardIds || []).includes(c.id) ||
        (c.isGodarko && profile.godarkoUnlocked) ||
        (c.isShreyanLegend && profile.shreyanUnlocked)
    );
    let sorted = [...owned];
    if (preset === 'best') sorted.sort((a, b) => b.overall - a.overall);
    else if (preset === 'pace') sorted.sort((a, b) => (b.bowlingStyle === 'pace' ? 100 : 0) + b.bowling - ((a.bowlingStyle === 'pace' ? 100 : 0) + a.bowling));
    else if (preset === 'spin') sorted.sort((a, b) => (b.bowlingStyle === 'spin' ? 100 : 0) + b.bowling - ((a.bowlingStyle === 'spin' ? 100 : 0) + a.bowling));
    else if (preset === 'girls') sorted.sort((a, b) => (b.gender === 'F' ? 100 : 0) + b.overall - ((a.gender === 'F' ? 100 : 0) + a.overall));

    // Respect mutual exclusion by playerGroup
    const chosen = [];
    const seenGroups = new Set();
    for (const c of sorted) {
      if (chosen.length >= 11) break;
      if (c.playerGroup && seenGroups.has(c.playerGroup)) continue;
      if (c.playerGroup) seenGroups.add(c.playerGroup);
      chosen.push(c.id);
    }
    const res = await api.updateProfile({ activeTeamIds: chosen });
    setProfile(res.profile);
    soundEngine.click();
    showQuickToast(`Applied ${preset.toUpperCase()} XI (${chosen.length} players)!`);
  };

  const handleSetCaptain = async (cardId) => {
    try {
      const res = await api.updateProfile({ captainId: cardId });
      setProfile(res.profile);
      soundEngine.unlockChime();
      const cap = cards.find((c) => c.id === cardId);
      showQuickToast(`★ ${cap?.name || 'Player'} named Team Captain!`);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleClaimQuest = async (questId) => {
    try {
      const res = await api.claimQuest(questId);
      setProfile(res.profile);
      soundEngine.unlockChime();
      showQuickToast(`Quest Complete! +${res.reward} Chalk Coins!`);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  // Cards / Shop handlers
  const handleToggleTeamCard = async (cardId) => {
    if (!profile) return;
    const cardObj = cards.find((c) => c.id === cardId);
    const current = new Set(profile.activeTeamIds || []);

    if (current.has(cardId)) {
      if (current.size <= 2) return showQuickToast('Keep at least 2 players in your XI!');
      current.delete(cardId);
    } else {
      // Hierarchy: Legendary (3) > Rare (2) > Common (1)
      const rank = (r) => (r === 'Legendary' ? 3 : r === 'Rare' ? 2 : 1);
      if (cardObj?.playerGroup) {
        const myRank = rank(cardObj.rarity);
        const higherActive = cards.some(
          (other) => other.playerGroup === cardObj.playerGroup && rank(other.rarity) > myRank && current.has(other.id)
        );
        if (higherActive) {
          return showQuickToast(`Cannot use lower-tier ${cardObj.name} while a higher card is in your XI!`);
        }
        cards.forEach((other) => {
          if (other.id !== cardObj.id && other.playerGroup === cardObj.playerGroup && rank(other.rarity) <= myRank) {
            current.delete(other.id);
          }
        });
        if (myRank >= 2) showQuickToast(`Swapped in ${cardObj.rarity} ${cardObj.name}!`);
      }
      if (current.size >= 11) return showQuickToast('Playing XI limit is 11 players.');
      current.add(cardId);
    }
    const res = await api.updateProfile({ activeTeamIds: [...current] });
    setProfile(res.profile);
  };

  const handleBuyCard = async (cardId) => {
    const res = await api.buyCard(cardId);
    setProfile(res.profile);
    if (res.cards) setCards(res.cards);
    soundEngine.godarkoFanfare();
    setRevealData({ card: res.card });
    return res;
  };

  const handleUpgradeCard = async (cardId) => {
    try {
      const res = await api.upgradeCard(cardId);
      setProfile(res.profile);
      if (res.cards) setCards(res.cards);
      soundEngine.unlockChime();
      showQuickToast(`${res.upgradedCard.name} upgraded to Lv ${res.upgradedCard.level}!`);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleStartTournament = async (round = 1) => {
    setBusy(true);
    try {
      const res = await api.startTournament({
        round,
        maxOvers: profile?.tournament?.maxOvers || 3,
        player1Name: teamName.trim() || profile?.displayName || 'My Team',
        player1TeamIds: profile?.activeTeamIds,
      });
      setProfile(res.profile);
      setIsMultiplayer(false);
      setRoomCode(null);
      setMySlot(0);
      setMatch(res.match);
      setShowRegister(false);
      setScreen('match');
      setMotmSeen(false);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      setAnimationHold(false);
      setAnimEvent(null);
      soundEngine.milestoneFanfare();
      showQuickToast(`Classroom Cup ${res.round.stage}: vs ${res.round.opponentName}!`);
    } catch (err) {
      showQuickToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSetTeamKit = async (kit) => {
    try {
      const res = await api.updateProfile({
        teamJerseyColor: kit.primary,
        teamAccentColor: kit.accent,
      });
      if (res.profile) setProfile(res.profile);
      soundEngine.click();
      showQuickToast(`Kit updated: ${kit.label}!`);
    } catch (err) {
      showQuickToast(err.message);
    }
  };

  const handleClaimStarterLegend = async (cardId) => {
    try {
      const res = await api.claimStarterLegend(cardId);
      localStorage.setItem('arko_starter_legend_claimed_v1', '1');
      setStarterClaimedLocal(true);
      if (res.profile) {
        saveProfileSnapshot(res.profile);
        setProfile(res.profile);
      }
      if (res.cards) setCards(res.cards);
      if (res.card) setRevealData({ card: res.card });
      soundEngine.godarkoFanfare();
      showQuickToast(`Welcome, Legendary ${res.card?.name || 'Star'}! Added to your XI!`);
      return res;
    } catch (err) {
      if (/already claimed/i.test(err?.message || '')) {
        localStorage.setItem('arko_starter_legend_claimed_v1', '1');
        setStarterClaimedLocal(true);
        refreshProfile();
        return null;
      }
      throw err;
    }
  };

  const handleBuyItem = async (itemId) => {
    const res = await api.buyItem(itemId);
    setProfile(res.profile);
    if (res.cards) setCards(res.cards);
    soundEngine.unlockChime();
    return res;
  };

  const handleRedeemCode = async (code) => {
    const res = await api.redeemCode(code);
    setProfile(res.profile);
    if (res.cards) setCards(res.cards);
    soundEngine.godarkoFanfare();
    return res;
  };

  const handleEquipTheme = async (themeKey) => {
    const res = await api.updateProfile({ selectedTheme: themeKey });
    setProfile(res.profile);
    soundEngine.click();
  };

  const handleEquipCosmetic = async (cosmeticKey, subType = 'bat') => {
    const payload =
      subType === 'ball'
        ? { selectedBallSkin: cosmeticKey, selectedCosmetic: cosmeticKey }
        : { selectedBatSkin: cosmeticKey, selectedCosmetic: cosmeticKey };
    const res = await api.updateProfile(payload);
    setProfile(res.profile);
    soundEngine.click();
  };

  const handleEquipAbility = async (kind, effectKey) => {
    const payload = kind === 'bat' ? { equippedBatAbility: effectKey } : { equippedBowlAbility: effectKey };
    const res = await api.updateProfile(payload);
    setProfile(res.profile);
    soundEngine.click();
  };

  const godarkoCard = cards.find((c) => c.isGodarko) || null;
  const shreyanCard = cards.find((c) => c.isShreyanLegend) || null;
  const activeTheme = profile?.selectedTheme || match?.theme || 'classic_green';
  const activeBatSkin = profile?.selectedBatSkin || (profile?.selectedCosmetic?.endsWith('_bat') ? profile.selectedCosmetic : 'default_bat');
  const activeBallSkin = profile?.selectedBallSkin || (profile?.selectedCosmetic?.endsWith('_ball') ? profile.selectedCosmetic : 'default_ball');
  const hasGoldBat = activeBatSkin === 'gold_bat';
  const hasNeonBall = activeBallSkin === 'neon_ball';

  // Determine which lineup gate modal to display during an active match
  // Wait for the current ball's 3D animation to finish before covering the screen!
  const sb = match?.scoreboard;

  // Final-Ball Thriller heartbeat SFX!
  const lastThrillerBallRef = useRef('');
  useEffect(() => {
    if (screen !== 'match' || match?.status !== 'active' || !sb?.isFinalBallThriller) return;
    const key = `${match.matchId}_${sb.legalBalls}`;
    if (lastThrillerBallRef.current !== key) {
      lastThrillerBallRef.current = key;
      soundEngine.thrillerBeat();
    }
  }, [screen, match?.matchId, match?.status, sb?.isFinalBallThriller, sb?.legalBalls]);

  // Desktop Pro Keyboard Shortcuts during live matches: R = Replay, C = Camera, S = Scorecard!
  useEffect(() => {
    if (screen !== 'match') return;
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (k === 'c') {
        setCameraMode((prev) => CAMERA_MODES[(CAMERA_MODES.indexOf(prev) + 1) % CAMERA_MODES.length]);
      } else if (k === 's') {
        setShowScorecardModal((v) => !v);
      } else if (k === 'r' && lastReplayBall && !animationHold) {
        handleReplayLastBall();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Dramatic DOOMARKO & Marvel Superhero entrance voice/SFX cues whenever they enter to bat or bowl!
  useEffect(() => {
    if (screen !== 'match' || match?.status !== 'active' || !sb || sb.needsOpeners) return;
    if (sb.striker?.isGodarko && !sb.needsNextBatter) {
      const key = `${match.matchId}_bat_${sb.inningsNumber}_${sb.strikerSlot}`;
      if (lastDoomBatKeyRef.current !== key) {
        lastDoomBatKeyRef.current = key;
        soundEngine.doomEntrance();
        showQuickToast('DOOMARKO: "I AM DOOM."');
      }
    }
    if (sb.bowler?.isGodarko && !sb.needsBowler) {
      const overNum = Math.floor((sb.legalBalls || 0) / 6);
      const key = `${match.matchId}_bowl_${sb.inningsNumber}_${sb.bowlerSlot}_${overNum}`;
      if (lastDoomBowlKeyRef.current !== key) {
        lastDoomBowlKeyRef.current = key;
        soundEngine.doomEntrance();
        showQuickToast('DOOMARKO: "I AM DOOM."');
      }
    }

    const MARVEL_LINES = {
      spider: 'drops from the ceiling on a web!',
      ironman: 'flies down from the sky!',
      thor: 'arrives with a thunderbolt!',
      hulk: 'SMASHES the pitch!',
      scarlet: 'rises from the ground with chaos magic!',
      antman: 'grows from ant-size!',
      captain: 'blazes down with photon power!',
      panther: 'strikes with vibranium energy!',
    };
    if (sb.striker?.marvelTheme && !sb.needsNextBatter) {
      const key = `${match.matchId}_mbat_${sb.inningsNumber}_${sb.strikerSlot}`;
      if (lastMarvelBatKeyRef.current !== key) {
        lastMarvelBatKeyRef.current = key;
        if (sb.striker.marvelTheme === 'hulk') soundEngine.wicketShatter();
        else soundEngine.milestoneFanfare();
        showQuickToast(`⚡ ${sb.striker.name} ${MARVEL_LINES[sb.striker.marvelTheme] || 'enters!'}`);
      }
    }
    if (sb.bowler?.marvelTheme && !sb.needsBowler) {
      const overNum = Math.floor((sb.legalBalls || 0) / 6);
      const key = `${match.matchId}_mbowl_${sb.inningsNumber}_${sb.bowlerSlot}_${overNum}`;
      if (lastMarvelBowlKeyRef.current !== key) {
        lastMarvelBowlKeyRef.current = key;
        if (sb.bowler.marvelTheme === 'hulk') soundEngine.wicketShatter();
        else soundEngine.milestoneFanfare();
        showQuickToast(`⚡ ${sb.bowler.name} ${MARVEL_LINES[sb.bowler.marvelTheme] || 'enters!'}`);
      }
    }
  }, [screen, match?.matchId, match?.status, sb?.inningsNumber, sb?.striker?.isGodarko, sb?.striker?.marvelTheme, sb?.strikerSlot, sb?.bowler?.isGodarko, sb?.bowler?.marvelTheme, sb?.bowlerSlot, sb?.needsOpeners, sb?.needsNextBatter, sb?.needsBowler, sb?.legalBalls, showQuickToast]);
  let lineupPrompt = null;
  if (screen === 'match' && match?.status === 'active' && sb && !animationHold && !drsTracking && !isSpectator) {
    if (sb.needsOpeners) {
      lineupPrompt = {
        mode: 'openers',
        teamName: sb.battingTeamName,
        candidates: sb.openerCandidates || [],
        canPick: !isMultiplayer || sb.battingTeamSlot === mySlot,
      };
    } else if (sb.needsNextBatter) {
      lineupPrompt = {
        mode: 'nextBatter',
        teamName: sb.battingTeamName,
        candidates: sb.availableBatters || [],
        canPick: !isMultiplayer || sb.battingTeamSlot === mySlot,
      };
    } else if (sb.needsBowler) {
      lineupPrompt = {
        mode: 'bowler',
        teamName: sb.bowlingTeamName,
        candidates: sb.bowlerCandidates || [],
        canPick: !isMultiplayer || sb.bowlingTeamSlot === mySlot,
      };
    }
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-slate-950 text-white">
      {/* OPENING INTRO ANIMATION */}
      {showIntro && <IntroSplash onFinish={() => setShowIntro(false)} />}

      {/* Mobile Rotate-to-Landscape Prompt */}
      <RotateOverlay />

      {/* FULL-SCREEN LIVE 3D CLASSROOM ARENA */}
      <div className="absolute inset-0 z-0">
        <ErrorBoundary
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-emerald-950 via-slate-900 to-amber-950">
              <div className="text-center text-slate-300">
                <div className="chalk-text text-3xl text-amber-200">CRICKET: Classroom Edition</div>
                <p className="mt-1 text-xs">WebGL unavailable — gameplay continues normally.</p>
              </div>
            </div>
          }
        >
          <ClassroomScene
            match={match}
            themeKey={activeTheme}
            animEvent={animEvent}
            previewEvent={previewEvent}
            cameraMode={screen === 'match' ? cameraMode : 'broadcast'}
            goldBat={hasGoldBat}
            neonBall={hasNeonBall}
            batSkin={activeBatSkin}
            ballSkin={activeBallSkin}
            lowGraphics={lowGraphics}
            paused={screen === 'cards' || screen === 'friends' || screen === 'shop' || screen === 'leaderboard'}
          />
        </ErrorBoundary>
      </div>

      {/* Cinematic vignette */}
      <div className="pointer-events-none fixed inset-0 z-10 bg-[radial-gradient(circle_at_center,transparent_48%,rgba(5,9,20,0.68)_100%)]" />

      {/* Top Navigation */}
      {screen !== 'match' && !showIntro && !isAdminPreviewing && (
        <Navbar
          screen={screen}
          onNavigate={(s) => {
            soundEngine.click();
            navigateTo(s);
          }}
          profile={profile}
          onOpenSettings={() => {
            soundEngine.click();
            setShowSettingsModal(true);
          }}
          pendingInvitesCount={pendingInvitesCount}
        />
      )}

      {/* Screens */}
      {screen === 'home' && !showIntro && !isAdminPreviewing && (
        <HomeScreen
          profile={profile}
          kitPresets={kitPresets}
          tournamentRounds={tournamentRounds}
          teamName={teamName}
          teamEmblem={teamEmblem}
          onTeamEmblemChange={handleTeamEmblemChange}
          onTeamNameChange={setTeamName}
          onSaveTeamName={handleSaveTeamName}
          onOpenRegister={handleOpenRegister}
          onOpenCupBracket={() => setShowCupBracket(true)}
          onOpenAuctionDraft={() => setShowAuctionDraft(true)}
          onOpenPracticeNets={() => {
            soundEngine.click();
            setShowPracticeNets(true);
          }}
          onOpenSettings={() => {
            soundEngine.click();
            setShowSettingsModal(true);
          }}
          onOpenAuth={() => {
            soundEngine.click();
            setShowAuthModal(true);
          }}
          authAccount={authAccount}
          onSetTeamKit={handleSetTeamKit}
          onOpenQuests={() => setShowQuestsModal(true)}
          pendingInvitesCount={pendingInvitesCount}
          onOpenFriendInbox={() => {
            soundEngine.click();
            setFriendsInitialTab('inbox');
            navigateTo('friends');
          }}
          onNavigate={(s) => {
            soundEngine.click();
            if (s === 'friends') setFriendsInitialTab('friends');
            navigateTo(s);
          }}
        />
      )}

      {screen === 'cards' && (
        <PlayerCardsView
          profile={profile}
          cards={cards}
          onToggleTeamCard={handleToggleTeamCard}
          onApplyPresetXI={handleApplyPresetXI}
          onSetCaptain={handleSetCaptain}
          onUpgradeCard={handleUpgradeCard}
          onOpenShop={() => navigateTo('shop')}
        />
      )}

      {screen === 'friends' && (
        <FriendsView
          profile={profile}
          initialTab={friendsInitialTab}
          onChallengeFriend={handleChallengeFriend}
          onJoinRoomCode={handleJoinFriendRoom}
          onToast={showQuickToast}
          onInvitesCount={setPendingInvitesCount}
        />
      )}

      {screen === 'shop' && (
        <ShopView
          profile={profile}
          shopItems={shopItems}
          cards={cards}
          godarkoCard={godarkoCard}
          shreyanCard={shreyanCard}
          mysteryBoxPrice={mysteryBoxPrice}
          cardPacks={cardPacks}
          powerUpsCatalog={powerUpsCatalog}
          onRedeemCode={handleRedeemCode}
          onBuyItem={handleBuyItem}
          onBuyCard={handleBuyCard}
          onBuyPowerUp={handleBuyPowerUp}
          onOpenCrate={handleOpenCrate}
          onOpenPack={handleOpenPack}
          onRedeemDust={handleRedeemDust}
          onEquipTheme={handleEquipTheme}
          onEquipCosmetic={handleEquipCosmetic}
          onEquipAbility={handleEquipAbility}
        />
      )}

      {screen === 'leaderboard' && (
        <LeaderboardView
          profile={profile}
          achievementsCatalog={achievementsCatalog}
          onBack={() => navigateTo('home')}
        />
      )}

      {/* Live Match Interface */}
      {screen === 'match' && match && (
        <>
          {match.status === 'toss' && (
            <TossScreen
              match={match}
              mySlot={mySlot}
              isMultiplayer={isMultiplayer}
              opponentConnected={opponentConnected}
              onFlip={handleFlipToss}
              onDecide={handleDecideToss}
              onExit={handleExitMatch}
            />
          )}

          {match.status === 'active' && !lineupPrompt && (
            <MatchHUD
              match={match}
              mySlot={mySlot}
              isMultiplayer={isMultiplayer}
              isSpectator={isSpectator}
              spectatorCount={spectatorCount}
              quickChatTaunts={quickChatTaunts}
              pendingLocks={pendingLocks}
              cameraMode={cameraMode}
              onCycleCamera={() =>
                setCameraMode((prev) => CAMERA_MODES[(CAMERA_MODES.indexOf(prev) + 1) % CAMERA_MODES.length])
              }
              canReplay={Boolean(lastReplayBall)}
              onReplayLastBall={handleReplayLastBall}
              onActivatePowerOver={handleActivatePowerOver}
              onSubmitMove={handleSubmitMove}
              onSetFieldPreset={handleSetFieldPreset}
              onOpenScorecard={() => setShowScorecardModal(true)}
              onOpenGuide={() => setGuideTab(sb?.battingTeamSlot === mySlot ? 'bat' : 'bowl')}
              onExitMatch={handleExitMatch}
              onSendReaction={handleSendReaction}
              onSendTaunt={handleSendTaunt}
              reactions={reactions}
              busy={busy || animationHold}
              animationHold={animationHold}
              muted={muted}
              onToggleMute={handleToggleMute}
              musicOn={musicOn}
              onToggleMusic={handleToggleMusic}
              commentaryOn={commentaryOn}
              onToggleCommentary={handleToggleCommentary}
              opponentConnected={opponentConnected}
              roomCode={roomCode}
              teamEmblem={teamEmblem}
              powerUpsCatalog={powerUpsCatalog}
              powerUpInventory={profile?.powerUpInventory || {}}
              onActivatePowerUp={handleActivatePowerUp}
            />
          )}

          {lineupPrompt && (
            <LineupPickerModal
              mode={lineupPrompt.mode}
              teamName={lineupPrompt.teamName}
              candidates={lineupPrompt.candidates}
              canPick={lineupPrompt.canPick}
              striker={sb?.striker || null}
              isMultiplayer={isMultiplayer}
              onConfirmOpeners={handleConfirmOpeners}
              onConfirmBatter={handleConfirmNextBatter}
              onConfirmBowler={handleConfirmBowler}
              onExit={handleExitMatch}
            />
          )}

          <EventBanner event={bannerEvent} />

          {match.status === 'active' &&
            sb?.canReviewDrs &&
            !drsTracking &&
            !isSpectator &&
            (match.mode === 'local' || (isMultiplayer ? sb.battingTeamSlot === mySlot : sb.battingTeamSlot === 0)) && (
            <div className="pointer-events-auto fixed inset-x-0 top-16 z-[55] flex justify-center px-4 sm:top-20">
              <button
                type="button"
                onClick={handleRequestDrs}
                className="animate-pulse-glow rounded-2xl border-2 border-yellow-300 bg-emerald-700 px-5 py-2 font-display text-xs font-black uppercase tracking-wider text-white shadow-2xl transition hover:scale-105 sm:text-sm"
              >
                REVIEW LBW (DRS • {sb.drsReviews} Left)
              </button>
            </div>
          )}

          {drsTracking && (
            <DrsReviewModal
              tracking={drsTracking}
              onDone={() => setDrsTracking(null)}
            />
          )}

          {(match.status === 'super_over_break' || match.status === 'super_over_inn_break') && !animationHold && (
            <SuperOverBreakModal match={match} onStartSuperOver={handleStartSuperOver} />
          )}

          {match.status === 'innings_break' && !animationHold && (
            <InningsBreakModal match={match} onNextInnings={handleNextInnings} onExit={handleExitMatch} />
          )}

          {match.status === 'completed' && !animationHold && !motmSeen && (
            <ManOfTheMatchOverlay
              match={match}
              onContinue={() => setMotmSeen(true)}
            />
          )}

          {match.status === 'completed' && !animationHold && motmSeen && (
            <MatchResultModal
              match={match}
              mySlot={mySlot}
              onNextTournamentRound={(nextRound) => {
                setMotmSeen(false);
                handleStartTournament(nextRound);
              }}
              onRematch={() => {
                setMotmSeen(false);
                if (match.isTournament) {
                  handleStartTournament(match.tournamentRound || 1);
                } else {
                  handleRematch();
                }
              }}
              onHome={() => {
                setMotmSeen(false);
                handleExitMatch();
              }}
            />
          )}

          {showScorecardModal && (
            <ScorecardModal match={match} onClose={() => setShowScorecardModal(false)} />
          )}
        </>
      )}

      {/* Team Registration / Multiplayer Lobby */}
      {showRegister && (
        <RegistrationModal
          initialMode={registerMode}
          defaultName={teamName.trim() || profile?.displayName || 'My Team'}
          pitchConditions={pitchConditions}
          chaosModifiers={chaosModifiers}
          onClose={() => {
            if (matchmaking) {
              handleCancelMatchmake();
            }
            if (waitingRoom) {
              getSocket().emit('room:leave');
              clearRoomSession();
            }
            setWaitingRoom(null);
            setShowRegister(false);
          }}
          onStartLocalOrAI={handleStartLocalOrAI}
          onStartMatchmake={handleStartMatchmake}
          onCancelMatchmake={handleCancelMatchmake}
          onMatchmakeFallbackNow={handleMatchmakeFallbackNow}
          matchmaking={matchmaking}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onSpectateRoom={handleSpectateRoom}
          openRooms={openRooms}
          onRefreshOpenRooms={handleRefreshOpenRooms}
          waitingRoom={waitingRoom}
          busy={busy}
          error={regError}
        />
      )}

      {showQuestsModal && profile && (
        <DailyQuestsModal
          profile={profile}
          streakRewards={streakRewards}
          onClaimStreak={handleClaimStreak}
          onClaimQuest={handleClaimQuest}
          onClose={() => setShowQuestsModal(false)}
        />
      )}

      {showAuctionDraft && (
        <AuctionDraftModal
          cards={cards}
          onStartDraftMatch={handleStartDraftMatch}
          onClose={() => setShowAuctionDraft(false)}
        />
      )}

      {showCupBracket && (
        <CupBracketModal
          profile={profile}
          tournamentRounds={tournamentRounds}
          onStartRound={(r) => {
            setShowCupBracket(false);
            handleStartTournament(r);
          }}
          onClose={() => setShowCupBracket(false)}
        />
      )}

      {showPracticeNets && (
        <PracticeNetsModal
          onTriggerBallAnim={(ev) => setAnimEvent(ev)}
          onClose={() => setShowPracticeNets(false)}
        />
      )}

      {guideTab && (
        <HowToPlayModal
          initialTab={guideTab}
          onClose={() => setGuideTab(null)}
        />
      )}

      {/* Mandatory-First Cross-Device Auth Gate (Login / Register / Guest with Warning!) */}
      {(showAuthModal || (!showIntro && screen === 'home' && authChecked && !authAccount && !guestConfirmed)) && (
        <AuthModal
          account={authAccount}
          defaultRealName={teamName.trim() || ''}
          onSuccess={(res) => {
            if (res?.profile?.id) {
              switchProfileId(res.profile.id);
              setProfile(res.profile);
              if (res.profile.displayName && res.profile.displayName !== 'Challenger') {
                setTeamName(res.profile.displayName);
                localStorage.setItem('cricket_team_name', res.profile.displayName);
              }
              getSocket().emit('presence:join', { profileId: res.profile.id });
            }
            if (res?.account) setAuthAccount(res.account);
            setGuestConfirmed(true);
            setShowAuthModal(false);
            showQuickToast(res?.message || 'Cross-device account synced!');
            refreshProfile();
          }}
          onLogout={() => {
            const newGuestId = `plr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
            switchProfileId(newGuestId);
            setAuthAccount(null);
            setGuestConfirmed(false);
            setShowAuthModal(false);
            showQuickToast('Switched to a fresh guest profile.');
            refreshProfile();
          }}
          onOpenReview={() => {
            setGuestConfirmed(true);
            setShowAuthModal(false);
            setShowReviewModal(true);
          }}
          onClose={() => {
            setGuestConfirmed(true);
            setShowAuthModal(false);
          }}
        />
      )}

      {showReviewModal && (
        <ReviewModal
          defaultTeamName={teamName}
          onPreviewAnimation={(item) => {
            if (!item || item.kind === 'clear') {
              setIsAdminPreviewing(false);
              setPreviewEvent({ id: `clr_${Date.now()}`, kind: 'clear' });
              setAnimEvent(null);
              return;
            }
            setIsAdminPreviewing(true);
            const id = `adm_${item.id}_${Date.now()}`;
            if (item.kind === 'marvel') {
              setAnimEvent(null);
              setPreviewEvent({ id, kind: 'marvel', theme: item.theme, side: item.side || 'bat' });
              if (item.theme === 'hulk') soundEngine.wicketShatter();
              else soundEngine.milestoneFanfare();
            } else if (item.kind === 'dance') {
              setAnimEvent(null);
              setPreviewEvent({ id, kind: 'dance' });
              soundEngine.victoryFanfare();
            } else if (item.kind === 'ball' && item.ball) {
              setPreviewEvent({ id: `clr_${Date.now()}`, kind: 'clear' });
              setAnimEvent({
                triggerId: id,
                slowMo: false,
                banner: item.banner || null,
                ball: {
                  seq: Date.now(),
                  batterName: 'Preview Batter',
                  bowlerName: 'Preview Bowler',
                  commentary: item.label,
                  ...item.ball,
                },
              });
              if (item.ball.chaosEvent?.type === 'WINDOW_BROKEN') soundEngine.glassShatter();
              else if (item.ball.unexpectedEvent) soundEngine.schoolBell();
              else if (item.ball.godarkoEvent || item.ball.shreyanSlayedGodarko) soundEngine.godarkoFanfare();
              else if (item.ball.isWicket) soundEngine.wicketShatter();
              else if (item.ball.runs === 6) soundEngine.sixCelebration();
              else if (item.ball.runs === 4) soundEngine.fourCelebration();
              else soundEngine.batCrack(0.65);
            }
          }}
          onClose={() => {
            setIsAdminPreviewing(false);
            setPreviewEvent({ id: `clr_${Date.now()}`, kind: 'clear' });
            setAnimEvent(null);
            setShowReviewModal(false);
          }}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          muted={muted}
          onToggleMute={handleToggleMute}
          commentaryOn={commentaryOn}
          onToggleCommentary={handleToggleCommentary}
          musicOn={musicOn}
          onToggleMusic={handleToggleMusic}
          lowGraphics={lowGraphics}
          onToggleLowGraphics={handleToggleLowGraphics}
          onSetOrientation={handleToggleOrientation}
          authAccount={authAccount}
          onOpenAuth={() => {
            soundEngine.click();
            setShowAuthModal(true);
          }}
          onOpenGuide={() => {
            soundEngine.click();
            setGuideTab('bat');
          }}
          onOpenReview={() => {
            soundEngine.click();
            setShowReviewModal(true);
          }}
          canInstallApp={Boolean(installPromptEvent)}
          onInstallApp={handleInstallApp}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* Live swipe navigation feedback pill (mobile center swipes) */}
      {swipeHint && (
        <div
          className="pointer-events-none fixed left-1/2 top-1/2 z-[60] -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300/70 bg-slate-950/90 px-5 py-2.5 font-display text-sm font-extrabold text-amber-300 shadow-2xl transition-transform"
          style={{
            transform: `translate(-50%, -50%) scale(${0.88 + swipeHint.progress * 0.16})`,
            opacity: 0.45 + swipeHint.progress * 0.55,
          }}
        >
          {swipeHint.dir === 'left' ? '← Back' : 'Main Menu →'}
        </div>
      )}

      {/* First-Time Login: Free Starter Legendary Card Picker (strictly once per player!) */}
      {!showIntro &&
        screen === 'home' &&
        profile &&
        !profile.starterLegendClaimed &&
        !starterClaimedLocal &&
        !starterDismissed &&
        (profile.matchesPlayed || 0) === 0 && (
        <StarterLegendModal
          cards={cards}
          onClaim={handleClaimStarterLegend}
          onDismiss={() => setStarterDismissed(true)}
        />
      )}

      {/* Marvel Edition Announcement Popup (shows first after Auth gate every time the website is opened!) */}
      {!showIntro &&
        screen === 'home' &&
        (authAccount || guestConfirmed) &&
        !showAuthModal &&
        !marvelPopupSeen &&
        cards.some((c) => c.isMarvelEdition) &&
        !(
          profile &&
          !profile.starterLegendClaimed &&
          !starterClaimedLocal &&
          !starterDismissed &&
          (profile.matchesPlayed || 0) === 0
        ) && (
          <MarvelPopupModal
            cards={cards}
            onPreviewHero={(card, side = null) => {
              if (!card) {
                setIsAdminPreviewing(false);
                setPreviewEvent({ id: `clr_${Date.now()}`, kind: 'clear' });
                setAnimEvent(null);
                return;
              }
              setIsAdminPreviewing(true);
              setAnimEvent(null);
              const targetSide = side || (card.role === 'Bowler' ? 'bowl' : 'bat');
              setPreviewEvent({ id: `mvp_${card.id}_${targetSide}_${Date.now()}`, kind: 'marvel', theme: card.marvelTheme, side: targetSide });
              if (card.marvelTheme === 'hulk') soundEngine.wicketShatter();
              else soundEngine.milestoneFanfare();
            }}
            onCheckItOut={() => {
              setIsAdminPreviewing(false);
              setPreviewEvent({ id: `clr_${Date.now()}`, kind: 'clear' });
              setMarvelPopupSeen(true);
              setNyPopupSeen(true);
              soundEngine.click();
              navigateTo('shop');
            }}
            onClose={() => {
              setIsAdminPreviewing(false);
              setPreviewEvent({ id: `clr_${Date.now()}`, kind: 'clear' });
              setMarvelPopupSeen(true);
            }}
          />
        )}

      {/* Happy New Year 2027 Edition Announcement Popup (shows every time the website is opened!) */}
      {!showIntro &&
        screen === 'home' &&
        marvelPopupSeen &&
        !nyPopupSeen &&
        cards.some((c) => c.isNewYearEdition) &&
        !(
          profile &&
          !profile.starterLegendClaimed &&
          !starterClaimedLocal &&
          !starterDismissed &&
          (profile.matchesPlayed || 0) === 0
        ) && (
          <NewYearPopupModal
            cards={cards}
            onCheckItOut={() => {
              setNyPopupSeen(true);
              soundEngine.click();
              navigateTo('shop');
            }}
            onClose={() => setNyPopupSeen(true)}
          />
        )}

      {/* Review Announcement Popup (shows every visit, right AFTER the Happy New Year 2027 popup!) */}
      {!showIntro &&
        screen === 'home' &&
        nyPopupSeen &&
        !reviewPopupSeen &&
        !showReviewModal &&
        !(
          profile &&
          !profile.starterLegendClaimed &&
          !starterClaimedLocal &&
          !starterDismissed &&
          (profile.matchesPlayed || 0) === 0
        ) && (
          <ReviewPopupModal
            onOpenReview={() => {
              setReviewPopupSeen(true);
              soundEngine.click();
              setShowReviewModal(true);
            }}
            onClose={() => setReviewPopupSeen(true)}
          />
        )}

      {/* Dramatic Card-Flip / Crate Reveal */}
      {revealData && (
        <CardRevealModal
          card={revealData.card}
          reward={revealData.reward}
          onClose={() => setRevealData(null)}
        />
      )}

      {/* Multi-Card Pack Opening Reveal */}
      {packResult && (
        <PackOpenModal
          pack={packResult.pack}
          pulls={packResult.pulls}
          onClose={() => setPackResult(null)}
        />
      )}

      {/* Render Free-Tier Cold-Start Banner */}
      {serverWaking && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-[65] flex justify-center px-3">
          <div className="animate-pulse rounded-full border border-amber-300/60 bg-slate-950/92 px-4 py-1.5 text-center text-xs font-extrabold text-amber-200 shadow-2xl">
            Opening the classroom door... waking server
          </div>
        </div>
      )}

      <PowerUpBanner notice={powerUpNotice} />

      {/* "ADMIN ARKO HAS BLESSED YOU!" Coin Gift Popup (shows once per blessing!) */}
      {!showIntro &&
        !profile?.adminMeta?.banned &&
        Array.isArray(profile?.adminMeta?.pendingGifts) &&
        profile.adminMeta.pendingGifts.length > 0 && (
          <AdminBlessingModal
            gifts={profile.adminMeta.pendingGifts}
            onClaim={async () => {
              const ids = profile.adminMeta.pendingGifts.map((g) => g.id);
              soundEngine.godarkoFanfare();
              setProfile((prev) =>
                prev
                  ? { ...prev, adminMeta: { ...(prev.adminMeta || {}), pendingGifts: [] } }
                  : prev
              );
              try {
                await api.ackBlessings(ids);
              } catch {}
            }}
          />
        )}

      {/* Custom Popup Message sent directly by Admin Arko */}
      {!showIntro &&
        !profile?.adminMeta?.banned &&
        !(Array.isArray(profile?.adminMeta?.pendingGifts) && profile.adminMeta.pendingGifts.length > 0) &&
        Array.isArray(profile?.adminMeta?.pendingMessages) &&
        profile.adminMeta.pendingMessages.length > 0 && (
          <AdminMessageModal
            messages={profile.adminMeta.pendingMessages}
            onAck={async () => {
              const ids = profile.adminMeta.pendingMessages.map((m) => m.id);
              soundEngine.click();
              setProfile((prev) =>
                prev
                  ? { ...prev, adminMeta: { ...(prev.adminMeta || {}), pendingMessages: [] } }
                  : prev
              );
              try {
                await api.ackMessages(ids);
              } catch {}
            }}
          />
        )}

      {/* Full-Screen Server-Enforced Account Ban Notice */}
      {profile?.adminMeta?.banned && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/97 p-6 text-center backdrop-blur-md">
          <div className="max-w-md rounded-3xl border-2 border-rose-500 bg-gradient-to-b from-rose-950 via-slate-950 to-slate-950 p-7 shadow-[0_0_80px_rgba(225,29,72,0.45)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-rose-400 bg-rose-600/25 text-3xl">
              🚫
            </div>
            <h2 className="mt-4 font-display text-3xl font-black text-rose-300">
              ACCOUNT BANNED
            </h2>
            <div className="mt-2 inline-flex items-center rounded-full border border-rose-400/50 bg-rose-500/20 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-rose-200">
              {profile.adminMeta.banDurationLabel || 'PERMANENT'} BAN
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-200">
              {profile.adminMeta.banReason || 'Suspended by Admin Arko for exploiting bugs.'}
            </p>
            <p className="mt-2 text-xs font-bold text-amber-200">
              {profile.adminMeta.banExpiresAt
                ? `Unbans automatically: ${new Date(profile.adminMeta.banExpiresAt).toLocaleString()}`
                : 'Duration: Permanent (until unbanned by Admin Arko)'}
            </p>
            <p className="mt-4 font-mono text-[10px] text-slate-400">
              Player ID: {profile.id}
            </p>
          </div>
        </div>
      )}

      {/* Global Centered Message Popup (all notifications appear dead-center on mobile & desktop!) */}
      {toastMsg && (
        <div className="pointer-events-none fixed inset-0 z-[140] flex items-center justify-center p-4">
          <div className="max-w-sm animate-pop-in rounded-2xl border-2 border-amber-300/80 bg-slate-950/95 px-5 py-3.5 text-center text-sm font-extrabold leading-snug text-amber-100 shadow-[0_16px_50px_rgba(0,0,0,0.85)]">
            {toastMsg}
          </div>
        </div>
      )}
    </div>
  );
}
