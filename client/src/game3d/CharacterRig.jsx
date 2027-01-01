import React, { useRef } from 'react';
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
      // Athletic ready stance
      bodyTiltX = 0.13;
      bodyTiltY = -0.1;
      rArmX = -0.58;
      lArmX = -0.52;
      batRotX = 0.34;
      lLegX = -0.08;
      rLegX = 0.08;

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

  const shirt = isGodarko ? '#065f46' : role === 'umpire' ? '#f8fafc' : jerseyColor;
  const trim = isGodarko ? '#facc15' : role === 'umpire' ? '#0f172a' : accentColor;
  const trouser = isGodarko ? '#0f172a' : role === 'umpire' ? '#1e293b' : '#f1f5f9';
  const showPads = role === 'batsman';

  return (
    <group ref={rootRef} position={position} rotation={rotation} scale={scale}>
      {/* Ground Contact Shadow (grounds players crisply even in Eco Mode!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.42, 18]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.28} depthWrite={false} />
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
        {/* Rounded Athletic Legs + Sculpted Cricket Pads & Sneakers */}
        {[
          { ref: leftLegRef, x: -0.135 },
          { ref: rightLegRef, x: 0.135 },
        ].map(({ ref, x }, legIdx) => (
          <group key={legIdx} ref={ref} position={[x, 0.72, 0]}>
            <mesh position={[0, -0.32, 0]} castShadow>
              <cylinderGeometry args={[0.095, 0.088, 0.64, 12]} />
              <meshStandardMaterial color={trouser} roughness={0.62} />
            </mesh>
            {/* Sculpted Batting Pads with straps */}
            {showPads && (
              <group position={[0, -0.33, 0.075]}>
                <mesh castShadow>
                  <boxGeometry args={[0.19, 0.56, 0.11]} />
                  <meshStandardMaterial color={isGodarko ? '#1e293b' : '#f8fafc'} roughness={0.42} />
                </mesh>
                {[-0.14, 0.02, 0.18].map((sy, si) => (
                  <mesh key={si} position={[0, sy, 0.056]}>
                    <boxGeometry args={[0.195, 0.032, 0.015]} />
                    <meshStandardMaterial color={trim} roughness={0.4} />
                  </mesh>
                ))}
              </group>
            )}
            {/* Sneaker + accent sole */}
            <mesh position={[0, -0.66, 0.05]} castShadow>
              <boxGeometry args={[0.19, 0.11, 0.31]} />
              <meshStandardMaterial color={isGodarko ? '#facc15' : '#0f172a'} roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.71, 0.05]}>
              <boxGeometry args={[0.2, 0.035, 0.32]} />
              <meshStandardMaterial color={isGodarko ? '#065f46' : '#e2e8f0'} roughness={0.6} />
            </mesh>
          </group>
        ))}

        {/* Tapered Athletic Torso */}
        <mesh position={[0, 1.12, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.22, 0.72, 14]} />
          <meshStandardMaterial
            color={shirt}
            roughness={0.48}
            metalness={isGodarko ? 0.32 : 0.08}
            emissive={isGodarko ? '#064e3b' : '#000000'}
            emissiveIntensity={isGodarko ? 0.4 : 0}
          />
        </mesh>
        {/* Jersey Chest Accent Band */}
        <mesh position={[0, 1.17, 0.01]}>
          <cylinderGeometry args={[0.275, 0.26, 0.13, 14]} />
          <meshStandardMaterial color={trim} roughness={0.38} metalness={isGodarko ? 0.65 : 0.12} />
        </mesh>
        {/* Belt / Waistband */}
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.225, 0.225, 0.06, 12]} />
          <meshStandardMaterial color={isGodarko ? '#facc15' : '#0f172a'} roughness={0.45} />
        </mesh>
        {/* Jersey Collar + Neck */}
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[0.095, 0.115, 0.13, 12]} />
          <meshStandardMaterial color={isGodarko ? '#475569' : skinColor} roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.47, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13, 0.025, 8, 16]} />
          <meshStandardMaterial color={trim} roughness={0.4} />
        </mesh>

        {/* Shoulder Pauldrons for DOOMARKO */}
        {isGodarko &&
          [-0.29, 0.29].map((px, i) => (
            <mesh key={i} position={[px, 1.4, 0]} castShadow>
              <sphereGeometry args={[0.125, 12, 10]} />
              <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.22} />
            </mesh>
          ))}

        {/* Crisp Back Jersey Number Plaque */}
        {jerseyNumber !== null && !isGodarko && role !== 'spectator' && role !== 'umpire' && (
          <group position={[0, 1.15, -0.245]}>
            <mesh>
              <boxGeometry args={[0.22, 0.22, 0.015]} />
              <meshStandardMaterial color={trim} roughness={0.4} />
            </mesh>
            <mesh position={[Number(jerseyNumber) >= 10 ? -0.04 : 0, 0, -0.01]}>
              <boxGeometry args={[0.042, 0.145, 0.012]} />
              <meshStandardMaterial color={shirt} />
            </mesh>
            {Number(jerseyNumber) >= 10 && (
              <mesh position={[0.04, 0, -0.01]}>
                <boxGeometry args={[0.042, 0.145, 0.012]} />
                <meshStandardMaterial color={shirt} />
              </mesh>
            )}
          </group>
        )}

        {/* Flowing DOOMARKO Royal Cape */}
        {isGodarko && (
          <group ref={capeRef} position={[0, 1.42, -0.21]}>
            <mesh position={[0, -0.48, -0.04]} castShadow>
              <boxGeometry args={[0.58, 0.96, 0.045]} />
              <meshStandardMaterial color="#064e3b" emissive="#facc15" emissiveIntensity={0.18} roughness={0.42} />
            </mesh>
            <mesh position={[0, -0.94, -0.045]}>
              <boxGeometry args={[0.6, 0.06, 0.05]} />
              <meshStandardMaterial color="#facc15" metalness={0.8} roughness={0.25} />
            </mesh>
          </group>
        )}

        {/* Head */}
        <mesh position={[0, 1.72, 0]} castShadow>
          <sphereGeometry args={[0.225, 20, 20]} />
          <meshStandardMaterial
            color={isGodarko ? '#64748b' : skinColor}
            metalness={isGodarko ? 0.85 : 0}
            roughness={isGodarko ? 0.22 : 0.56}
          />
        </mesh>

        {/* Expressive Eyes & Smile for regular classmates */}
        {!isGodarko && role !== 'spectator' && (
          <group position={[0, 1.71, 0.205]}>
            <mesh position={[-0.07, 0.02, 0]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color="#0f172a" />
            </mesh>
            <mesh position={[0.07, 0.02, 0]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color="#0f172a" />
            </mesh>
            <mesh position={[0, -0.06, 0]}>
              <boxGeometry args={[0.075, 0.016, 0.01]} />
              <meshBasicMaterial color="#7c2d12" />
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

        {/* Cricket Helmet with Brim & Grille (for Batsmen) OR Hair / Cap */}
        {role === 'batsman' && !isGodarko ? (
          <group position={[0, 1.78, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.245, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color={jerseyColor} roughness={0.26} metalness={0.38} />
            </mesh>
            {/* Helmet brim peak */}
            <mesh position={[0, -0.02, 0.21]} rotation={[0.15, 0, 0]}>
              <boxGeometry args={[0.28, 0.03, 0.16]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} />
            </mesh>
            {/* Metallic face grille */}
            <mesh position={[0, -0.08, 0.24]} rotation={[0.18, 0, 0]}>
              <boxGeometry args={[0.25, 0.095, 0.04]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 1.81, -0.02]} castShadow>
            <sphereGeometry args={[0.238, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={isGodarko ? '#064e3b' : hairColor} roughness={0.72} />
          </mesh>
        )}

        {/* Swaying 3D Ponytail / Hair Ribbon for Girls */}
        {gender === 'F' && !isGodarko && (
          <group ref={ponytailRef} position={[0, 1.78, -0.25]}>
            <mesh rotation={[0.48, 0, 0]} castShadow>
              <coneGeometry args={[0.105, 0.38, 10]} />
              <meshStandardMaterial color={hairColor} roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.11, 0.02]}>
              <torusGeometry args={[0.068, 0.024, 8, 14]} />
              <meshStandardMaterial color={accentColor} />
            </mesh>
          </group>
        )}

        {/* Umpire Classic Brim Hat */}
        {role === 'umpire' && (
          <group position={[0, 1.94, 0]}>
            <mesh>
              <cylinderGeometry args={[0.35, 0.35, 0.035, 20]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.18, 0.21, 0.1, 16]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} />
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

        {/* Rounded Left Arm + Shoulder Cap + Glove */}
        <group ref={leftArmRef} position={[-0.33, 1.38, 0]}>
          <mesh position={[0, -0.02, 0]}>
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color={shirt} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.27, 0]} castShadow>
            <cylinderGeometry args={[0.072, 0.064, 0.54, 10]} />
            <meshStandardMaterial color={shirt} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.56, 0]}>
            <sphereGeometry args={[0.088, 12, 12]} />
            <meshStandardMaterial color={showPads ? '#f8fafc' : isGodarko ? '#facc15' : skinColor} roughness={0.45} />
          </mesh>
        </group>

        {/* Rounded Right Arm + Shoulder Cap + Glove + Bat */}
        <group ref={rightArmRef} position={[0.33, 1.38, 0]}>
          <mesh position={[0, -0.02, 0]}>
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color={shirt} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.27, 0]} castShadow>
            <cylinderGeometry args={[0.072, 0.064, 0.54, 10]} />
            <meshStandardMaterial color={shirt} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.56, 0]}>
            <sphereGeometry args={[0.088, 12, 12]} />
            <meshStandardMaterial color={showPads ? '#f8fafc' : isGodarko ? '#facc15' : skinColor} roughness={0.45} />
          </mesh>

          {role === 'batsman' && (
            <group ref={batRef} position={[-0.14, -0.58, 0.18]}>
              {/* Bat handle */}
              <mesh position={[0, -0.18, 0]} castShadow>
                <cylinderGeometry args={[0.028, 0.028, 0.36, 10]} />
                <meshStandardMaterial color={isGodarko ? '#facc15' : '#111827'} roughness={0.4} />
              </mesh>
              {/* Bat shoulder splice */}
              <mesh position={[0, -0.37, 0]}>
                <boxGeometry args={[0.13, 0.09, 0.05]} />
                <meshStandardMaterial color="#b45309" roughness={0.5} />
              </mesh>
              {/* Bat blade */}
              <mesh position={[0, -0.74, 0]} castShadow>
                <boxGeometry args={[0.165, 0.78, 0.058]} />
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
