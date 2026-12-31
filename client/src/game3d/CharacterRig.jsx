import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BAT_SKINS } from '../data/constants.js';

/**
 * Procedural articulated 3D Cricketer rig rendered inside the 3D classroom.
 * Supports batsman, bowler, fielder, umpire, spectator, and GODARKO legendary styling!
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

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = animProgressRef?.current ?? 0;

    if (!rootRef.current) return;

    // Gentle base breathing
    let bob = Math.sin(t * 2.6 + position[0]) * 0.025;
    let bodyTiltX = 0;
    let bodyTiltZ = 0;
    let rArmX = 0;
    let rArmZ = 0.15;
    let lArmX = 0;
    let lArmZ = -0.15;
    let lLegX = 0;
    let rLegX = 0;
    let batRotX = -0.35;

    if (role === 'batsman') {
      // Batting stance
      bodyTiltX = 0.12;
      rArmX = -0.55;
      lArmX = -0.5;
      batRotX = 0.35;

      if (animState === 'bat_defend') {
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = 0.25 * swing;
        rArmX = -0.8 - 0.5 * swing;
        lArmX = -0.8 - 0.45 * swing;
        batRotX = 0.1;
      } else if (animState === 'bat_drive') {
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = 0.2 * swing;
        rArmX = -0.6 - 1.45 * swing;
        lArmX = -0.5 - 1.3 * swing;
        bodyTiltZ = -0.15 * swing;
        batRotX = 0.9 * swing;
      } else if (animState === 'bat_loft') {
        const swing = Math.sin(Math.min(1, p) * Math.PI);
        bodyTiltX = -0.12 * swing;
        rArmX = -0.5 - 2.25 * swing;
        lArmX = -0.45 - 2.0 * swing;
        bob = 0.14 * swing;
        batRotX = 1.3 * swing;
      } else if (animState === 'out') {
        bodyTiltX = -0.32;
        rArmX = 0.2;
        lArmX = 0.2;
        rArmZ = 0.45;
        lArmZ = -0.45;
      } else if (animState === 'run') {
        lLegX = Math.sin(t * 19) * 0.78;
        rLegX = -Math.sin(t * 19) * 0.78;
        lArmX = -Math.sin(t * 19) * 0.65;
        rArmX = Math.sin(t * 19) * 0.55;
        bodyTiltX = 0.25;
        bob = Math.abs(Math.sin(t * 19)) * 0.1;
        batRotX = 0.6;
      } else if (animState === 'celebrate') {
        bob = Math.abs(Math.sin(t * 7)) * 0.22;
        rArmX = -2.6;
        lArmX = -2.4;
      }
    } else if (role === 'bowler') {
      if (animState === 'runup') {
        lLegX = Math.sin(t * 16) * 0.65;
        rLegX = -Math.sin(t * 16) * 0.65;
        lArmX = -Math.sin(t * 16) * 0.55;
        rArmX = Math.sin(t * 16) * 0.55;
        bodyTiltX = 0.22;
        bob = Math.abs(Math.sin(t * 16)) * 0.08;
      } else if (animState === 'bowl') {
        const w = Math.min(1, p);
        rArmX = -w * Math.PI * 2.1; // windmill bowling action!
        lArmX = -0.9 + w * 1.4;
        bodyTiltX = 0.18 + Math.sin(w * Math.PI) * 0.26;
        lLegX = Math.sin(w * Math.PI) * 0.55;
        rLegX = -Math.sin(w * Math.PI) * 0.5;
      } else if (animState === 'run') {
        lLegX = Math.sin(t * 19) * 0.78;
        rLegX = -Math.sin(t * 19) * 0.78;
        lArmX = -Math.sin(t * 19) * 0.65;
        rArmX = Math.sin(t * 19) * 0.55;
        bodyTiltX = 0.25;
        bob = Math.abs(Math.sin(t * 19)) * 0.1;
        batRotX = 0.6;
      } else if (animState === 'celebrate') {
        bob = Math.abs(Math.sin(t * 8)) * 0.25;
        rArmX = -2.8;
        lArmX = -2.8;
      }
    } else if (role === 'spectator') {
      const excited = animState === 'cheer';
      bob = excited ? Math.abs(Math.sin(t * 9 + position[0] * 2)) * 0.26 : Math.sin(t * 2 + position[0]) * 0.03;
      rArmX = excited ? -2.6 + Math.sin(t * 14 + position[2]) * 0.35 : -0.3;
      lArmX = excited ? -2.5 - Math.sin(t * 14 + position[2]) * 0.35 : -0.3;
    } else if (role === 'fielder') {
      if (animState === 'catch') {
        // Jump & snatch high catch overhead!
        bob = Math.abs(Math.sin(t * 8)) * 0.45 + 0.18;
        rArmX = -2.9;
        lArmX = -2.9;
        bodyTiltX = -0.15;
      } else if (animState === 'run') {
        lLegX = Math.sin(t * 18) * 0.7;
        rLegX = -Math.sin(t * 18) * 0.7;
        lArmX = -Math.sin(t * 18) * 0.6;
        rArmX = Math.sin(t * 18) * 0.6;
        bodyTiltX = 0.22;
        bob = Math.abs(Math.sin(t * 18)) * 0.08;
      } else if (animState === 'cheer' || animState === 'celebrate') {
        bob = Math.abs(Math.sin(t * 7 + position[0])) * 0.18;
        rArmX = -2.4;
        lArmX = -2.4;
      } else {
        bodyTiltX = 0.16;
        rArmX = -0.35;
        lArmX = -0.35;
      }
    } else if (role === 'umpire') {
      if (animState === 'celebrate') {
        // Umpire signals SIX with both arms straight up!
        rArmX = -Math.PI;
        lArmX = -Math.PI;
      } else if (animState === 'out') {
        // Umpire raises right index finger for OUT!
        rArmX = -Math.PI * 0.96;
        lArmX = 0;
      }
    }

    if (bodyRef.current) {
      bodyRef.current.position.y = bob;
      bodyRef.current.rotation.x = bodyTiltX;
      bodyRef.current.rotation.z = bodyTiltZ;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = rArmX;
      rightArmRef.current.rotation.z = rArmZ;
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = lArmX;
      leftArmRef.current.rotation.z = lArmZ;
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = lLegX;
    if (rightLegRef.current) rightLegRef.current.rotation.x = rLegX;
    if (batRef.current) batRef.current.rotation.x = batRotX;
    if (auraRef.current) {
      auraRef.current.rotation.y = t * 2.2;
      const pulse = 1 + Math.sin(t * 5) * 0.1;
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

  const shirt = isGodarko ? '#4c1d95' : role === 'umpire' ? '#f8fafc' : jerseyColor;
  const trim = isGodarko ? '#facc15' : role === 'umpire' ? '#0f172a' : accentColor;
  const trouser = isGodarko ? '#1e1033' : role === 'umpire' ? '#1e293b' : '#f1f5f9';
  const showPads = role === 'batsman';

  return (
    <group ref={rootRef} position={position} rotation={rotation} scale={scale}>
      {/* GODARKO Golden-Purple Ground Aura */}
      {isGodarko && (
        <group ref={auraRef} position={[0, 0.06, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.55, 0.92, 32]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.8} side={2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0.88, 1.18, 24]} />
            <meshBasicMaterial color="#a855f7" transparent opacity={0.55} side={2} />
          </mesh>
          <pointLight color="#facc15" intensity={3} distance={6} />
        </group>
      )}

      <group ref={bodyRef}>
        {/* Legs */}
        <group ref={leftLegRef} position={[-0.14, 0.72, 0]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <boxGeometry args={[0.2, 0.68, 0.22]} />
            <meshStandardMaterial color={showPads ? '#ffffff' : trouser} roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.66, 0.05]} castShadow>
            <boxGeometry args={[0.22, 0.14, 0.34]} />
            <meshStandardMaterial color={isGodarko ? '#facc15' : '#1e293b'} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.14, 0.72, 0]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <boxGeometry args={[0.2, 0.68, 0.22]} />
            <meshStandardMaterial color={showPads ? '#ffffff' : trouser} roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.66, 0.05]} castShadow>
            <boxGeometry args={[0.22, 0.14, 0.34]} />
            <meshStandardMaterial color={isGodarko ? '#facc15' : '#1e293b'} />
          </mesh>
        </group>

        {/* Torso */}
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[0.52, 0.74, 0.3]} />
          <meshStandardMaterial
            color={shirt}
            roughness={0.5}
            emissive={isGodarko ? '#4c1d95' : '#000000'}
            emissiveIntensity={isGodarko ? 0.45 : 0}
          />
        </mesh>
        {/* Jersey stripe */}
        <mesh position={[0, 1.12, 0.155]}>
          <boxGeometry args={[0.48, 0.14, 0.02]} />
          <meshStandardMaterial color={trim} roughness={0.4} metalness={isGodarko ? 0.6 : 0.1} />
        </mesh>

        {/* Crisp Back Jersey Number Plaque (visible on active cricketers!) */}
        {jerseyNumber !== null && !isGodarko && role !== 'spectator' && role !== 'umpire' && (
          <group position={[0, 1.14, -0.162]}>
            <mesh>
              <boxGeometry args={[0.24, 0.24, 0.015]} />
              <meshStandardMaterial color={trim} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, -0.01]}>
              <boxGeometry args={[0.045, 0.16, 0.012]} />
              <meshStandardMaterial color={shirt} />
            </mesh>
            {Number(jerseyNumber) >= 10 && (
              <mesh position={[0.06, 0, -0.01]}>
                <boxGeometry args={[0.045, 0.16, 0.012]} />
                <meshStandardMaterial color={shirt} />
              </mesh>
            )}
          </group>
        )}

        {/* GODARKO Royal Cape */}
        {isGodarko && (
          <mesh position={[0, 1.02, -0.22]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.58, 0.92, 0.05]} />
            <meshStandardMaterial color="#581c87" emissive="#facc15" emissiveIntensity={0.22} roughness={0.35} />
          </mesh>
        )}

        {/* Head */}
        <mesh position={[0, 1.72, 0]} castShadow>
          <sphereGeometry args={[0.23, 18, 18]} />
          <meshStandardMaterial
            color={isGodarko ? '#64748b' : skinColor}
            metalness={isGodarko ? 0.8 : 0}
            roughness={isGodarko ? 0.25 : 0.6}
          />
        </mesh>

        {/* DOOMARKO Hood & Glowing Eyes */}
        {isGodarko && (
          <group position={[0, 1.72, 0]}>
            <mesh position={[0, 0.03, -0.05]}>
              <sphereGeometry args={[0.27, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.72]} />
              <meshStandardMaterial color="#065f46" roughness={0.65} />
            </mesh>
            <mesh position={[-0.08, 0.02, 0.21]}>
              <boxGeometry args={[0.075, 0.035, 0.02]} />
              <meshBasicMaterial color="#fde047" />
            </mesh>
            <mesh position={[0.08, 0.02, 0.21]}>
              <boxGeometry args={[0.075, 0.035, 0.02]} />
              <meshBasicMaterial color="#fde047" />
            </mesh>
          </group>
        )}

        {/* Hair / Helmet / Crown */}
        {role === 'batsman' && !isGodarko ? (
          <group position={[0, 1.78, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color={jerseyColor} roughness={0.3} metalness={0.35} />
            </mesh>
            {/* Helmet visor grille */}
            <mesh position={[0, -0.05, 0.24]} rotation={[0.25, 0, 0]}>
              <boxGeometry args={[0.26, 0.11, 0.06]} />
              <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 1.82, -0.02]} castShadow>
            <sphereGeometry args={[0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color={isGodarko ? '#3b0764' : hairColor} roughness={0.75} />
          </mesh>
        )}

        {/* 3D Ponytail / Hair Ribbon for Girls */}
        {gender === 'F' && !isGodarko && (
          <group position={[0, 1.78, -0.25]}>
            <mesh rotation={[0.45, 0, 0]} castShadow>
              <coneGeometry args={[0.1, 0.36, 8]} />
              <meshStandardMaterial color={hairColor} roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.11, 0.02]}>
              <torusGeometry args={[0.065, 0.022, 8, 12]} />
              <meshStandardMaterial color={accentColor} />
            </mesh>
          </group>
        )}

        {/* Umpire Hat */}
        {role === 'umpire' && (
          <mesh position={[0, 1.94, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.04, 16]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        )}

        {/* GODARKO Golden Crown */}
        {isGodarko && (
          <group position={[0, 1.97, 0]}>
            <mesh>
              <cylinderGeometry args={[0.22, 0.18, 0.14, 6]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} emissive="#b45309" emissiveIntensity={0.4} />
            </mesh>
            {[0, 1, 2, 3, 4].map((i) => {
              const a = (i / 5) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.sin(a) * 0.17, 0.11, Math.cos(a) * 0.17]}>
                  <coneGeometry args={[0.05, 0.14, 5]} />
                  <meshStandardMaterial color="#fef08a" metalness={0.9} roughness={0.1} />
                </mesh>
              );
            })}
          </group>
        )}

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.36, 1.38, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <boxGeometry args={[0.16, 0.58, 0.16]} />
            <meshStandardMaterial color={shirt} />
          </mesh>
          <mesh position={[0, -0.58, 0]}>
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshStandardMaterial color={showPads ? '#f8fafc' : skinColor} />
          </mesh>
        </group>

        {/* Right Arm + Bat (for batsman) */}
        <group ref={rightArmRef} position={[0.36, 1.38, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <boxGeometry args={[0.16, 0.58, 0.16]} />
            <meshStandardMaterial color={shirt} />
          </mesh>
          <mesh position={[0, -0.58, 0]}>
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshStandardMaterial color={showPads ? '#f8fafc' : skinColor} />
          </mesh>

          {role === 'batsman' && (
            <group ref={batRef} position={[-0.14, -0.58, 0.18]}>
              {/* Bat handle */}
              <mesh position={[0, -0.18, 0]} castShadow>
                <cylinderGeometry args={[0.03, 0.03, 0.36, 8]} />
                <meshStandardMaterial color={isGodarko ? '#facc15' : '#111827'} />
              </mesh>
              {/* Bat blade */}
              <mesh position={[0, -0.72, 0]} castShadow>
                <boxGeometry args={[0.16, 0.78, 0.055]} />
                {(() => {
                  const sk = isGodarko
                    ? { color: '#facc15', emissive: '#a855f7', emissiveIntensity: 0.35, metalness: 0.8, roughness: 0.18 }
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

              {/* Animated Legendary Bat VFX (Fire Flames / Storm Lightning) */}
              {BAT_SKINS[batSkin]?.vfx === 'fire' && (
                <group ref={batVfxRef} position={[0, -0.72, 0]}>
                  <pointLight color="#f97316" intensity={3.2} distance={5} />
                  {[-0.3, -0.14, 0.02, 0.18, 0.34].map((yOff, fi) => (
                    <mesh key={fi} position={[Math.sin(fi * 2) * 0.07, yOff, Math.cos(fi * 2) * 0.04]}>
                      <octahedronGeometry args={[0.095 - fi * 0.008, 0]} />
                      <meshBasicMaterial color={fi % 2 === 0 ? '#facc15' : '#ef4444'} transparent opacity={0.88} />
                    </mesh>
                  ))}
                </group>
              )}

              {BAT_SKINS[batSkin]?.vfx === 'lightning' && (
                <group ref={batVfxRef} position={[0, -0.72, 0]}>
                  <pointLight color="#38bdf8" intensity={3.2} distance={5} />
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
