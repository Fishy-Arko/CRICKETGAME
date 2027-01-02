import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BAT_SKINS } from '../data/constants.js';

/**
 * Polished athletic 3D Cricketer rig rendered inside the 3D classroom.
 * Features rounded limbs, sculpted batting pads with straps, collar/neck,
 * helmet brim + face grille, distinct boys/girls styling, DOOMARKO armor/hood/cape,
 * and smooth framerate-independent joint interpolation!
 */
export function CharacterRig({
  role = 'batsman', // batsman | bowler | fielder | umpire | spectator
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  jerseyColor = '#2563eb',
  accentColor = '#60a5fa',
  jerseyNumber = null,
  skinColor = '#d9a06c',
  hairColor = '#1e1b18',
  isGodarko = false,
  marvelTheme = null,
  gender = 'M',
  goldBat = false,
  batSkin = 'default_bat',
  scale = 1,
  animState = 'idle', // idle | runup | run | catch | bowl | bat_defend | bat_drive | bat_loft | celebrate | out | cheer
  animProgressRef = null,
}) {
  const rootRef = useRef();
  const bodyRef = useRef();
  const rightArmRef = useRef();
  const leftArmRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const batRef = useRef();
  const auraRef = useRef();
  const batVfxRef = useRef();
  const capeRef = useRef();
  const ponytailRef = useRef();
  const swingArcRef = useRef();

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const smooth = 1 - Math.exp(-14 * dt);
    const t = state.clock.getElapsedTime();
    const p = animProgressRef?.current ?? 0;

    if (!rootRef.current) return;

    // Gentle breathing idle baseline
    let bob = Math.sin(t * 2.5 + position[0] * 1.1) * 0.022;
    let bodyTiltX = 0;
    let bodyTiltY = 0;
    let bodyTiltZ = 0;
    let rArmX = 0;
    let rArmZ = 0.14;
    let lArmX = 0;
    let lArmZ = -0.14;
    let lLegX = 0;
    let rLegX = 0;
    let batRotX = -0.3;
    let batRotY = 0;
    let batRotZ = 0;

    // Universal joyful victory DANCE animation when a player wins the match!
    if (animState === 'dance') {
      const ph = position[0] * 1.7 + position[2] * 0.4;
      const beat = t * 9.5 + ph;
      bob = Math.abs(Math.sin(beat)) * 0.34;
      bodyTiltZ = Math.sin(beat) * 0.22;
      bodyTiltY = Math.sin(beat * 0.5) * 0.48;
      bodyTiltX = -0.06 + Math.sin(beat * 2) * 0.08;
      rArmX = -2.45 + Math.sin(beat) * 0.85;
      lArmX = -2.45 - Math.sin(beat) * 0.85;
      rArmZ = 0.28 + Math.sin(beat) * 0.42;
      lArmZ = -0.28 - Math.sin(beat) * 0.42;
      lLegX = Math.sin(beat) * 0.52;
      rLegX = -Math.sin(beat) * 0.52;
      batRotX = 0.35 + Math.sin(beat) * 0.4;
      batRotZ = Math.sin(beat * 0.5) * 0.35;
    } else if (role === 'batsman') {
      // Authentic side-on athletic cricket batting stance facing bowler (+Z) with live pre-delivery bat tap!
      const tap = Math.sin(t * 4.4) * 0.04;
      bodyTiltX = 0.16;
      bodyTiltY = -0.3;
      bodyTiltZ = 0.04;
      bob = -0.04 + Math.abs(Math.sin(t * 2.2)) * 0.022;
      rArmX = -0.62 + tap;
      rArmZ = 0.14;
      lArmX = -0.74 + tap * 0.8;
      lArmZ = 0.36;
      batRotX = 0.36 + tap;
      batRotZ = -0.18;
      lLegX = -0.16;
      rLegX = 0.14;

      if (animState === 'bat_defend') {
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = 0.28 * swing;
        rArmX = -0.82 - 0.52 * swing;
        lArmX = -0.78 - 0.48 * swing;
        lLegX = -0.22 * swing;
        rLegX = 0.2 * swing;
        batRotX = 0.08;
      } else if (animState === 'bat_flick') {
        // Wristy leg-side flick across the pads!
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = 0.18 * swing;
        bodyTiltY = -0.45 * swing;
        rArmX = -0.75 - 1.1 * swing;
        lArmX = -0.7 - 0.95 * swing;
        rArmZ = 0.28 * swing;
        batRotX = 0.65 * swing;
        batRotZ = -0.7 * swing;
        lLegX = -0.24 * swing;
      } else if (animState === 'bat_cut') {
        // Back-foot crisp horizontal square cut!
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = -0.06 * swing;
        bodyTiltY = 0.65 * swing;
        bodyTiltZ = 0.12 * swing;
        rArmX = -0.95 - 0.85 * swing;
        rArmZ = 0.65 * swing;
        lArmX = -0.9 - 0.65 * swing;
        batRotZ = 1.15 * swing;
        batRotX = 0.45 * swing;
        rLegX = -0.26 * swing;
      } else if (animState === 'bat_drive') {
        // Classical front-foot cover drive!
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = 0.24 * swing;
        bodyTiltY = 0.42 * swing;
        bodyTiltZ = -0.16 * swing;
        rArmX = -0.55 - 1.56 * swing;
        lArmX = -0.48 - 1.42 * swing;
        lLegX = -0.32 * swing;
        rLegX = 0.28 * swing;
        batRotX = 0.98 * swing;
      } else if (animState === 'bat_sweep') {
        // Athletic kneel-dip slog sweep against SPIN!
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bob = -0.22 * swing;
        bodyTiltX = 0.42 * swing;
        bodyTiltY = -0.78 * swing;
        bodyTiltZ = -0.18 * swing;
        rArmX = -0.8 - 0.95 * swing;
        lArmX = -0.85 - 0.8 * swing;
        rArmZ = 0.48 * swing;
        batRotZ = -1.25 * swing;
        batRotX = 0.72 * swing;
        lLegX = -0.55 * swing;
        rLegX = 0.45 * swing;
      } else if (animState === 'bat_pull') {
        // Ferocious short-ball hook / pull shot against BOUNCER!
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = -0.2 * swing;
        bodyTiltY = -0.92 * swing;
        bodyTiltZ = 0.16 * swing;
        bob = 0.14 * swing;
        rArmX = -1.45 - 0.55 * swing;
        lArmX = -1.4 - 0.5 * swing;
        rArmZ = 0.58 * swing;
        batRotZ = -1.35 * swing;
        batRotX = 0.85 * swing;
      } else if (animState === 'bat_helicopter') {
        // Iconic whipping Helicopter Shot twirl against YORKER / SIX!
        const k = Math.min(1, p);
        const swing = Math.sin(k * Math.PI);
        bodyTiltX = -0.14 * swing;
        bodyTiltY = 0.55 * swing;
        bob = 0.16 * swing;
        rArmX = -0.6 - 2.1 * swing;
        lArmX = -0.5 - 1.9 * swing;
        batRotX = 1.15 * swing;
        batRotY = k * Math.PI * 2.8;
        batRotZ = -0.65 * Math.sin(k * Math.PI * 2);
      } else if (animState === 'bat_loft') {
        // Massive straight-bat lofted SIX!
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = -0.18 * swing;
        bodyTiltY = 0.5 * swing;
        rArmX = -0.45 - 2.42 * swing;
        lArmX = -0.4 - 2.22 * swing;
        bob = 0.2 * swing;
        lLegX = -0.24 * swing;
        rLegX = 0.2 * swing;
        batRotX = 1.45 * swing;
      } else if (animState === 'bat_miss') {
        // Off-balance swing-and-miss stumble!
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = 0.34 * swing;
        bodyTiltY = -0.65 * swing;
        bodyTiltZ = -0.24 * swing;
        rArmX = -0.9 - 1.65 * swing;
        lArmX = -0.8 - 1.4 * swing;
        batRotZ = -0.95 * swing;
        batRotX = 0.9 * swing;
      } else if (animState === 'out') {
        bodyTiltX = -0.34;
        bodyTiltY = 0;
        rArmX = 0.26;
        lArmX = 0.26;
        rArmZ = 0.52;
        lArmZ = -0.52;
      } else if (animState === 'run') {
        lLegX = Math.sin(t * 20) * 0.84;
        rLegX = -Math.sin(t * 20) * 0.84;
        lArmX = -Math.sin(t * 20) * 0.72;
        rArmX = Math.sin(t * 20) * 0.6;
        bodyTiltX = 0.26;
        bodyTiltY = Math.sin(t * 10) * 0.1;
        bob = Math.abs(Math.sin(t * 20)) * 0.11;
        batRotX = 0.62;
      } else if (animState === 'celebrate') {
        bob = Math.abs(Math.sin(t * 7.5)) * 0.24;
        rArmX = -2.65 + Math.sin(t * 12) * 0.18;
        lArmX = -2.45 - Math.sin(t * 12) * 0.18;
        bodyTiltY = Math.sin(t * 3.5) * 0.22;
      }
    } else if (role === 'bowler') {
      if (animState === 'runup') {
        lLegX = Math.sin(t * 17) * 0.72;
        rLegX = -Math.sin(t * 17) * 0.72;
        lArmX = -Math.sin(t * 17) * 0.62;
        rArmX = Math.sin(t * 17) * 0.62;
        bodyTiltX = 0.24;
        bob = Math.abs(Math.sin(t * 17)) * 0.095;
      } else if (animState === 'bowl') {
        const w = Math.min(1, p);
        rArmX = -w * Math.PI * 2.15;
        lArmX = -0.95 + w * 1.5;
        bodyTiltX = 0.16 + Math.sin(w * Math.PI) * 0.28;
        bodyTiltY = Math.sin(w * Math.PI) * 0.34;
        lLegX = Math.sin(w * Math.PI) * 0.62;
        rLegX = -Math.sin(w * Math.PI) * 0.56;
        bob = Math.sin(w * Math.PI) * 0.16;
      } else if (animState === 'run') {
        lLegX = Math.sin(t * 20) * 0.84;
        rLegX = -Math.sin(t * 20) * 0.84;
        lArmX = -Math.sin(t * 20) * 0.72;
        rArmX = Math.sin(t * 20) * 0.6;
        bodyTiltX = 0.26;
        bob = Math.abs(Math.sin(t * 20)) * 0.11;
      } else if (animState === 'celebrate') {
        bob = Math.abs(Math.sin(t * 8.2)) * 0.26;
        rArmX = -2.82;
        lArmX = -2.82;
        bodyTiltZ = Math.sin(t * 8) * 0.08;
      }
    } else if (role === 'spectator') {
      const excited = animState === 'cheer';
      bob = excited ? Math.abs(Math.sin(t * 9 + position[0] * 2)) * 0.26 : Math.sin(t * 2.1 + position[0]) * 0.025;
      rArmX = excited ? -2.6 + Math.sin(t * 14 + position[2]) * 0.35 : -0.26;
      lArmX = excited ? -2.5 - Math.sin(t * 14 + position[2]) * 0.35 : -0.26;
    } else if (role === 'fielder') {
      if (animState === 'catch') {
        bob = Math.abs(Math.sin(t * 8.5)) * 0.48 + 0.18;
        rArmX = -2.92;
        lArmX = -2.92;
        bodyTiltX = -0.18;
      } else if (animState === 'dive') {
        // Athletic full-body forward/horizontal dive along facing direction toward the ball!
        bob = 0.06 + Math.abs(Math.sin(t * 10)) * 0.07;
        bodyTiltX = 1.05;
        bodyTiltZ = 0.25 * Math.sin(t * 4);
        rArmX = -2.9;
        lArmX = -2.75;
        rArmZ = 0.22;
        lArmZ = -0.22;
        lLegX = 0.48;
        rLegX = -0.28;
      } else if (animState === 'throw') {
        // Crisp overarm throwing follow-through back to the stumps!
        const whip = Math.sin(t * 16);
        bodyTiltX = 0.28;
        bodyTiltY = -0.35 + whip * 0.32;
        rArmX = -2.4 + whip * 1.45;
        rArmZ = 0.25;
        lArmX = -0.95;
        lArmZ = -0.45;
        lLegX = -0.42;
        rLegX = 0.38;
        bob = 0.05;
      } else if (animState === 'despair') {
        // Classic cricket hands-on-head reaction after a Four or Six!
        bob = -0.06 + Math.sin(t * 5) * 0.03;
        bodyTiltX = 0.22;
        rArmX = -2.65;
        lArmX = -2.65;
        rArmZ = -0.32;
        lArmZ = 0.32;
      } else if (animState === 'walk_in') {
        // Brisk bowler-runup walk-in crouch on the balls of the feet!
        const step = t * 11 + position[0] * 0.9;
        lLegX = Math.sin(step) * 0.36;
        rLegX = -Math.sin(step) * 0.36;
        lArmX = -0.42 - Math.sin(step) * 0.22;
        rArmX = -0.42 + Math.sin(step) * 0.22;
        bodyTiltX = 0.22;
        bob = Math.abs(Math.sin(step)) * 0.065;
      } else if (animState === 'run') {
        lLegX = Math.sin(t * 19) * 0.78;
        rLegX = -Math.sin(t * 19) * 0.78;
        lArmX = -Math.sin(t * 19) * 0.68;
        rArmX = Math.sin(t * 19) * 0.68;
        bodyTiltX = 0.28;
        bob = Math.abs(Math.sin(t * 19)) * 0.105;
      } else if (animState === 'cheer' || animState === 'celebrate') {
        bob = Math.abs(Math.sin(t * 8.2 + position[0])) * 0.24;
        rArmX = -2.55 + Math.sin(t * 14 + position[2]) * 0.28;
        lArmX = -2.55 - Math.sin(t * 14 + position[2]) * 0.28;
        bodyTiltY = Math.sin(t * 5 + position[0]) * 0.2;
      } else {
        // Ready athletic bounce so fielders feel alive between deliveries!
        const ready = t * 4.4 + position[0] * 1.3;
        bob = Math.abs(Math.sin(ready)) * 0.055;
        bodyTiltX = 0.18 + Math.sin(ready * 0.5) * 0.03;
        bodyTiltZ = Math.sin(ready * 0.5) * 0.04;
        rArmX = -0.42 + Math.sin(ready) * 0.08;
        lArmX = -0.42 + Math.sin(ready) * 0.08;
      }
    } else if (role === 'umpire') {
      if (animState === 'celebrate') {
        rArmX = -Math.PI;
        lArmX = -Math.PI;
      } else if (animState === 'out') {
        rArmX = -Math.PI * 0.96;
        lArmX = 0;
      }
    }

    // Smooth joint interpolation so transitions NEVER snap harshly!
    if (bodyRef.current) {
      bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, bob, smooth);
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, bodyTiltX, smooth);
      bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, bodyTiltY, smooth);
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, bodyTiltZ, smooth);
    }
    if (rightArmRef.current) {
      // Snap only during continuous windmill bowling rotation
      const armLerp = animState === 'bowl' ? 0.65 : smooth;
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rArmX, armLerp);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, rArmZ, smooth);
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, lArmX, smooth);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, lArmZ, smooth);
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, lLegX, smooth);
    if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, rLegX, smooth);
    if (batRef.current) {
      batRef.current.rotation.x = THREE.MathUtils.lerp(batRef.current.rotation.x, batRotX, smooth);
      batRef.current.rotation.y = animState === 'bat_helicopter' ? batRotY : THREE.MathUtils.lerp(batRef.current.rotation.y, 0, smooth);
      batRef.current.rotation.z = THREE.MathUtils.lerp(batRef.current.rotation.z, batRotZ, smooth);
    }
    if (swingArcRef.current) {
      const isPowerShot = ['bat_drive', 'bat_loft', 'bat_pull', 'bat_sweep', 'bat_helicopter', 'bat_cut'].includes(animState);
      swingArcRef.current.visible = isPowerShot && p > 0.08 && p < 0.85;
      swingArcRef.current.rotation.z = t * 14;
      const sc = 0.7 + Math.sin(Math.min(1, p) * Math.PI) * 0.55;
      swingArcRef.current.scale.setScalar(sc);
    }

    // Secondary motion: flowing DOOMARKO cape & girls' ponytail sway!
    if (capeRef.current) {
      capeRef.current.rotation.x = 0.2 + Math.sin(t * 4.2) * 0.08 + (animState === 'run' || animState === 'bat_loft' ? 0.35 : 0);
    }
    if (ponytailRef.current) {
      ponytailRef.current.rotation.z = Math.sin(t * 5.2 + position[0]) * 0.14;
    }

    if (auraRef.current) {
      auraRef.current.rotation.y = t * 2.4;
      const pulse = 1 + Math.sin(t * 5.2) * 0.1;
      auraRef.current.scale.set(pulse, 1, pulse);
    }
    if (batVfxRef.current) {
      batVfxRef.current.children.forEach((child, idx) => {
        if (child.isLight) return;
        const flicker = 0.8 + Math.sin(t * 16 + idx * 1.9) * 0.35;
        child.scale.set(flicker, 1.1 + Math.cos(t * 14 + idx) * 0.35, flicker);
        child.rotation.y = t * (idx % 2 === 0 ? 5 : -5);
      });
    }
  });

  const isGirl = gender === 'F' && !isGodarko && role !== 'umpire';
  const isMarvel = Boolean(marvelTheme) && !isGodarko;
  const marvelPalettes = {
    spider: { shirt: '#dc2626', trim: '#2563eb', trouser: '#1d4ed8', shoe: '#dc2626', sole: '#f8fafc', skin: skinColor, metal: 0.16, emissive: '#7f1d1d', cape: null, scaleMul: 0.93 },
    ironman: { shirt: '#b91c1c', trim: '#facc15', trouser: '#991b1b', shoe: '#facc15', sole: '#0ea5e9', skin: '#facc15', metal: 0.82, emissive: '#7f1d1d', cape: null, scaleMul: 1.04 },
    thor: { shirt: '#1e293b', trim: '#cbd5e1', trouser: '#0f172a', shoe: '#334155', sole: '#38bdf8', skin: skinColor, metal: 0.55, emissive: '#0c4a6e', cape: '#dc2626', scaleMul: 1.06 },
    hulk: { shirt: '#4d7c0f', trim: '#65a30d', trouser: '#6b21a8', shoe: '#4d7c0f', sole: '#365314', skin: '#65a30d', metal: 0.05, emissive: '#14532d', cape: null, scaleMul: 1.24 },
    scarlet: { shirt: '#9f1239', trim: '#fb7185', trouser: '#4c0519', shoe: '#881337', sole: '#f472b6', skin: skinColor, metal: 0.25, emissive: '#881337', cape: '#be123c', scaleMul: 0.93 },
    antman: { shirt: '#27272a', trim: '#ef4444', trouser: '#18181b', shoe: '#991b1b', sole: '#22d3ee', skin: skinColor, metal: 0.45, emissive: '#164e63', cape: null, scaleMul: 0.98 },
    captain: { shirt: '#1d4ed8', trim: '#facc15', trouser: '#1e3a8a', shoe: '#b91c1c', sole: '#facc15', skin: skinColor, metal: 0.38, emissive: '#1e3a8a', cape: null, scaleMul: 0.94 },
    panther: { shirt: '#09090b', trim: '#a855f7', trouser: '#09090b', shoe: '#18181b', sole: '#a855f7', skin: '#09090b', metal: 0.65, emissive: '#3b0764', cape: null, scaleMul: 1.03 },
  };
  const mp = isMarvel ? marvelPalettes[marvelTheme] || null : null;
  const effectiveScale = scale * (mp ? mp.scaleMul : isGirl ? 0.93 : 1);

  const shirt = mp ? mp.shirt : isGodarko ? '#065f46' : role === 'umpire' ? '#f8fafc' : jerseyColor;
  const trim = mp ? mp.trim : isGodarko ? '#facc15' : role === 'umpire' ? '#0f172a' : accentColor;
  // Distinct modern dress codes: Boys wear sleek dark slate/navy trousers w/ side stripe;
  // Girls wear crisp pleated athletic cricket skort/skirt over matching compression shorts!
  const trouser = mp
    ? mp.trouser
    : isGodarko
      ? '#0f172a'
      : role === 'umpire'
        ? '#1e293b'
        : isGirl
          ? '#1e293b'
          : '#0f172a';
  const effectiveSkin = mp ? mp.skin : skinColor;
  const legSkinOrTight = isGirl && !mp ? skinColor : trouser;
  const sleeveCuffColor = isGodarko ? '#facc15' : trim;
  const shoeMain = mp ? mp.shoe : isGodarko ? '#facc15' : isGirl ? '#f8fafc' : '#0f172a';
  const shoeSole = mp ? mp.sole : isGodarko ? '#065f46' : isGirl ? jerseyColor : '#e2e8f0';
  const showPads = role === 'batsman' && marvelTheme !== 'hulk';
  const hasFullMask = isGodarko || marvelTheme === 'ironman' || marvelTheme === 'panther' || marvelTheme === 'spider' || marvelTheme === 'antman';
  const capeColor = isGodarko ? '#064e3b' : mp?.cape || null;

  // Crisp athletic printed jersey number texture (no chunky yellow sticky-note box!)
  const numberTex = useMemo(() => {
    if (jerseyNumber === null || isGodarko || role === 'spectator' || role === 'umpire') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 128, 128);
    ctx.font = '900 84px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.strokeText(String(jerseyNumber), 64, 68);
    ctx.fillStyle = trim || '#f8fafc';
    ctx.fillText(String(jerseyNumber), 64, 68);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [jerseyNumber, isGodarko, role, trim]);

  useEffect(() => () => {
    if (numberTex) numberTex.dispose();
  }, [numberTex]);

  return (
    <group ref={rootRef} position={position} rotation={rotation} scale={effectiveScale}>
      {/* Ground Contact Shadow (grounds players crisply even in Eco Mode!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.45, 20]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      {/* DOOMARKO Golden-Emerald Ground Aura */}
      {isGodarko && (
        <group ref={auraRef} position={[0, 0.06, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.55, 0.94, 32]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.85} side={2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0.9, 1.24, 24]} />
            <meshBasicMaterial color="#10b981" transparent opacity={0.55} side={2} />
          </mesh>
          <pointLight color="#facc15" intensity={3.4} distance={6.5} />
        </group>
      )}

      <group ref={bodyRef}>
        {/* Sculpted Two-Part Athletic Legs + Knee Pads + Crew Socks + Cricket Spikes */}
        {[
          { ref: leftLegRef, x: -0.135, side: -1 },
          { ref: rightLegRef, x: 0.135, side: 1 },
        ].map(({ ref, x, side }, legIdx) => (
          <group key={legIdx} ref={ref} position={[x, 0.72, 0]}>
            {/* Upper thigh (boys: tailored trouser w/ side piping; girls: compression short) */}
            <mesh position={[0, -0.16, 0]} castShadow>
              <cylinderGeometry args={[0.105, 0.092, 0.34, 14]} />
              <meshStandardMaterial color={trouser} roughness={0.56} />
            </mesh>
            {/* Boys side trouser piping stripe */}
            {!isGirl && !isGodarko && role !== 'umpire' && (
              <mesh position={[side * 0.092, -0.32, 0]}>
                <boxGeometry args={[0.018, 0.6, 0.032]} />
                <meshStandardMaterial color={trim} roughness={0.4} />
              </mesh>
            )}
            {/* Lower leg (boys: trouser continuation; girls: bare athletic leg above crew sock!) */}
            <mesh position={[0, -0.44, 0]} castShadow>
              <cylinderGeometry args={[0.088, 0.072, 0.32, 14]} />
              <meshStandardMaterial color={legSkinOrTight} roughness={isGirl ? 0.52 : 0.58} />
            </mesh>
            {/* High sporty white crew sock + team accent band */}
            {role !== 'umpire' && !isGodarko && (
              <group position={[0, -0.54, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.078, 0.072, 0.18, 12]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.62} />
                </mesh>
                <mesh position={[0, 0.075, 0]}>
                  <cylinderGeometry args={[0.08, 0.079, 0.032, 12]} />
                  <meshStandardMaterial color={isGirl ? jerseyColor : trim} roughness={0.42} />
                </mesh>
              </group>
            )}

            {/* Contoured Sculpted Batting Pads with Knee Roll & 3 Straps */}
            {showPads && (
              <group position={[0, -0.32, 0.072]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.105, 0.09, 0.56, 12, 1, false, -Math.PI * 0.5, Math.PI]} />
                  <meshStandardMaterial color={isGodarko ? '#1e293b' : '#f8fafc'} roughness={0.38} />
                </mesh>
                {/* Raised knee roll bolster */}
                <mesh position={[0, 0.12, 0.068]} rotation={[0, 0, Math.PI / 2]}>
                  <capsuleGeometry args={[0.036, 0.13, 6, 10]} />
                  <meshStandardMaterial color={isGodarko ? '#0f172a' : '#e2e8f0'} roughness={0.35} />
                </mesh>
                {[-0.14, 0.0, 0.22].map((sy, si) => (
                  <mesh key={si} position={[0, sy, 0.055]}>
                    <boxGeometry args={[0.195, 0.028, 0.022]} />
                    <meshStandardMaterial color={trim} roughness={0.38} />
                  </mesh>
                ))}
              </group>
            )}

            {/* Sculpted Athletic Cricket Spike Shoe */}
            <mesh position={[0, -0.655, 0.04]} castShadow>
              <boxGeometry args={[0.165, 0.095, 0.27]} />
              <meshStandardMaterial color={shoeMain} roughness={0.42} />
            </mesh>
            {/* Rounded toe box */}
            <mesh position={[0, -0.665, 0.16]} castShadow>
              <sphereGeometry args={[0.082, 10, 8]} />
              <meshStandardMaterial color={shoeMain} roughness={0.38} />
            </mesh>
            {/* Contrast lace stripe */}
            <mesh position={[0, -0.605, 0.08]} rotation={[0.25, 0, 0]}>
              <boxGeometry args={[0.09, 0.015, 0.11]} />
              <meshStandardMaterial color={trim} roughness={0.4} />
            </mesh>
            {/* Cushion midsole */}
            <mesh position={[0, -0.705, 0.055]}>
              <boxGeometry args={[0.18, 0.036, 0.32]} />
              <meshStandardMaterial color={shoeSole} roughness={0.55} />
            </mesh>
          </group>
        ))}

        {/* GIRLS Dress Code: Crisp Pleated Athletic Cricket Skort / Skirt with Accent Hem! */}
        {isGirl && (
          <group position={[0, 0.75, 0]}>
            <mesh position={[0, -0.02, 0]} castShadow>
              <cylinderGeometry args={[0.21, 0.315, 0.27, 20]} />
              <meshStandardMaterial color={mp ? mp.shirt : jerseyColor} roughness={0.46} />
            </mesh>
            <mesh position={[0, -0.145, 0]}>
              <cylinderGeometry args={[0.308, 0.32, 0.032, 20]} />
              <meshStandardMaterial color={mp ? mp.trim : '#f8fafc'} roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.105, 0]}>
              <cylinderGeometry args={[0.29, 0.298, 0.02, 20]} />
              <meshStandardMaterial color={trim} roughness={0.38} />
            </mesh>
          </group>
        )}

        {/* Pelvis / Hip block for natural athletic silhouette */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <cylinderGeometry args={[isGirl ? 0.21 : 0.225, isGirl ? 0.22 : 0.215, 0.18, 14]} />
          <meshStandardMaterial color={isGirl ? jerseyColor : trouser} roughness={0.52} />
        </mesh>

        {/* Sculpted Upper Athletic Torso (broader shoulders for boys/Hulk, fitted waist for girls) */}
        <mesh position={[0, 1.15, 0]} castShadow>
          <cylinderGeometry args={[marvelTheme === 'hulk' ? 0.34 : isGirl ? 0.245 : 0.29, marvelTheme === 'hulk' ? 0.24 : isGirl ? 0.182 : 0.215, 0.62, 16]} />
          <meshStandardMaterial
            color={shirt}
            roughness={mp ? Math.max(0.22, 0.6 - mp.metal * 0.4) : 0.46}
            metalness={mp ? mp.metal : isGodarko ? 0.35 : 0.08}
            emissive={mp ? mp.emissive : isGodarko ? '#064e3b' : '#000000'}
            emissiveIntensity={mp ? 0.28 : isGodarko ? 0.42 : 0}
          />
        </mesh>

        {/* Unique Marvel Chest Emblems (Arc Reactor, Spider, Starburst, Vibranium Stripes, Thor Discs, Ant-Man Core!) */}
        {marvelTheme === 'ironman' && (
          <mesh position={[0, 1.24, 0.265]}>
            <circleGeometry args={[0.075, 16]} />
            <meshBasicMaterial color="#67e8f9" />
          </mesh>
        )}
        {marvelTheme === 'spider' && (
          <group position={[0, 1.22, 0.24]}>
            <mesh>
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshBasicMaterial color="#09090b" />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.068, 0.01, 0]} rotation={[0, 0, s * 0.55]}>
                <boxGeometry args={[0.07, 0.014, 0.014]} />
                <meshBasicMaterial color="#09090b" />
              </mesh>
            ))}
          </group>
        )}
        {marvelTheme === 'captain' && (
          <mesh position={[0, 1.24, 0.24]} rotation={[0, 0, Math.PI / 4]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshBasicMaterial color="#fde047" />
          </mesh>
        )}
        {marvelTheme === 'panther' && (
          <group position={[0, 1.38, 0.215]}>
            {[-0.08, -0.04, 0, 0.04, 0.08].map((dx, i) => (
              <mesh key={i} position={[dx, -Math.abs(dx) * 0.35, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.014, 0.06, 4]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
              </mesh>
            ))}
          </group>
        )}
        {marvelTheme === 'thor' && (
          <group position={[0, 1.24, 0.27]}>
            {[-0.09, 0.09].map((dx, i) => (
              <mesh key={i} position={[dx, 0.06, 0]}>
                <circleGeometry args={[0.045, 12]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
              </mesh>
            ))}
            {[-0.09, 0.09].map((dx, i) => (
              <mesh key={i} position={[dx, -0.08, 0]}>
                <circleGeometry args={[0.04, 12]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
              </mesh>
            ))}
          </group>
        )}
        {marvelTheme === 'antman' && (
          <mesh position={[0, 1.18, 0.265]}>
            <circleGeometry args={[0.055, 12]} />
            <meshBasicMaterial color="#22d3ee" />
          </mesh>
        )}

        {/* Classic Cricket Polo V-Stripe / Chest Band OR Umpire Tie */}
        {role === 'umpire' ? (
          <group position={[0, 1.18, 0.24]}>
            <mesh>
              <boxGeometry args={[0.055, 0.36, 0.02]} />
              <meshStandardMaterial color="#0f172a" roughness={0.5} />
            </mesh>
            {[-0.08, 0.06, -0.2].map((by, bi) => (
              <mesh key={bi} position={[0.07, by, 0]}>
                <sphereGeometry args={[0.016, 8, 8]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
            ))}
          </group>
        ) : (
          <>
            <mesh position={[0, 1.24, 0.008]}>
              <cylinderGeometry args={[isGirl ? 0.256 : 0.288, isGirl ? 0.242 : 0.275, 0.11, 16]} />
              <meshStandardMaterial color={trim} roughness={0.36} metalness={isGodarko ? 0.68 : 0.14} />
            </mesh>
            {/* Team crest badge on left chest */}
            <mesh position={[-0.12, 1.29, 0.248]}>
              <circleGeometry args={[0.042, 12]} />
              <meshStandardMaterial color={isGodarko ? '#facc15' : '#f8fafc'} roughness={0.3} />
            </mesh>
          </>
        )}

        {/* Belt / Athletic Waistband */}
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[isGirl ? 0.205 : 0.222, isGirl ? 0.205 : 0.222, 0.055, 14]} />
          <meshStandardMaterial color={isGodarko ? '#facc15' : isGirl ? trim : '#0f172a'} roughness={0.42} />
        </mesh>

        {/* Neck + Crisp Turned Polo Collar */}
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[0.088, 0.108, 0.15, 12]} />
          <meshStandardMaterial color={isGodarko ? '#475569' : effectiveSkin} roughness={0.52} />
        </mesh>
        <mesh position={[0, 1.465, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.125, 0.028, 8, 18]} />
          <meshStandardMaterial color={trim} roughness={0.38} />
        </mesh>

        {/* Shoulder Pauldrons for DOOMARKO / Iron Man / Thor / Captain Marvel */}
        {(isGodarko || marvelTheme === 'ironman' || marvelTheme === 'thor' || marvelTheme === 'captain') &&
          [-0.31, 0.31].map((px, i) => (
            <mesh key={i} position={[px, 1.4, 0]} castShadow>
              <sphereGeometry args={[0.135, 14, 10]} />
              <meshStandardMaterial color={marvelTheme === 'thor' ? '#cbd5e1' : '#facc15'} metalness={0.88} roughness={0.2} />
            </mesh>
          ))}

        {/* Authentic Printed Back Jersey Number (flush, crisp numerals!) */}
        {numberTex && (
          <mesh position={[0, 1.13, -0.256]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.31, 0.31]} />
            <meshBasicMaterial map={numberTex} transparent depthWrite={false} />
          </mesh>
        )}

        {/* Flowing Cape for DOOMARKO, Thor & Scarlet Witch */}
        {capeColor && (
          <group ref={capeRef} position={[0, 1.42, -0.21]}>
            <mesh position={[0, -0.48, -0.04]} castShadow>
              <boxGeometry args={[0.58, 0.96, 0.045]} />
              <meshStandardMaterial color={capeColor} emissive={isGodarko ? '#facc15' : capeColor} emissiveIntensity={0.2} roughness={0.42} />
            </mesh>
            <mesh position={[0, -0.94, -0.045]}>
              <boxGeometry args={[0.6, 0.06, 0.05]} />
              <meshStandardMaterial color={trim} metalness={0.7} roughness={0.25} />
            </mesh>
          </group>
        )}

        {/* Head with subtle jaw proportions & ears */}
        <mesh position={[0, 1.72, 0]} scale={[0.96, 1.04, 1.0]} castShadow>
          <sphereGeometry args={[0.215, 22, 22]} />
          <meshStandardMaterial
            color={
              isGodarko
                ? '#64748b'
                : marvelTheme === 'spider'
                  ? '#dc2626'
                  : marvelTheme === 'ironman'
                    ? '#b91c1c'
                    : marvelTheme === 'panther'
                      ? '#09090b'
                      : marvelTheme === 'antman'
                        ? '#27272a'
                        : effectiveSkin
            }
            metalness={isGodarko || marvelTheme === 'ironman' || marvelTheme === 'panther' ? 0.78 : 0}
            roughness={isGodarko || marvelTheme === 'ironman' ? 0.22 : 0.52}
          />
        </mesh>
        {!hasFullMask && role !== 'spectator' && (
          <>
            <mesh position={[-0.205, 1.71, -0.01]}>
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshStandardMaterial color={effectiveSkin} roughness={0.55} />
            </mesh>
            <mesh position={[0.205, 1.71, -0.01]}>
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshStandardMaterial color={effectiveSkin} roughness={0.55} />
            </mesh>
          </>
        )}

        {/* Realistic Expressive Face: Brows, Sclera+Iris Eyes, Nose Bridge & Smile */}
        {!hasFullMask && role !== 'spectator' && (
          <group position={[0, 1.715, 0.196]}>
            {/* Eyebrows */}
            <mesh position={[-0.068, 0.064, 0.004]} rotation={[0, 0, isGirl ? 0.08 : -0.04]}>
              <boxGeometry args={[0.062, 0.012, 0.01]} />
              <meshBasicMaterial color={hairColor} />
            </mesh>
            <mesh position={[0.068, 0.064, 0.004]} rotation={[0, 0, isGirl ? -0.08 : 0.04]}>
              <boxGeometry args={[0.062, 0.012, 0.01]} />
              <meshBasicMaterial color={hairColor} />
            </mesh>
            {/* Left & Right Eyes (white sclera + dark iris) */}
            {[-0.068, 0.068].map((ex, ei) => (
              <group key={ei} position={[ex, 0.024, 0]}>
                <mesh>
                  <sphereGeometry args={[0.024, 10, 10]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
                <mesh position={[0, 0, 0.016]}>
                  <sphereGeometry args={[0.013, 8, 8]} />
                  <meshBasicMaterial color="#0f172a" />
                </mesh>
              </group>
            ))}
            {/* Subtle nose bridge */}
            <mesh position={[0, -0.018, 0.018]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshStandardMaterial color={skinColor} roughness={0.55} />
            </mesh>
            {/* Natural smile */}
            <mesh position={[0, -0.072, -0.002]}>
              <boxGeometry args={[0.068, 0.015, 0.01]} />
              <meshBasicMaterial color={isGirl ? '#be123c' : '#7c2d12'} />
            </mesh>
          </group>
        )}

        {/* DOOMARKO Hood, Steel Jaw Mask & Glowing Eyes */}
        {isGodarko && (
          <group position={[0, 1.72, 0]}>
            <mesh position={[0, 0.03, -0.05]}>
              <sphereGeometry args={[0.275, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.72]} />
              <meshStandardMaterial color="#065f46" roughness={0.62} />
            </mesh>
            <mesh position={[0, -0.08, 0.16]}>
              <boxGeometry args={[0.22, 0.14, 0.12]} />
              <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.22} />
            </mesh>
            <mesh position={[-0.075, 0.025, 0.215]}>
              <boxGeometry args={[0.072, 0.032, 0.02]} />
              <meshBasicMaterial color="#fde047" />
            </mesh>
            <mesh position={[0.075, 0.025, 0.215]}>
              <boxGeometry args={[0.072, 0.032, 0.02]} />
              <meshBasicMaterial color="#fde047" />
            </mesh>
          </group>
        )}

        {/* Marvel Superhero Masks & Headgear */}
        {marvelTheme === 'spider' && (
          <group position={[0, 1.74, 0.195]}>
            <mesh position={[-0.072, 0.025, 0]} rotation={[0, 0, -0.28]}>
              <sphereGeometry args={[0.052, 10, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0.072, 0.025, 0]} rotation={[0, 0, 0.28]}>
              <sphereGeometry args={[0.052, 10, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        )}
        {marvelTheme === 'ironman' && (
          <group position={[0, 1.72, 0.155]}>
            <mesh>
              <boxGeometry args={[0.25, 0.24, 0.11]} />
              <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.18} />
            </mesh>
            <mesh position={[-0.068, 0.032, 0.06]}>
              <boxGeometry args={[0.068, 0.024, 0.02]} />
              <meshBasicMaterial color="#67e8f9" />
            </mesh>
            <mesh position={[0.068, 0.032, 0.06]}>
              <boxGeometry args={[0.068, 0.024, 0.02]} />
              <meshBasicMaterial color="#67e8f9" />
            </mesh>
          </group>
        )}
        {marvelTheme === 'panther' && (
          <group position={[0, 1.72, 0]}>
            {/* Pointed vibranium cat ears */}
            <mesh position={[-0.14, 0.22, -0.02]} rotation={[0, 0, 0.22]}>
              <coneGeometry args={[0.055, 0.16, 4]} />
              <meshStandardMaterial color="#09090b" metalness={0.8} roughness={0.22} />
            </mesh>
            <mesh position={[0.14, 0.22, -0.02]} rotation={[0, 0, -0.22]}>
              <coneGeometry args={[0.055, 0.16, 4]} />
              <meshStandardMaterial color="#09090b" metalness={0.8} roughness={0.22} />
            </mesh>
            {/* Glowing violet panther eyes */}
            <mesh position={[-0.072, 0.03, 0.2]} rotation={[0, 0, -0.2]}>
              <boxGeometry args={[0.07, 0.022, 0.02]} />
              <meshBasicMaterial color="#e9d5ff" />
            </mesh>
            <mesh position={[0.072, 0.03, 0.2]} rotation={[0, 0, 0.2]}>
              <boxGeometry args={[0.07, 0.022, 0.02]} />
              <meshBasicMaterial color="#e9d5ff" />
            </mesh>
          </group>
        )}
        {marvelTheme === 'antman' && (
          <group position={[0, 1.74, 0.19]}>
            <mesh position={[-0.065, 0.03, 0]}>
              <sphereGeometry args={[0.044, 10, 8]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
            <mesh position={[0.065, 0.03, 0]}>
              <sphereGeometry args={[0.044, 10, 8]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
            <mesh position={[0, -0.06, 0.02]}>
              <boxGeometry args={[0.11, 0.05, 0.04]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
        )}
        {marvelTheme === 'scarlet' && (
          <group position={[0, 1.88, 0.17]}>
            {/* Iconic Scarlet Witch chaos tiara crown */}
            <mesh position={[0, 0.04, 0]}>
              <coneGeometry args={[0.055, 0.16, 4]} />
              <meshStandardMaterial color="#e11d48" emissive="#fb7185" emissiveIntensity={0.65} />
            </mesh>
            <mesh position={[-0.1, 0.0, -0.03]} rotation={[0, 0, 0.45]}>
              <coneGeometry args={[0.04, 0.13, 4]} />
              <meshStandardMaterial color="#e11d48" emissive="#fb7185" emissiveIntensity={0.55} />
            </mesh>
            <mesh position={[0.1, 0.0, -0.03]} rotation={[0, 0, -0.45]}>
              <coneGeometry args={[0.04, 0.13, 4]} />
              <meshStandardMaterial color="#e11d48" emissive="#fb7185" emissiveIntensity={0.55} />
            </mesh>
          </group>
        )}
        {marvelTheme === 'thor' && (
          <group position={[0, 1.86, 0]}>
            {/* Silver winged Asgardian helmet accents */}
            <mesh position={[-0.23, 0.02, -0.02]} rotation={[0, 0, 0.55]}>
              <boxGeometry args={[0.12, 0.08, 0.025]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
            </mesh>
            <mesh position={[0.23, 0.02, -0.02]} rotation={[0, 0, -0.55]}>
              <boxGeometry args={[0.12, 0.08, 0.025]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
            </mesh>
          </group>
        )}

        {/* Headgear: Boys get full batting helmet w/ wire grille; GIRLS get sleek open-face cap/visor so their face & ponytail ALWAYS show clearly! */}
        {role === 'batsman' && !isGodarko && !hasFullMask && !isGirl ? (
          <group position={[0, 1.78, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.24, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color={jerseyColor} roughness={0.24} metalness={0.4} />
            </mesh>
            {/* Sleek flush curved helmet crest stripe */}
            <mesh position={[0, 0.01, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.241, 0.016, 8, 22, Math.PI * 0.92]} />
              <meshStandardMaterial color={trim} roughness={0.28} />
            </mesh>
            {/* Helmet brim peak */}
            <mesh position={[0, -0.022, 0.215]} rotation={[0.16, 0, 0]}>
              <boxGeometry args={[0.27, 0.026, 0.16]} />
              <meshStandardMaterial color="#0f172a" roughness={0.32} />
            </mesh>
            {/* Multi-bar metallic wire face grille */}
            <group position={[0, -0.095, 0.238]} rotation={[0.16, 0, 0]}>
              <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[0.25, 0.012, 0.016]} />
                <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.25, 0.012, 0.016]} />
                <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.22} />
              </mesh>
              <mesh position={[0, -0.03, 0]}>
                <boxGeometry args={[0.24, 0.014, 0.016]} />
                <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.22} />
              </mesh>
              {[-0.09, -0.03, 0.03, 0.09].map((gx, gi) => (
                <mesh key={gi} position={[gx, 0, 0]}>
                  <boxGeometry args={[0.01, 0.075, 0.014]} />
                  <meshStandardMaterial color="#334155" metalness={0.88} roughness={0.22} />
                </mesh>
              ))}
            </group>
          </group>
        ) : !hasFullMask ? (
          <group position={[0, 1.81, -0.02]}>
            <mesh castShadow>
              <sphereGeometry args={[0.232, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color={marvelTheme === 'hulk' ? '#14532d' : isGodarko ? '#064e3b' : hairColor} roughness={0.7} />
            </mesh>
            {/* Sporty fitted team cap for boys bowling/fielding; cute batting visor / headband for girls! */}
            {!isGodarko && role !== 'umpire' && role !== 'spectator' && !isGirl && !isMarvel && (
              <group position={[0, 0.01, 0.015]}>
                <mesh>
                  <sphereGeometry args={[0.233, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
                  <meshStandardMaterial color={jerseyColor} roughness={0.44} />
                </mesh>
                <mesh position={[0, -0.018, 0.205]} rotation={[0.14, 0, 0]}>
                  <boxGeometry args={[0.21, 0.02, 0.14]} />
                  <meshStandardMaterial color={trim} roughness={0.4} />
                </mesh>
              </group>
            )}
            {isGirl && (
              <>
                <mesh position={[0, -0.015, 0.02]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
                  <torusGeometry args={[0.215, 0.024, 8, 22]} />
                  <meshStandardMaterial color={trim} roughness={0.35} />
                </mesh>
                {role === 'batsman' && !isMarvel && (
                  <mesh position={[0, -0.032, 0.215]} rotation={[0.18, 0, 0]}>
                    <boxGeometry args={[0.22, 0.02, 0.13]} />
                    <meshStandardMaterial color={jerseyColor} roughness={0.38} />
                  </mesh>
                )}
              </>
            )}
          </group>
        ) : null}

        {/* Swaying High 3D Ponytail + Ribbon Scrunchie for Girls */}
        {isGirl && (
          <group ref={ponytailRef} position={[0, 1.79, -0.235]}>
            <mesh rotation={[0.52, 0, 0]} castShadow>
              <coneGeometry args={[0.11, 0.42, 12]} />
              <meshStandardMaterial color={hairColor} roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.11, 0.025]}>
              <torusGeometry args={[0.072, 0.028, 8, 16]} />
              <meshStandardMaterial color={trim} roughness={0.35} />
            </mesh>
          </group>
        )}

        {/* Umpire Classic Wide-Brim Hat */}
        {role === 'umpire' && (
          <group position={[0, 1.94, 0]}>
            <mesh>
              <cylinderGeometry args={[0.36, 0.36, 0.032, 22]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.185, 0.21, 0.11, 18]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.025, 0]}>
              <cylinderGeometry args={[0.205, 0.21, 0.028, 18]} />
              <meshStandardMaterial color="#0f172a" roughness={0.5} />
            </mesh>
          </group>
        )}

        {/* DOOMARKO Golden Crown */}
        {isGodarko && (
          <group position={[0, 1.97, 0]}>
            <mesh>
              <cylinderGeometry args={[0.22, 0.18, 0.14, 6]} />
              <meshStandardMaterial color="#facc15" metalness={0.92} roughness={0.16} emissive="#b45309" emissiveIntensity={0.42} />
            </mesh>
            {[0, 1, 2, 3, 4].map((i) => {
              const a = (i / 5) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.sin(a) * 0.17, 0.11, Math.cos(a) * 0.17]}>
                  <coneGeometry args={[0.048, 0.145, 5]} />
                  <meshStandardMaterial color="#fef08a" metalness={0.92} roughness={0.1} />
                </mesh>
              );
            })}
          </group>
        )}

        {/* Two-Segment Realistic Left Arm: Half-Sleeve + Skin Forearm + Wristband + Glove */}
        <group ref={leftArmRef} position={[isGirl ? -0.30 : -0.34, 1.38, 0]}>
          <mesh position={[0, -0.02, 0]}>
            <sphereGeometry args={[0.095, 12, 10]} />
            <meshStandardMaterial color={shirt} roughness={0.48} />
          </mesh>
          {/* Half sleeve */}
          <mesh position={[0, -0.14, 0]} castShadow>
            <cylinderGeometry args={[0.078, 0.074, 0.24, 12]} />
            <meshStandardMaterial color={shirt} roughness={0.48} />
          </mesh>
          {/* Sleeve cuff trim */}
          <mesh position={[0, -0.25, 0]}>
            <cylinderGeometry args={[0.077, 0.076, 0.032, 12]} />
            <meshStandardMaterial color={sleeveCuffColor} roughness={0.38} />
          </mesh>
          {/* Forearm (bare skin for boys/girls cricket kit; suit/green for Marvel/DOOMARKO) */}
          <mesh position={[0, -0.39, 0]} castShadow>
            <cylinderGeometry args={[0.064, 0.056, 0.28, 12]} />
            <meshStandardMaterial color={role === 'umpire' ? shirt : isGodarko ? '#334155' : mp ? mp.skin : skinColor} roughness={0.5} />
          </mesh>
          {/* Sporty wristband */}
          {role !== 'umpire' && !isGodarko && (
            <mesh position={[0, -0.495, 0]}>
              <cylinderGeometry args={[0.062, 0.06, 0.045, 10]} />
              <meshStandardMaterial color={trim} roughness={0.4} />
            </mesh>
          )}
          {/* Shaped glove / hand */}
          <mesh position={[0, -0.56, 0.015]}>
            <boxGeometry args={[0.105, 0.12, 0.095]} />
            <meshStandardMaterial color={showPads ? '#f8fafc' : isGodarko ? '#facc15' : skinColor} roughness={0.42} />
          </mesh>
        </group>

        {/* Two-Segment Realistic Right Arm: Half-Sleeve + Skin Forearm + Wristband + Glove + Classic Willow Bat */}
        <group ref={rightArmRef} position={[isGirl ? 0.30 : 0.34, 1.38, 0]}>
          <mesh position={[0, -0.02, 0]}>
            <sphereGeometry args={[0.095, 12, 10]} />
            <meshStandardMaterial color={shirt} roughness={0.48} />
          </mesh>
          <mesh position={[0, -0.14, 0]} castShadow>
            <cylinderGeometry args={[0.078, 0.074, 0.24, 12]} />
            <meshStandardMaterial color={shirt} roughness={0.48} />
          </mesh>
          <mesh position={[0, -0.25, 0]}>
            <cylinderGeometry args={[0.077, 0.076, 0.032, 12]} />
            <meshStandardMaterial color={sleeveCuffColor} roughness={0.38} />
          </mesh>
          <mesh position={[0, -0.39, 0]} castShadow>
            <cylinderGeometry args={[0.064, 0.056, 0.28, 12]} />
            <meshStandardMaterial color={role === 'umpire' ? shirt : isGodarko ? '#334155' : skinColor} roughness={0.5} />
          </mesh>
          {role !== 'umpire' && !isGodarko && (
            <mesh position={[0, -0.495, 0]}>
              <cylinderGeometry args={[0.062, 0.06, 0.045, 10]} />
              <meshStandardMaterial color={trim} roughness={0.4} />
            </mesh>
          )}
          <mesh position={[0, -0.56, 0.015]}>
            <boxGeometry args={[0.105, 0.12, 0.095]} />
            <meshStandardMaterial color={showPads ? '#f8fafc' : isGodarko ? '#facc15' : skinColor} roughness={0.42} />
          </mesh>

          {role === 'batsman' && (
            <group ref={batRef} position={[-0.14, -0.58, 0.18]}>
              {/* Bat handle + rubber grip band */}
              <mesh position={[0, -0.18, 0]} castShadow>
                <cylinderGeometry args={[0.028, 0.028, 0.36, 12]} />
                <meshStandardMaterial color={isGodarko ? '#facc15' : '#111827'} roughness={0.42} />
              </mesh>
              <mesh position={[0, -0.12, 0]}>
                <cylinderGeometry args={[0.031, 0.031, 0.08, 12]} />
                <meshStandardMaterial color={trim} roughness={0.4} />
              </mesh>
              {/* Bat shoulder splice */}
              <mesh position={[0, -0.37, 0]}>
                <boxGeometry args={[0.135, 0.09, 0.052]} />
                <meshStandardMaterial color="#b45309" roughness={0.5} />
              </mesh>
              {/* Bat blade + spine ridge + toe guard */}
              <mesh position={[0, -0.74, 0]} castShadow>
                <boxGeometry args={[0.168, 0.78, 0.056]} />
                {(() => {
                  const sk = isGodarko
                    ? { color: '#facc15', emissive: '#10b981', emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.16 }
                    : BAT_SKINS[batSkin] || (goldBat ? BAT_SKINS.gold_bat : BAT_SKINS.default_bat);
                  return (
                    <meshStandardMaterial
                      color={sk.color}
                      metalness={sk.metalness}
                      roughness={sk.roughness}
                      emissive={sk.emissive}
                      emissiveIntensity={sk.emissiveIntensity}
                    />
                  );
                })()}
              </mesh>
              {/* Sculpted spine ridge down back of blade */}
              <mesh position={[0, -0.74, -0.032]}>
                <boxGeometry args={[0.06, 0.72, 0.024]} />
                <meshStandardMaterial color={isGodarko ? '#eab308' : '#d97706'} roughness={0.42} />
              </mesh>
              {/* Rubber toe guard */}
              <mesh position={[0, -1.125, 0]}>
                <boxGeometry args={[0.172, 0.038, 0.06]} />
                <meshStandardMaterial color="#0f172a" roughness={0.65} />
              </mesh>

              {/* Dynamic Bat-Swing Motion Arc Trail */}
              <mesh ref={swingArcRef} position={[0, -0.72, 0]} visible={false}>
                <torusGeometry args={[0.58, 0.032, 8, 22, Math.PI * 1.15]} />
                <meshBasicMaterial
                  color={isGodarko || animState === 'bat_helicopter' || animState === 'bat_loft' ? '#facc15' : '#fef3c7'}
                  transparent
                  opacity={0.72}
                  side={2}
                />
              </mesh>

              {/* Animated Legendary Bat VFX (Fire Flames / Storm Lightning) */}
              {BAT_SKINS[batSkin]?.vfx === 'fire' && (
                <group ref={batVfxRef} position={[0, -0.74, 0]}>
                  <pointLight color="#f97316" intensity={3.4} distance={5.5} />
                  {[-0.3, -0.14, 0.02, 0.18, 0.34].map((yOff, fi) => (
                    <mesh key={fi} position={[Math.sin(fi * 2) * 0.07, yOff, Math.cos(fi * 2) * 0.04]}>
                      <octahedronGeometry args={[0.095 - fi * 0.008, 0]} />
                      <meshBasicMaterial color={fi % 2 === 0 ? '#facc15' : '#ef4444'} transparent opacity={0.88} />
                    </mesh>
                  ))}
                </group>
              )}

              {BAT_SKINS[batSkin]?.vfx === 'lightning' && (
                <group ref={batVfxRef} position={[0, -0.74, 0]}>
                  <pointLight color="#38bdf8" intensity={3.4} distance={5.5} />
                  {[-0.25, 0, 0.25].map((yOff, li) => (
                    <mesh key={li} position={[0, yOff, 0]} rotation={[Math.PI / 2, li * 0.4, 0]}>
                      <torusGeometry args={[0.16, 0.018, 8, 18]} />
                      <meshBasicMaterial color={li === 1 ? '#ffffff' : '#38bdf8'} transparent opacity={0.92} />
                    </mesh>
                  ))}
                </group>
              )}
            </group>
          )}
        </group>
      </group>
    </group>
  );
}
