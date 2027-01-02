import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BALL_SKINS, CLASSROOM_THEMES } from '../data/constants.js';
import { CharacterRig } from './CharacterRig.jsx';
import { MarvelEntranceFX } from './MarvelEntranceFX.jsx';
import { ClassroomDecorDetails } from './ClassroomDecorDetails.jsx';
import { createBlackboardCanvas, drawBlackboardScoreboard } from './BlackboardTexture.js';

const BATTING_Z = -5.6;
const BOWLING_Z = 5.6;
const RELEASE_Z = 5.2;

function evCatchBehind(animEvent) {
  return Boolean(animEvent?.ball?.isWicket && animEvent?.ball?.wicketType === 'Caught Behind');
}

function CeilingFan({ position, slow = false }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * (slow ? 0.55 : 3.8);
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.9, 8]} />
        <meshStandardMaterial color="#374151" />
      </mesh>
      <group ref={ref}>
        <mesh>
          <cylinderGeometry args={[0.22, 0.22, 0.14, 14]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.35} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]} position={[0, 0, 0]}>
            <boxGeometry args={[2.1, 0.03, 0.26]} />
            <meshStandardMaterial color="#d1d5db" roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function CheerleaderGirl({ position, rotation = [0, 0, 0], topColor = '#ec4899', accentColor = '#fde047', skin = '#e6b88a', hair = '#1e1b18', phase = 0, cheer = false, hide = false }) {
  const bodyRef = useRef();
  const lArmRef = useRef();
  const rArmRef = useRef();
  const ponyRef = useRef();

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const sm = 1 - Math.exp(-12 * dt);
    const t = state.clock.elapsedTime + phase;

    const targetY = hide ? -0.34 : cheer ? Math.abs(Math.sin(t * 9.5)) * 0.34 : Math.abs(Math.sin(t * 3.1)) * 0.06;
    const targetRotZ = hide ? 0 : cheer ? Math.sin(t * 9.5) * 0.09 : Math.sin(t * 2.5) * 0.04;
    const targetRotX = hide ? 0.42 : cheer ? -0.06 : 0;

    const targetLArmX = hide ? -0.4 : cheer ? -2.7 + Math.sin(t * 16) * 0.38 : -1.25 + Math.sin(t * 3.8) * 0.45;
    const targetRArmX = hide ? -0.4 : cheer ? -2.7 - Math.sin(t * 16) * 0.38 : -1.25 - Math.sin(t * 3.8) * 0.45;
    const targetLArmZ = hide ? -0.15 : cheer ? -0.45 - Math.cos(t * 12) * 0.25 : -0.32;
    const targetRArmZ = hide ? 0.15 : cheer ? 0.45 + Math.cos(t * 12) * 0.25 : 0.32;

    if (bodyRef.current) {
      bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, targetY, sm);
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, targetRotZ, sm);
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, targetRotX, sm);
    }
    if (lArmRef.current) {
      lArmRef.current.rotation.x = THREE.MathUtils.lerp(lArmRef.current.rotation.x, targetLArmX, sm);
      lArmRef.current.rotation.z = THREE.MathUtils.lerp(lArmRef.current.rotation.z, targetLArmZ, sm);
    }
    if (rArmRef.current) {
      rArmRef.current.rotation.x = THREE.MathUtils.lerp(rArmRef.current.rotation.x, targetRArmX, sm);
      rArmRef.current.rotation.z = THREE.MathUtils.lerp(rArmRef.current.rotation.z, targetRArmZ, sm);
    }
    if (ponyRef.current) {
      ponyRef.current.rotation.z = Math.sin(t * (cheer ? 14 : 4.2)) * (cheer ? 0.26 : 0.12);
    }
  });

  return (
    <group position={position} rotation={rotation} scale={0.94}>
      {/* Contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.38, 16]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.25} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Legs & white sneakers */}
        {[-0.1, 0.1].map((lx, i) => (
          <group key={i} position={[lx, 0.62, 0]}>
            <mesh position={[0, -0.28, 0]} castShadow>
              <cylinderGeometry args={[0.068, 0.06, 0.56, 10]} />
              <meshStandardMaterial color={skin} roughness={0.55} />
            </mesh>
            {/* White ankle socks */}
            <mesh position={[0, -0.49, 0]}>
              <cylinderGeometry args={[0.064, 0.062, 0.14, 10]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </mesh>
            {/* Sneakers */}
            <mesh position={[0, -0.58, 0.04]} castShadow>
              <boxGeometry args={[0.14, 0.09, 0.24]} />
              <meshStandardMaterial color="#ffffff" roughness={0.45} />
            </mesh>
          </group>
        ))}

        {/* Pleated school-spirit skirt */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.31, 0.32, 16]} />
          <meshStandardMaterial color={topColor} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <torusGeometry args={[0.295, 0.02, 8, 18]} />
          <meshStandardMaterial color={accentColor} roughness={0.4} />
        </mesh>

        {/* Sporty cheer top with diagonal V-stripe */}
        <mesh position={[0, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.17, 0.5, 14]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.12, 0.01]}>
          <cylinderGeometry args={[0.222, 0.205, 0.16, 14]} />
          <meshStandardMaterial color={topColor} roughness={0.45} />
        </mesh>

        {/* Neck & Head */}
        <mesh position={[0, 1.38, 0]}>
          <cylinderGeometry args={[0.075, 0.09, 0.1, 10]} />
          <meshStandardMaterial color={skin} roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.56, 0]} castShadow>
          <sphereGeometry args={[0.2, 18, 18]} />
          <meshStandardMaterial color={skin} roughness={0.52} />
        </mesh>
        {/* Eyes & smile */}
        <group position={[0, 1.55, 0.185]}>
          <mesh position={[-0.06, 0.02, 0]}><sphereGeometry args={[0.02, 8, 8]} /><meshBasicMaterial color="#0f172a" /></mesh>
          <mesh position={[0.06, 0.02, 0]}><sphereGeometry args={[0.02, 8, 8]} /><meshBasicMaterial color="#0f172a" /></mesh>
          <mesh position={[0, -0.05, 0]}><boxGeometry args={[0.07, 0.016, 0.01]} /><meshBasicMaterial color="#be123c" /></mesh>
        </group>

        {/* Hair + swaying ponytail with giant bow ribbon */}
        <mesh position={[0, 1.63, -0.02]} castShadow>
          <sphereGeometry args={[0.215, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color={hair} roughness={0.7} />
        </mesh>
        <group ref={ponyRef} position={[0, 1.66, -0.21]}>
          <mesh rotation={[0.45, 0, 0]} castShadow>
            <coneGeometry args={[0.095, 0.36, 10]} />
            <meshStandardMaterial color={hair} roughness={0.68} />
          </mesh>
          <mesh position={[-0.06, 0.12, 0.02]} rotation={[0, 0, 0.4]}>
            <boxGeometry args={[0.1, 0.06, 0.04]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>
          <mesh position={[0.06, 0.12, 0.02]} rotation={[0, 0, -0.4]}>
            <boxGeometry args={[0.1, 0.06, 0.04]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>
        </group>

        {/* Left & Right Arms holding fluffy Pom-Poms! */}
        {[
          { ref: lArmRef, x: -0.27 },
          { ref: rArmRef, x: 0.27 },
        ].map(({ ref, x }, ai) => (
          <group key={ai} ref={ref} position={[x, 1.28, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.048, 0.44, 10]} />
              <meshStandardMaterial color={skin} roughness={0.55} />
            </mesh>
            {/* Fluffy dual-tone cheer pom-pom */}
            <group position={[0, -0.48, 0]}>
              <mesh>
                <dodecahedronGeometry args={[0.17, 0]} />
                <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={cheer ? 0.35 : 0.08} roughness={0.35} />
              </mesh>
              <mesh rotation={[0.6, 0.8, 0]}>
                <dodecahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial color={topColor} emissive={topColor} emissiveIntensity={cheer ? 0.3 : 0.06} roughness={0.35} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

function CheerleaderSquad({ cheer = false, hide = false }) {
  const members = [
    { pos: [-7.1, 0, -9.8], rot: [0, 0.55, 0], top: '#ec4899', acc: '#fde047', skin: '#e6b88a', hair: '#1e1b18', phase: 0.0 },
    { pos: [-5.3, 0, -10.4], rot: [0, 0.38, 0], top: '#8b5cf6', acc: '#f9a8d4', skin: '#d9a06c', hair: '#2c1810', phase: 0.6 },
    { pos: [5.3, 0, -10.4], rot: [0, -0.38, 0], top: '#06b6d4', acc: '#fde047', skin: '#e0ac69', hair: '#18181b', phase: 1.2 },
    { pos: [7.1, 0, -9.8], rot: [0, -0.55, 0], top: '#f43f5e', acc: '#fef08a', skin: '#d89b6a', hair: '#231712', phase: 1.8 },
  ];
  return (
    <group>
      {members.map((m, i) => (
        <CheerleaderGirl
          key={i}
          position={m.pos}
          rotation={m.rot}
          topColor={m.top}
          accentColor={m.acc}
          skin={m.skin}
          hair={m.hair}
          phase={m.phase}
          cheer={cheer}
          hide={hide}
        />
      ))}
    </group>
  );
}

function DeskSet({ position, rotation = [0, 0, 0], hasStudent = false, cheer = false, studentColor = '#3b82f6', skin = '#d9a06c', hair = '#1e1b18' }) {
  return (
    <group position={position} rotation={rotation}>
      {/* Wooden Desk */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.08, 0.72]} />
        <meshStandardMaterial color="#9c6638" roughness={0.72} />
      </mesh>
      {/* Desk steel legs */}
      {[-0.7, 0.7].map((x) =>
        [-0.28, 0.28].map((z) => (
          <mesh key={`${x}_${z}`} position={[x, 0.36, z]} castShadow>
            <boxGeometry args={[0.06, 0.72, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.5} />
          </mesh>
        ))
      )}
      {/* Open notebook on desk */}
      <mesh position={[0.22, 0.78, 0.04]} rotation={[0, 0.14, 0]}>
        <boxGeometry args={[0.38, 0.03, 0.28]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      {/* Wooden Bench behind desk */}
      <mesh position={[0, 0.44, -0.58]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.07, 0.4]} />
        <meshStandardMaterial color="#854d27" roughness={0.78} />
      </mesh>
      {[-0.64, 0.64].map((x) => (
        <mesh key={x} position={[x, 0.22, -0.58]}>
          <boxGeometry args={[0.06, 0.44, 0.34]} />
          <meshStandardMaterial color="#334155" metalness={0.45} />
        </mesh>
      ))}
      {/* Student spectator cheering at bench */}
      {hasStudent && (
        <CharacterRig
          role="spectator"
          position={[0, 0.08, -0.62]}
          rotation={[0, 0, 0]}
          jerseyColor={studentColor}
          accentColor="#fde047"
          skinColor={skin}
          hairColor={hair}
          scale={0.74}
          animState={cheer ? 'cheer' : 'idle'}
        />
      )}
    </group>
  );
}

function Stumps({ position, shattered = false, shatterTimeRef = null }) {
  const stumpRefs = useRef([]);
  const bailRefs = useRef([]);

  useFrame((_, delta) => {
    const shatterTime = shatterTimeRef?.current ?? 0;
    // Realistic parabolic bounce helper (floor at y = 0.04)
    const bounceY = (baseY, vY, g, t, e = 0.42) => {
      let y = baseY + vY * t - 0.5 * g * t * t;
      if (y < 0.06) {
        const tHit = (vY + Math.sqrt(vY * vY + 2 * g * (baseY - 0.06))) / g;
        const dt = Math.max(0, t - tHit);
        const vRebound = (g * tHit - vY) * e;
        y = Math.max(0.06, 0.06 + vRebound * dt - 0.5 * g * dt * dt);
      }
      return y;
    };

    stumpRefs.current.forEach((m, i) => {
      if (!m) return;
      if (shattered) {
        const t = Math.min(1.65, shatterTime);
        if (i === 1) {
          // MIDDLE STUMP: violent end-over-end cartwheel straight back 3.4m!
          m.position.x = Math.sin(t * 1.4) * 0.14;
          m.position.y = bounceY(0.45, 4.4, 13.5, t, 0.44);
          m.position.z = -t * 3.15;
          m.rotation.set(-t * 12.2, t * 2.1, Math.sin(t * 3) * 0.45);
        } else {
          // OFF & LEG STUMPS: knocked outward diagonally with floor bounce!
          const dir = i === 0 ? -1 : 1;
          m.position.x = (i - 1) * 0.17 + dir * t * 1.55;
          m.position.y = bounceY(0.45, 3.0 + (i === 2 ? 0.5 : 0), 13.5, t, 0.38);
          m.position.z = -t * (i === 0 ? 1.85 : 2.35);
          m.rotation.set(-t * 7.8, dir * t * 3.2, dir * t * 6.4);
        }
      } else {
        m.position.set((i - 1) * 0.17, 0.45, 0);
        m.rotation.set(0, 0, 0);
      }
    });
    bailRefs.current.forEach((b, i) => {
      if (!b) return;
      if (shattered) {
        const t = Math.min(1.65, shatterTime);
        const dir = i === 0 ? -1 : 1;
        b.position.x = dir * (0.09 + t * 2.15);
        b.position.y = bounceY(0.92, 6.2 + i * 0.6, 13.5, t, 0.48);
        b.position.z = -t * (2.6 + i * 0.5);
        b.rotation.set(t * 15 * dir, t * 11, t * 13);
      } else {
        b.position.set(i === 0 ? -0.085 : 0.085, 0.92, 0);
        b.rotation.set(0, 0, Math.PI / 2);
      }
    });
    void delta;
  });

  return (
    <group position={position}>
      {[-0.17, 0, 0.17].map((x, i) => (
        <mesh
          key={i}
          ref={(el) => (stumpRefs.current[i] = el)}
          position={[x, 0.45, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.032, 0.032, 0.9, 10]} />
          <meshStandardMaterial
            color={shattered ? '#fde68a' : '#f5d08a'}
            emissive={shattered ? '#ef4444' : '#000000'}
            emissiveIntensity={shattered ? 0.65 : 0}
            roughness={0.42}
          />
        </mesh>
      ))}
      {[-0.085, 0.085].map((x, i) => (
        <mesh
          key={i}
          ref={(el) => (bailRefs.current[i] = el)}
          position={[x, 0.92, 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.02, 0.02, 0.16, 8]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive={shattered ? '#facc15' : '#000000'}
            emissiveIntensity={shattered ? 1.15 : 0}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

function ClassroomDog({ active, timeRef }) {
  const ref = useRef();
  const tailRef = useRef();
  useFrame((state) => {
    if (!active || !ref.current) return;
    const k = Math.min(1, (timeRef.current || 0) / 2.2);
    const x = THREE.MathUtils.lerp(-11.5, 11.5, k);
    const z = -1.2 + Math.sin(k * Math.PI * 3) * 0.9;
    ref.current.position.set(x, Math.abs(Math.sin(k * Math.PI * 10)) * 0.22, z);
    ref.current.rotation.y = Math.PI / 2;
    if (tailRef.current) tailRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 22) * 0.6;
  });
  if (!active) return null;
  return (
    <group ref={ref} position={[-11.5, 0, -1.2]}>
      {/* Body */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <boxGeometry args={[0.32, 0.28, 0.62]} />
        <meshStandardMaterial color="#b45309" roughness={0.8} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.52, 0.34]} castShadow>
        <boxGeometry args={[0.26, 0.24, 0.28]} />
        <meshStandardMaterial color="#d97706" roughness={0.8} />
      </mesh>
      {/* Floppy ears */}
      <mesh position={[-0.14, 0.5, 0.32]}><boxGeometry args={[0.06, 0.16, 0.12]} /><meshStandardMaterial color="#78350f" /></mesh>
      <mesh position={[0.14, 0.5, 0.32]}><boxGeometry args={[0.06, 0.16, 0.12]} /><meshStandardMaterial color="#78350f" /></mesh>
      {/* Legs */}
      {[-0.1, 0.1].map((lx) => [-0.2, 0.2].map((lz) => (
        <mesh key={`${lx}_${lz}`} position={[lx, 0.14, lz]}>
          <boxGeometry args={[0.08, 0.28, 0.08]} />
          <meshStandardMaterial color="#92400e" />
        </mesh>
      )))}
      {/* Wagging tail */}
      <mesh ref={tailRef} position={[0, 0.48, -0.34]}>
        <boxGeometry args={[0.06, 0.22, 0.06]} />
        <meshStandardMaterial color="#78350f" />
      </mesh>
    </group>
  );
}

function SteelBottle({ active, timeRef }) {
  const ref = useRef();
  useFrame(() => {
    if (!active || !ref.current) return;
    const k = Math.min(1, (timeRef.current || 0) / 1.8);
    ref.current.position.set(THREE.MathUtils.lerp(-8.2, 1.4, k), 0.12, -4.1 + k * 1.4);
    ref.current.rotation.z = -k * Math.PI * 6;
  });
  if (!active) return null;
  return (
    <mesh ref={ref} position={[-8.2, 0.12, -4.1]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.11, 0.11, 0.52, 14]} />
      <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.14} />
    </mesh>
  );
}

function VictoryFireworks({ active }) {
  const groupRef = useRef();
  const rockets = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => {
        const cluster = i % 3;
        const ox = cluster === 0 ? -5.5 : cluster === 1 ? 0 : 5.5;
        const ang = (i / 14) * Math.PI * 2;
        const spd = 1.6 + (i % 5) * 0.45;
        return {
          ox,
          oy: 5.8 + cluster * 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: ['#facc15', '#e879f9', '#38bdf8', '#34d399', '#fb7185'][i % 5],
        };
      }),
    []
  );

  useFrame((state) => {
    if (!active || !groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((m, i) => {
      const r = rockets[i];
      const phase = (t * 0.9 + (i % 3) * 0.33) % 1.4;
      m.position.set(r.ox + r.vx * phase, r.oy + r.vy * phase - phase * phase * 1.4, -12.6);
      m.scale.setScalar(Math.max(0.01, (1.4 - phase) * 0.85));
    });
  });

  if (!active) return null;
  return (
    <group ref={groupRef}>
      {rockets.map((r, i) => (
        <mesh key={i} position={[r.ox, r.oy, -12.6]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshBasicMaterial color={r.color} />
        </mesh>
      ))}
    </group>
  );
}

function ChalkDustCloud({ active, timeRef }) {
  const ref = useRef();
  useFrame(() => {
    if (!active || !ref.current) return;
    const k = Math.min(1, (timeRef.current || 0) / 2.6);
    const sc = 0.7 + Math.sin(k * Math.PI) * 1.5;
    ref.current.scale.set(sc * 1.5, sc * 0.9, sc);
    ref.current.position.x = THREE.MathUtils.lerp(-3.5, 3.2, k);
  });
  if (!active) return null;
  return (
    <group ref={ref} position={[0, 1.7, -1]}>
      {[
        [0, 0, 0, 1.6],
        [-1.3, 0.3, 0.5, 1.2],
        [1.4, -0.2, -0.4, 1.3],
        [0.4, 0.8, 0.2, 1.1],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 12, 12]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.34} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function BurstParticles({ active, color = '#facc15', secondaryColor = '#a855f7', origin = [0, 1.5, -5.6] }) {
  const groupRef = useRef();
  const seeds = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2 + Math.random() * 0.3;
        const speed = 2.4 + Math.random() * 4.5;
        return {
          vx: Math.cos(angle) * speed,
          vy: 2.2 + Math.random() * 4.2,
          vz: Math.sin(angle) * speed,
          color: i % 2 === 0 ? color : secondaryColor,
          size: 0.1 + Math.random() * 0.14,
        };
      }),
    [color, secondaryColor]
  );
  const ageRef = useRef(0);

  useEffect(() => {
    if (active) ageRef.current = 0;
  }, [active]);

  useFrame((_, delta) => {
    if (!active || !groupRef.current) return;
    ageRef.current += delta;
    const t = ageRef.current;
    groupRef.current.children.forEach((child, i) => {
      const s = seeds[i];
      if (!s) return;
      child.position.set(
        origin[0] + s.vx * t,
        Math.max(0.1, origin[1] + s.vy * t - 4.8 * t * t),
        origin[2] + s.vz * t
      );
      child.rotation.x += delta * 5;
      child.rotation.y += delta * 6;
      const sc = Math.max(0.01, 1 - t * 0.55);
      child.scale.setScalar(sc);
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef}>
      {seeds.map((s, i) => (
        <mesh key={i} position={origin}>
          <octahedronGeometry args={[s.size, 0]} />
          <meshStandardMaterial color={s.color} emissive={s.color} emissiveIntensity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function AmbientMotes({ pitchId = 'sunny_window', count = 36 }) {
  const groupRef = useRef();
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i * 7.3) % 22) - 11,
        y: 0.8 + ((i * 2.9) % 6.8),
        z: ((i * 5.7) % 22) - 11,
        spd: 0.18 + (i % 5) * 0.08,
        drift: 0.35 + (i % 4) * 0.15,
        size: pitchId === 'chalk_dusty' ? 0.065 : 0.042,
      })),
    [count, pitchId]
  );

  const color =
    pitchId === 'chalk_dusty'
      ? '#f1f5f9'
      : pitchId === 'wet_floor'
        ? '#7dd3fc'
        : pitchId === 'exam_tension'
          ? '#fda4af'
          : '#fef08a';

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((m, i) => {
      const s = seeds[i];
      if (!s) return;
      m.position.x = s.x + Math.sin(t * s.spd + i) * s.drift;
      m.position.y = s.y + Math.cos(t * s.spd * 0.8 + i) * 0.28;
    });
  });

  return (
    <group ref={groupRef}>
      {seeds.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]}>
          <sphereGeometry args={[s.size, 6, 6]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={pitchId === 'chalk_dusty' ? 0.42 : 0.32}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function ClassroomWorld({ match, themeKey, animEvent, previewEvent = null, cameraMode = 'broadcast', goldBat = false, neonBall = false, batSkin = 'default_bat', ballSkin = 'default_ball', lowGraphics = false }) {
  const theme = CLASSROOM_THEMES[themeKey] || CLASSROOM_THEMES.classic_green;
  const activeBallLook = BALL_SKINS[ballSkin] || (neonBall ? BALL_SKINS.neon_ball : BALL_SKINS.default_ball);
  const { camera, size } = useThree();
  const isPortrait = size.width < size.height * 0.9;

  // Live Blackboard CanvasTexture
  const boardObj = useMemo(() => createBlackboardCanvas(), []);
  useEffect(() => {
    const banner = animEvent?.banner || null;
    drawBlackboardScoreboard(boardObj.ctx, boardObj.canvas, boardObj.texture, {
      match,
      theme,
      bannerText: banner,
    });
  }, [match, theme, animEvent, boardObj]);

  // Animation playback state
  const phaseRef = useRef('idle'); // idle | runup | delivery | outcome
  const phaseTimeRef = useRef(0);
  const batProgressRef = useRef(0);
  const bowlProgressRef = useRef(0);
  const ballRef = useRef();
  const trailRef = useRef();
  const ballVfxRef = useRef();
  const dustRef = useRef();
  const bowlerGroupRef = useRef();
  const strikerGroupRef = useRef();
  const nonStrikerGroupRef = useRef();
  const catchFielderRef = useRef();
  const fieldersGroupRef = useRef();
  const keeperGroupRef = useRef();
  const doorPivotRef = useRef();
  const authorityRef = useRef();
  const eventTimeRef = useRef(0);
  const shakeRef = useRef(0);
  const authorityStageRef = useRef('none'); // none | running | parked
  const recessTriggeredRef = useRef(false);
  const catchOutAppliedRef = useRef(false);

  const [bowlerState, setBowlerState] = useState('idle');
  const [batterState, setBatterState] = useState('idle');
  const [nonStrikerState, setNonStrikerState] = useState('idle');
  const [catchFielderState, setCatchFielderState] = useState('idle');
  const [fielderStates, setFielderStates] = useState(['idle', 'idle', 'idle']);
  const [keeperState, setKeeperState] = useState('idle');
  const fielderStageRef = useRef('idle');
  const [activeUnexpected, setActiveUnexpected] = useState(null);
  const [crowdCheer, setCrowdCheer] = useState(false);
  const [stumpsShattered, setStumpsShattered] = useState(false);
  const shatterTimeRef = useRef(0);
  const [burst, setBurst] = useState({ active: false, color: '#facc15', secondary: '#a855f7', origin: [0, 1.8, -5.6] });
  const [godBeam, setGodBeam] = useState(false);
  const [powerFlicker, setPowerFlicker] = useState(false);
  const [umpireState, setUmpireState] = useState('idle');

  const ambientLightRef = useRef();
  const dirLightRef = useRef();
  const hemiLightRef = useRef();
  const blackoutRef = useRef();
  const lastSeqRef = useRef(null);
  const hitstopRef = useRef(0);

  // Marvel Edition 3D Entrance Animation state (spider web drop, ironman fly-in, wanda ground rise, hulk pitch smash, etc.)
  const [marvelBatFx, setMarvelBatFx] = useState({ theme: null, active: false });
  const [marvelBowlFx, setMarvelBowlFx] = useState({ theme: null, active: false });
  const marvelBatKeyRef = useRef('');
  const marvelBowlKeyRef = useRef('');
  const marvelBatStartRef = useRef(null);
  const marvelBowlStartRef = useRef(null);
  const marvelBatShookRef = useRef(false);
  const marvelBowlShookRef = useRef(false);

  const marvelBowlDelayRef = useRef(null);

  useEffect(() => {
    return () => {
      if (marvelBowlDelayRef.current) clearTimeout(marvelBowlDelayRef.current);
    };
  }, []);

  useEffect(() => {
    const curSb = match?.scoreboard;
    if (!match || match.status !== 'active' || !curSb || curSb.needsOpeners) return;
    let batTriggeredNow = false;
    if (curSb.striker?.marvelTheme && !curSb.needsNextBatter) {
      const key = `${match.matchId}_mbat_${curSb.inningsNumber}_${curSb.strikerSlot}`;
      if (marvelBatKeyRef.current !== key) {
        marvelBatKeyRef.current = key;
        marvelBatStartRef.current = -1; // initialized on next useFrame tick!
        marvelBatShookRef.current = false;
        setMarvelBatFx({ theme: curSb.striker.marvelTheme, active: true });
        batTriggeredNow = true;
      }
    } else if (!curSb.striker?.marvelTheme && marvelBatFx.active) {
      setMarvelBatFx({ theme: null, active: false });
    }
    if (curSb.bowler?.marvelTheme && !curSb.needsBowler) {
      const overNum = Math.floor((curSb.legalBalls || 0) / 6);
      const key = `${match.matchId}_mbowl_${curSb.inningsNumber}_${curSb.bowlerSlot}_${overNum}`;
      if (marvelBowlKeyRef.current !== key) {
        marvelBowlKeyRef.current = key;
        if (marvelBowlDelayRef.current) clearTimeout(marvelBowlDelayRef.current);
        const startBowlerFx = () => {
          marvelBowlDelayRef.current = null;
          marvelBowlStartRef.current = -1;
          marvelBowlShookRef.current = false;
          setMarvelBowlFx({ theme: curSb.bowler.marvelTheme, active: true });
        };
        // If a Marvel batter AND bowler enter together, stagger so BOTH get their own full blackout spotlight!
        if (batTriggeredNow) {
          marvelBowlDelayRef.current = setTimeout(startBowlerFx, 2750);
        } else {
          startBowlerFx();
        }
      }
    } else if (!curSb.bowler?.marvelTheme && marvelBowlFx.active) {
      if (marvelBowlDelayRef.current) {
        clearTimeout(marvelBowlDelayRef.current);
        marvelBowlDelayRef.current = null;
      }
      setMarvelBowlFx({ theme: null, active: false });
    }
  }, [match?.matchId, match?.status, match?.scoreboard?.inningsNumber, match?.scoreboard?.striker?.marvelTheme, match?.scoreboard?.strikerSlot, match?.scoreboard?.bowler?.marvelTheme, match?.scoreboard?.bowlerSlot, match?.scoreboard?.needsOpeners, match?.scoreboard?.needsNextBatter, match?.scoreboard?.needsBowler, match?.scoreboard?.legalBalls]);

  const lastMarvelPreviewIdRef = useRef(null);
  const [previewDance, setPreviewDance] = useState(false);
  const [victoryDanceReady, setVictoryDanceReady] = useState(false);

  // Wait for the winning shot or winning bowl animation to finish BEFORE starting the victory dance!
  useEffect(() => {
    setVictoryDanceReady(false);
  }, [match?.matchId]);

  useEffect(() => {
    if (match?.status !== 'completed') {
      setVictoryDanceReady(false);
      return;
    }
    if (match?.result?.reason === 'forfeit') {
      setVictoryDanceReady(true);
      return;
    }
    // If no ball animation is running (e.g., opened an already-finished match), allow dancing immediately
    if (!animEvent && phaseRef.current === 'idle') {
      setVictoryDanceReady(true);
    }
  }, [match?.status, match?.result?.reason, animEvent]);

  useEffect(() => {
    if (!previewEvent?.id || previewEvent.id === lastMarvelPreviewIdRef.current) return;
    lastMarvelPreviewIdRef.current = previewEvent.id;
    if (previewEvent.kind === 'marvel' && previewEvent.theme) {
      phaseRef.current = 'idle';
      setPreviewDance(false);
      if (previewEvent.side === 'bowl') {
        setMarvelBatFx({ theme: null, active: false });
        marvelBowlStartRef.current = -1;
        marvelBowlShookRef.current = false;
        setMarvelBowlFx({ theme: previewEvent.theme, active: true });
      } else {
        setMarvelBowlFx({ theme: null, active: false });
        marvelBatStartRef.current = -1;
        marvelBatShookRef.current = false;
        setMarvelBatFx({ theme: previewEvent.theme, active: true });
      }
    } else if (previewEvent.kind === 'dance') {
      phaseRef.current = 'idle';
      setMarvelBatFx({ theme: null, active: false });
      setPreviewDance(true);
      setTimeout(() => setPreviewDance(false), 3800);
    } else if (previewEvent.kind === 'clear') {
      setPreviewDance(false);
      setMarvelBatFx({ theme: null, active: false });
      setMarvelBowlFx({ theme: null, active: false });
    }
  }, [previewEvent]);

  useEffect(() => {
    if (!animEvent || animEvent.triggerId === lastSeqRef.current) return;
    lastSeqRef.current = animEvent.triggerId;

    phaseRef.current = 'runup';
    phaseTimeRef.current = 0;
    batProgressRef.current = 0;
    bowlProgressRef.current = 0;
    setBowlerState('runup');
    setBatterState('idle');
    setNonStrikerState('idle');
    setCatchFielderState('idle');
    setFielderStates(['walk_in', 'walk_in', 'walk_in']);
    fielderStageRef.current = 'runup';
    setKeeperState('idle');
    setStumpsShattered(false);
    shatterTimeRef.current = 0;
    setCrowdCheer(false);
    setUmpireState('idle');
    shakeRef.current = 0;
    setBurst({ active: false, color: '#facc15', secondary: '#a855f7', origin: [0, 1.5, BATTING_Z] });
    setGodBeam(Boolean(animEvent.ball?.godarkoEvent));
    setPowerFlicker(animEvent.ball?.unexpectedEvent?.type === 'POWER_CUT');
    setActiveUnexpected(animEvent.ball?.unexpectedEvent?.type || null);
    eventTimeRef.current = 0;
    authorityStageRef.current = 'none';
    recessTriggeredRef.current = false;
    catchOutAppliedRef.current = false;
    if (marvelBowlDelayRef.current) {
      clearTimeout(marvelBowlDelayRef.current);
      marvelBowlDelayRef.current = null;
    }
    setVictoryDanceReady(false);
    if (strikerGroupRef.current) strikerGroupRef.current.scale.setScalar(1);
    if (bowlerGroupRef.current) bowlerGroupRef.current.scale.setScalar(1);
    setMarvelBatFx((prev) => (prev.active ? { theme: null, active: false } : prev));
    setMarvelBowlFx((prev) => (prev.active ? { theme: null, active: false } : prev));
  }, [animEvent]);

  const lookTarget = useMemo(() => new THREE.Vector3(0, 1.6, -2.5), []);
  const desiredCam = useMemo(() => new THREE.Vector3(0, 4.8, 12.2), []);

  useFrame((state, rawDelta) => {
    const safeRaw = Math.min(rawDelta, 0.05);
    // Crisp Hitstop micro-freeze on big impacts (Six / Wicket / Window Break)!
    if (hitstopRef.current > 0) {
      hitstopRef.current = Math.max(0, hitstopRef.current - safeRaw);
      if (shakeRef.current > 0.005) {
        camera.position.x += (Math.random() - 0.5) * shakeRef.current * 0.8;
        camera.position.y += (Math.random() - 0.5) * shakeRef.current * 0.8;
      }
      camera.lookAt(lookTarget);
      return;
    }
    const speedScale = animEvent?.slowMo ? 0.38 : 1;
    const delta = safeRaw * speedScale;
    const t = state.clock.getElapsedTime();
    const ev = animEvent?.ball;

    // Advance delivery animation state machine
    if (phaseRef.current === 'runup') {
      phaseTimeRef.current += delta;
      const p = Math.min(1, phaseTimeRef.current / 0.65);
      if (bowlerGroupRef.current) {
        bowlerGroupRef.current.position.set(0.62, 0, THREE.MathUtils.lerp(9.6, BOWLING_Z, p));
      }
      if (ballRef.current) {
        ballRef.current.visible = true;
        ballRef.current.position.set(0.45, 1.35 + Math.sin(t * 14) * 0.08, bowlerGroupRef.current?.position.z ?? BOWLING_Z);
      }
      if (p >= 1) {
        phaseRef.current = 'delivery';
        phaseTimeRef.current = 0;
        setBowlerState('bowl');
      }
    } else if (phaseRef.current === 'delivery') {
      phaseTimeRef.current += delta;
      const duration = ev?.delivery === 'Slower Ball' ? 0.85 : ['Yorker', 'Bouncer', 'Inswing'].includes(ev?.delivery) ? 0.56 : 0.68;
      const p = Math.min(1, phaseTimeRef.current / duration);
      bowlProgressRef.current = p;

      // Realistic delivery curves (Pace: Inswing, Outswing, Bouncer, Reverse Swing, Yorker | Spin: Googly, Doosra, Leg Spin, Off Spin)
      let curveX = 0;
      if (ev?.delivery === 'Inswing') curveX = Math.sin(p * Math.PI) * 0.58 - p * 0.25;
      else if (ev?.delivery === 'Outswing') curveX = -Math.sin(p * Math.PI) * 0.6 + p * 0.35;
      else if (ev?.delivery === 'Reverse Swing') curveX = p < 0.58 ? 0.12 : Math.pow((p - 0.58) / 0.42, 2) * -0.95;
      else if (ev?.delivery === 'Googly') curveX = p < 0.65 ? -p * 0.35 : -0.22 + (p - 0.65) * 1.45;
      else if (ev?.delivery === 'Doosra') curveX = p < 0.64 ? p * 0.34 : 0.22 - (p - 0.64) * 1.55;
      else if (ev?.delivery === 'Leg Spin') curveX = p < 0.68 ? p * 0.32 : 0.22 - (p - 0.68) * 1.3;
      else if (ev?.delivery === 'Off Spin') curveX = p < 0.68 ? -p * 0.28 : -0.19 + (p - 0.68) * 1.25;

      const bounceP = ev?.delivery === 'Yorker' ? 0.92 : ev?.delivery === 'Bouncer' ? 0.45 : 0.72;
      let y;
      if (p < bounceP) {
        const bp = p / bounceP;
        y = THREE.MathUtils.lerp(2.0, 0.14, bp * bp);
      } else {
        const ap = (p - bounceP) / (1 - bounceP);
        const bounceHeight = ev?.delivery === 'Bouncer' ? 1.85 : ev?.delivery === 'Yorker' ? 0.25 : 0.95;
        y = 0.14 + Math.sin(ap * Math.PI * 0.62) * bounceHeight;
      }

      const z = THREE.MathUtils.lerp(RELEASE_Z, BATTING_Z + 0.15, p);
      const releaseX = curveX + (1 - p) * 0.42;

      if (ballRef.current) {
        ballRef.current.position.set(releaseX, y, z);
        ballRef.current.rotation.x += delta * 24;
        ballRef.current.rotation.z += delta * 18;
      }
      if (dustRef.current) {
        dustRef.current.visible = Math.abs(p - bounceP) < 0.15;
        dustRef.current.position.set(curveX, 0.08, THREE.MathUtils.lerp(RELEASE_Z, BATTING_Z, bounceP));
        dustRef.current.scale.setScalar(1 + (p - bounceP + 0.15) * 4);
      }

      // Trigger authentic side- & delivery-matched bat swing shortly before ball arrives!
      if (p > 0.70 && ev) {
        const isSpin = ['Googly', 'Doosra', 'Leg Spin', 'Off Spin'].includes(ev.delivery);
        const dir = ev.shotDirection || 'straight';
        if (ev.missedSix) {
          setBatterState('bat_miss');
        } else if (ev.isWicket) {
          setBatterState(dir === 'leg' ? 'bat_pull' : dir === 'off' ? 'bat_cut' : isSpin ? 'bat_sweep' : 'bat_drive');
        } else if (ev.runs >= 6) {
          if (ev.delivery === 'Yorker' || ev.godarkoEvent) setBatterState('bat_helicopter');
          else if (dir === 'leg') setBatterState(isSpin ? 'bat_sweep' : 'bat_pull');
          else if (dir === 'off') setBatterState('bat_loft');
          else setBatterState('bat_loft');
        } else if (ev.runs === 4) {
          if (dir === 'leg') setBatterState(isSpin ? 'bat_sweep' : 'bat_pull');
          else if (dir === 'off') setBatterState('bat_cut');
          else setBatterState('bat_drive');
        } else if (ev.runs === 2) {
          setBatterState(dir === 'leg' ? 'bat_flick' : dir === 'off' ? 'bat_cut' : 'bat_drive');
        } else if (ev.runs === 1) {
          setBatterState(dir === 'off' ? 'bat_cut' : 'bat_flick');
        } else {
          setBatterState('bat_defend');
        }
      }

      if (p >= 1) {
        phaseRef.current = 'outcome';
        phaseTimeRef.current = 0;
        if (dustRef.current) dustRef.current.visible = false;

        if (ev?.isWicket) {
          const isCatch = ev.wicketType === 'Caught' || ev.wicketType === 'Caught Behind';
          const isStumped = ev.wicketType === 'Stumped';
          const isRunOut = ev.wicketType === 'Run Out';
          if (isCatch) {
            // Keep stumps intact for catches! Fielder sprints first, then leaps to snatch!
            setStumpsShattered(false);
            if (ev.wicketType === 'Caught Behind') {
              // Beat 1: Nick off outside edge! Batter swings & misses; keeper dives to intercept!
              setBatterState('bat_miss');
              setKeeperState('dive');
            } else {
              setCatchFielderState('run');
            }
          } else if (isStumped) {
            // Batter charged out & missed! Keeper lunges forward to whip off the bails at tOut=0.58!
            setStumpsShattered(false);
            setBatterState('bat_miss');
            setKeeperState('run');
          } else if (isRunOut) {
            setStumpsShattered(true);
            setBatterState('run');
            setNonStrikerState('run');
          } else {
            // BOWLED / LBW: dramatic beaten swing + exploding Zing timber!
            setStumpsShattered(ev.wicketType !== 'LBW');
            setBatterState('bat_miss');
            setKeeperState('cheer');
          }
          setBowlerState('celebrate');
          setCrowdCheer(true);
          setUmpireState('out');
          shakeRef.current = isStumped ? 0.14 : (ev.wicketType === 'Bowled' ? 0.42 : 0.28);
          hitstopRef.current = animEvent?.slowMo ? 0 : (isStumped ? 0 : (ev.wicketType === 'Bowled' ? 0.11 : 0.075));
          if (!isStumped) {
            setBurst({
              active: true,
              color: ev.godarkoEvent ? '#facc15' : (ev.wicketType === 'Caught Behind' ? '#fef08a' : '#ef4444'),
              secondary: ev.wicketType === 'Bowled' ? '#facc15' : '#a855f7',
              origin: ev.wicketType === 'Caught Behind'
                ? [0.32, 1.05, BATTING_Z]
                : isCatch
                  ? [-3.5, 2.2, -1.8]
                  : [0, 0.72, BATTING_Z - 0.45],
            });
          }
        } else if (ev?.runs >= 4) {
          setBatterState('celebrate');
          setCrowdCheer(true);
          setUmpireState(ev.runs === 6 ? 'celebrate' : 'idle');
          shakeRef.current = ev.runs === 6 ? 0.24 : 0.1;
          hitstopRef.current = animEvent?.slowMo ? 0 : (ev.runs === 6 ? 0.085 : 0.04);
          const windowBroke = ev.chaosEvent?.type === 'WINDOW_BROKEN';
          setBurst({
            active: true,
            color: windowBroke ? '#e0f2fe' : ev.runs === 6 ? '#facc15' : '#f59e0b',
            secondary: windowBroke ? '#7dd3fc' : ev.runs === 6 ? '#d946ef' : '#38bdf8',
            origin: windowBroke ? [-11.5, 4.3, -1] : [0, 1.5, BATTING_Z],
          });
        } else if (ev?.runs === 1 || ev?.runs === 2) {
          setBatterState('run');
          setNonStrikerState('run');
        }
      }
    } else if (phaseRef.current === 'outcome') {
      phaseTimeRef.current += delta;
      eventTimeRef.current = phaseTimeRef.current;
      batProgressRef.current = Math.min(1, phaseTimeRef.current / 0.55);
      const tOut = phaseTimeRef.current;

      // ===== TEACHER / PRINCIPAL ARRIVAL: DOOR OPENS & EVERYONE SCRAMBLES TO THEIR BENCHES! =====
      const isAuthorityHere = activeUnexpected === 'TEACHER_SCOLDING' || activeUnexpected === 'PRINCIPAL_PATROL';
      if (isAuthorityHere) {
        const sk = Math.min(1, tOut / 1.05);
        // Open classroom door dramatically
        if (doorPivotRef.current) {
          doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(0, -1.25, Math.min(1, tOut / 0.5));
        }
        // Teacher / Principal walks through doorway into classroom!
        if (authorityRef.current) {
          authorityRef.current.position.x = THREE.MathUtils.lerp(14.8, 10.6, Math.min(1, tOut / 0.9));
        }
        // Only trigger React anim state changes ONCE per transition (NEVER every frame!)
        if (sk < 0.98 && authorityStageRef.current !== 'running') {
          authorityStageRef.current = 'running';
          setBatterState('run');
          setNonStrikerState('run');
          setBowlerState('runup');
          setCatchFielderState('run');
        } else if (sk >= 0.98 && authorityStageRef.current !== 'parked') {
          authorityStageRef.current = 'parked';
          setBatterState('idle');
          setNonStrikerState('idle');
          setBowlerState('idle');
          setCatchFielderState('idle');
        }
        if (strikerGroupRef.current) {
          strikerGroupRef.current.position.x = THREE.MathUtils.lerp(0.56, -8.8, sk);
          strikerGroupRef.current.position.z = THREE.MathUtils.lerp(BATTING_Z + 0.48, -4.4, sk);
        }
        if (nonStrikerGroupRef.current) {
          nonStrikerGroupRef.current.position.x = THREE.MathUtils.lerp(-0.85, -8.8, sk);
          nonStrikerGroupRef.current.position.z = THREE.MathUtils.lerp(BOWLING_Z - 0.45, 3.2, sk);
        }
        if (bowlerGroupRef.current) {
          bowlerGroupRef.current.position.x = THREE.MathUtils.lerp(0.62, 8.8, sk);
          bowlerGroupRef.current.position.z = THREE.MathUtils.lerp(BOWLING_Z, 7.0, sk);
        }
        if (keeperGroupRef.current) {
          keeperGroupRef.current.position.x = THREE.MathUtils.lerp(0.05, -8.8, sk);
          keeperGroupRef.current.position.z = THREE.MathUtils.lerp(BATTING_Z - 2.3, -8.2, sk);
        }
        if (catchFielderRef.current) {
          catchFielderRef.current.position.x = THREE.MathUtils.lerp(-5.8, -8.8, sk);
          catchFielderRef.current.position.z = THREE.MathUtils.lerp(-2.5, -0.6, sk);
        }
        if (fieldersGroupRef.current) {
          fieldersGroupRef.current.position.x = THREE.MathUtils.lerp(0, 2.2, sk);
        }
      } else if (activeUnexpected === 'RECESS_BELL' && !recessTriggeredRef.current) {
        recessTriggeredRef.current = true;
        setCrowdCheer(true);
      }

      if (ev?.isWicket) {
        const isCatch = ev.wicketType === 'Caught' || ev.wicketType === 'Caught Behind';
        const isStumped = ev.wicketType === 'Stumped';
        const isRunOut = ev.wicketType === 'Run Out';

        if (isCatch) {
          const isBehind = ev.wicketType === 'Caught Behind';
          const k = Math.min(1, tOut / (isBehind ? 0.56 : 1.05));
          const startX = isBehind ? 0.34 : 0;
          const targetX = isBehind ? 1.08 : -3.5;
          const targetZ = isBehind ? BATTING_Z - 2.15 : -1.8;
          if (ballRef.current) {
            if (k < 1) {
              // Crisp outside-edge deflection into keeper's diving lane!
              ballRef.current.position.set(
                THREE.MathUtils.lerp(startX, targetX, k),
                (isBehind ? 1.02 : 1.2) + Math.sin(k * Math.PI) * (isBehind ? 0.62 : 4.6),
                THREE.MathUtils.lerp(BATTING_Z, targetZ, k)
              );
            } else {
              // Ball locked tightly in gloves; tossed slightly up during celebration!
              const pop = isBehind && tOut > 0.85 ? Math.abs(Math.sin((tOut - 0.85) * 4.5)) * 0.42 : 0;
              ballRef.current.position.set(targetX, (isBehind ? 1.12 : 2.15) + pop, targetZ);
            }
          }
          if (catchFielderRef.current && !isBehind) {
            const runK = Math.min(1, tOut / 0.72);
            catchFielderRef.current.position.x = THREE.MathUtils.lerp(-5.8, -3.5, runK);
            catchFielderRef.current.position.z = THREE.MathUtils.lerp(-2.5, -1.8, runK);
            if (tOut > 0.65 && tOut < 1.08 && authorityStageRef.current !== 'catching') {
              authorityStageRef.current = 'catching';
              setCatchFielderState('catch');
            } else if (tOut >= 1.15 && authorityStageRef.current !== 'catch_cheer') {
              authorityStageRef.current = 'catch_cheer';
              setCatchFielderState('cheer');
            }
          } else if (keeperGroupRef.current && isBehind) {
            // Explosive sideways keeper dive to snare the thin outside edge!
            const diveK = Math.min(1, Math.max(0, tOut / 0.52));
            keeperGroupRef.current.position.x = THREE.MathUtils.lerp(0.05, 1.08, diveK);
            keeperGroupRef.current.position.z = THREE.MathUtils.lerp(BATTING_Z - 2.3, BATTING_Z - 2.15, diveK);
            keeperGroupRef.current.rotation.y = THREE.MathUtils.lerp(0, 0.95, Math.min(1, diveK * 1.4));
            if (tOut >= 0.62 && tOut < 0.88 && authorityStageRef.current !== 'keeper_catch') {
              authorityStageRef.current = 'keeper_catch';
              setKeeperState('catch');
              keeperGroupRef.current.rotation.y = 0.25;
            } else if (tOut >= 0.88 && authorityStageRef.current !== 'keeper_cheer') {
              authorityStageRef.current = 'keeper_cheer';
              setKeeperState('cheer');
              keeperGroupRef.current.rotation.y = 0;
            }
          }
          if (tOut > (isBehind ? 0.56 : 1.02) && !catchOutAppliedRef.current) {
            catchOutAppliedRef.current = true;
            setBatterState('out');
            shakeRef.current = isBehind ? 0.28 : 0.22;
            hitstopRef.current = animEvent?.slowMo ? 0 : 0.08;
            setBurst({
              active: true,
              color: '#facc15',
              secondary: '#ef4444',
              origin: [targetX, isBehind ? 1.15 : 2.2, targetZ],
            });
          }
        } else if (isStumped) {
          // Dramatic 3-beat STUMPED OUT sequence:
          // 1) Batter charges down pitch out of crease & misses
          // 2) Keeper collects & sprints right up to the stumps
          // 3) Bails explode off the stumps RIGHT as keeper arrives!
          const chargeK = Math.min(1, tOut / 0.42);
          if (strikerGroupRef.current) {
            strikerGroupRef.current.position.z = THREE.MathUtils.lerp(BATTING_Z + 0.48, -3.15, chargeK);
            strikerGroupRef.current.position.x = THREE.MathUtils.lerp(0.56, 0.22, chargeK);
          }
          if (keeperGroupRef.current) {
            const keepK = Math.min(1, Math.max(0, (tOut - 0.16) / 0.44));
            keeperGroupRef.current.position.z = THREE.MathUtils.lerp(BATTING_Z - 2.3, BATTING_Z - 0.85, keepK);
            keeperGroupRef.current.position.x = THREE.MathUtils.lerp(0.05, 0.12, keepK);
          }
          if (ballRef.current) {
            if (tOut < 0.28) {
              const bk = tOut / 0.28;
              ballRef.current.position.set(0.08, THREE.MathUtils.lerp(0.95, 1.05, bk), THREE.MathUtils.lerp(BATTING_Z, BATTING_Z - 2.15, bk));
            } else {
              const kk = Math.min(1, (tOut - 0.28) / 0.32);
              ballRef.current.position.set(0.1, THREE.MathUtils.lerp(1.05, 0.92, kk), THREE.MathUtils.lerp(BATTING_Z - 2.15, BATTING_Z - 0.45, kk));
            }
          }
          if (tOut >= 0.58 && !catchOutAppliedRef.current) {
            catchOutAppliedRef.current = true;
            setStumpsShattered(true);
            setBatterState('out');
            setKeeperState('cheer');
            shakeRef.current = 0.32;
            hitstopRef.current = animEvent?.slowMo ? 0 : 0.085;
            setBurst({
              active: true,
              color: '#ef4444',
              secondary: '#facc15',
              origin: [0, 0.95, BATTING_Z - 0.45],
            });
          }
          if (tOut >= 0.58) {
            shatterTimeRef.current = tOut - 0.58;
          }
        } else if (isRunOut) {
          shatterTimeRef.current = Math.max(0, tOut - 0.52);
          const rk = Math.min(1, tOut / 0.75);
          if (strikerGroupRef.current) {
            strikerGroupRef.current.position.z = THREE.MathUtils.lerp(BATTING_Z + 0.48, 0.2, rk);
          }
          if (nonStrikerGroupRef.current) {
            nonStrikerGroupRef.current.position.z = THREE.MathUtils.lerp(BOWLING_Z - 0.45, -1.6, rk);
          }
          if (ballRef.current) {
            if (tOut < 0.55) {
              const fk = tOut / 0.55;
              ballRef.current.position.set(THREE.MathUtils.lerp(0, 4.2, fk), 0.25, THREE.MathUtils.lerp(BATTING_Z, 0.5, fk));
            } else {
              const tk = Math.min(1, (tOut - 0.55) / 0.28);
              ballRef.current.position.set(THREE.MathUtils.lerp(4.2, 0, tk), THREE.MathUtils.lerp(0.9, 0.6, tk), THREE.MathUtils.lerp(0.5, BATTING_Z - 0.45, tk));
            }
          }
          if (tOut > 0.85 && !catchOutAppliedRef.current) {
            catchOutAppliedRef.current = true;
            setBatterState('out');
            setNonStrikerState('idle');
          }
        } else {
          // Dramatic BOWLED timber cartwheel + ball ricochet off middle stump!
          shatterTimeRef.current = tOut;
          if (ballRef.current) {
            const rk = Math.min(1, tOut / 0.9);
            ballRef.current.position.set(
              Math.sin(tOut * 3.5) * 0.65 * rk + 0.2 * rk,
              Math.max(0.14, 0.55 + Math.sin(rk * Math.PI) * 1.1 - rk * 0.55),
              BATTING_Z - 0.45 - tOut * 4.2
            );
          }
          if (tOut > 0.42 && !catchOutAppliedRef.current) {
            catchOutAppliedRef.current = true;
            setBatterState('out');
          }
        }
      } else if (ev?.runs >= 6) {
        const dir = ev.shotDirection || 'straight';
        const k = Math.min(1, tOut / 1.55);
        const sixTargetX = ev.chaosEvent?.type === 'WINDOW_BROKEN'
          ? -10.8
          : ev.godarkoEvent
            ? (dir === 'off' ? -6.5 : dir === 'leg' ? 6.5 : 1.0)
            : dir === 'off'
              ? -8.6
              : dir === 'leg'
                ? 8.6
                : 0.8;
        const sixTargetZ = dir === 'straight' ? 12.6 : 9.2;
        if (ballRef.current) {
          ballRef.current.position.set(
            THREE.MathUtils.lerp(0, sixTargetX, k),
            1.2 + Math.sin(k * Math.PI) * 6.5,
            THREE.MathUtils.lerp(BATTING_Z, sixTargetZ, k)
          );
        }
      } else if (ev?.runs === 4) {
        const dir = ev.shotDirection || 'straight';
        const k = Math.min(1, tOut / 1.25);
        const fourTargetX = dir === 'off' ? -9.2 : dir === 'leg' ? 9.2 : -1.0;
        const fourTargetZ = dir === 'straight' ? 10.6 : 4.2;
        if (ballRef.current) {
          ballRef.current.position.set(
            THREE.MathUtils.lerp(0, fourTargetX, k),
            0.16 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.45 * (1 - k),
            THREE.MathUtils.lerp(BATTING_Z, fourTargetZ, k)
          );
        }
      } else if (ev?.runs === 2) {
        // Double: BOTH batters sprint across to opposite crease AND sprint back!
        const dir = ev.shotDirection || 'straight';
        const k = Math.min(1, tOut / 1.65);
        const leg = k <= 0.5 ? k * 2 : (1 - k) * 2;
        if (strikerGroupRef.current) {
          strikerGroupRef.current.position.z = THREE.MathUtils.lerp(BATTING_Z + 0.48, BOWLING_Z - 0.5, leg);
          strikerGroupRef.current.position.x = 0.65;
        }
        if (nonStrikerGroupRef.current) {
          nonStrikerGroupRef.current.position.z = THREE.MathUtils.lerp(BOWLING_Z - 0.45, BATTING_Z + 0.3, leg);
          nonStrikerGroupRef.current.position.x = -0.85;
        }
        if (ballRef.current) {
          const dblX = dir === 'off' ? -6.4 : dir === 'leg' ? 6.4 : 1.2;
          ballRef.current.position.set(
            THREE.MathUtils.lerp(0, dblX, Math.min(1, tOut / 1.2)),
            0.18 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.3,
            THREE.MathUtils.lerp(BATTING_Z, dir === 'straight' ? 4.8 : 1.5, Math.min(1, tOut / 1.2))
          );
        }
      } else if (ev?.runs === 1) {
        // Single: BOTH batters visibly sprint and SWAP ENDS (strike change animation)!
        const dir = ev.shotDirection || 'straight';
        const k = Math.min(1, tOut / 1.25);
        if (strikerGroupRef.current) {
          strikerGroupRef.current.position.z = THREE.MathUtils.lerp(BATTING_Z + 0.48, BOWLING_Z - 0.45, k);
          strikerGroupRef.current.position.x = THREE.MathUtils.lerp(0.56, -0.85, k);
        }
        if (nonStrikerGroupRef.current) {
          nonStrikerGroupRef.current.position.z = THREE.MathUtils.lerp(BOWLING_Z - 0.45, BATTING_Z + 0.48, k);
          nonStrikerGroupRef.current.position.x = THREE.MathUtils.lerp(-0.85, 0.56, k);
        }
        if (ballRef.current) {
          const sglX = dir === 'off' ? -4.8 : dir === 'leg' ? 4.8 : 0.8;
          ballRef.current.position.set(
            THREE.MathUtils.lerp(0, sglX, k),
            0.18 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.25,
            THREE.MathUtils.lerp(BATTING_Z, dir === 'straight' ? 3.2 : 0.6, k)
          );
        }
      } else if (ev?.isExtra) {
        const k = Math.min(1, tOut / 0.9);
        if (ballRef.current) {
          ballRef.current.position.set(2.4 * k, 0.5, BATTING_Z - 3.5 * k);
        }
      } else {
        // Dot / defend
        const k = Math.min(1, tOut / 0.7);
        if (ballRef.current) {
          ballRef.current.position.set(0.35 * k, 0.14, BATTING_Z + 1.4 * k);
        }
      }

      if (tOut > (activeUnexpected === 'TEACHER_SCOLDING' || activeUnexpected === 'PRINCIPAL_PATROL' ? 3.2 : 2.4)) {
        phaseRef.current = 'idle';
        if (match?.status === 'completed') {
          setVictoryDanceReady(true);
        }
        setBowlerState('idle');
        setBatterState('idle');
        setNonStrikerState('idle');
        setCatchFielderState('idle');
        setFielderStates(['idle', 'idle', 'idle']);
        fielderStageRef.current = 'idle';
        setKeeperState('idle');
        setCrowdCheer(false);
        setGodBeam(false);
        setPowerFlicker(false);
        setActiveUnexpected(null);
        setUmpireState('idle');
        authorityStageRef.current = 'none';
        recessTriggeredRef.current = false;
        catchOutAppliedRef.current = false;
        if (doorPivotRef.current) doorPivotRef.current.rotation.y = 0;
        if (authorityRef.current) authorityRef.current.position.x = 15.2;
        if (bowlerGroupRef.current) bowlerGroupRef.current.position.set(0.62, 0, BOWLING_Z);
        if (strikerGroupRef.current) strikerGroupRef.current.position.set(0.56, 0, BATTING_Z + 0.48);
        if (nonStrikerGroupRef.current) nonStrikerGroupRef.current.position.set(-0.85, 0, BOWLING_Z - 0.45);
        if (keeperGroupRef.current) {
          keeperGroupRef.current.position.set(0.05, 0, BATTING_Z - 2.3);
          keeperGroupRef.current.rotation.y = 0;
        }
        if (catchFielderRef.current) catchFielderRef.current.position.set(-5.8, 0, -2.5);
        if (fieldersGroupRef.current) fieldersGroupRef.current.position.set(0, 0, 0);
        if (ballRef.current) ballRef.current.position.set(0.45, 1.35, BOWLING_Z);
      }
    } else {
      // Idle positioning (plus Marvel Edition superhero entrance animations!)
      const applyHeroEntrance = (groupRef, fx, startRef, shookRef, basePos) => {
        if (!groupRef.current) return;
        if (fx.active && fx.theme) {
          if (startRef.current === -1) startRef.current = t;
          const elapsed = t - (startRef.current ?? t);
          const dur = 2.6;
          if (elapsed >= 0 && elapsed < dur) {
            const k = Math.min(1, elapsed / 1.1);
            const eased = 1 - Math.pow(1 - k, 3);
            let ox = 0;
            let oy = 0;
            let oz = 0;
            let sc = 1;
            if (fx.theme === 'spider') {
              // Drops straight down from the classroom ceiling on a silk web!
              oy = THREE.MathUtils.lerp(6.4, 0, eased);
              if (k > 0.85) oy += Math.sin(((k - 0.85) / 0.15) * Math.PI) * 0.25;
            } else if (fx.theme === 'ironman') {
              // Flies down from the upper sky with hover touchdown!
              ox = THREE.MathUtils.lerp(3.2, 0, eased);
              oy = THREE.MathUtils.lerp(6.6, 0, eased);
              oz = THREE.MathUtils.lerp(1.6, 0, eased);
            } else if (fx.theme === 'scarlet') {
              // Wanda uses chaos magic and rises straight up from the ground!
              oy = THREE.MathUtils.lerp(-2.2, 0, eased);
              if (k >= 1 && elapsed < 2.2) oy = Math.sin((elapsed - 1.1) * 5) * 0.12;
            } else if (fx.theme === 'hulk') {
              // Hulk leaps high and smashes the pitch!
              const slamK = Math.min(1, elapsed / 0.42);
              oy = THREE.MathUtils.lerp(5.4, 0, slamK * slamK);
              sc = THREE.MathUtils.lerp(1.18, 1.0, Math.min(1, elapsed / 1.4));
              if (elapsed >= 0.35 && !shookRef.current) {
                shookRef.current = true;
                shakeRef.current = 0.52;
              }
            } else if (fx.theme === 'thor') {
              const slamK = Math.min(1, elapsed / 0.48);
              oy = THREE.MathUtils.lerp(5.8, 0, slamK * slamK);
              if (elapsed >= 0.4 && !shookRef.current) {
                shookRef.current = true;
                shakeRef.current = 0.34;
              }
            } else if (fx.theme === 'antman') {
              // Shrinks up from tiny ant-size!
              sc = THREE.MathUtils.lerp(0.08, 1.0, eased);
            } else if (fx.theme === 'captain') {
              oy = THREE.MathUtils.lerp(5.4, 0, eased);
              oz = THREE.MathUtils.lerp(-2.0, 0, eased);
            } else if (fx.theme === 'panther') {
              oy = THREE.MathUtils.lerp(3.6, 0, eased);
            }
            groupRef.current.position.set(basePos[0] + ox, basePos[1] + oy, basePos[2] + oz);
            groupRef.current.scale.setScalar(sc);
            return;
          }
        }
        groupRef.current.position.set(basePos[0], basePos[1], basePos[2]);
        groupRef.current.scale.setScalar(1);
      };

      applyHeroEntrance(strikerGroupRef, marvelBatFx, marvelBatStartRef, marvelBatShookRef, [0.56, 0, BATTING_Z + 0.48]);
      applyHeroEntrance(bowlerGroupRef, marvelBowlFx, marvelBowlStartRef, marvelBowlShookRef, [0.62, 0, BOWLING_Z + Math.sin(t * 1.4) * 0.08]);

      // Marvel Spotlight Blackout: dim entire classroom & lock spotlight onto the entering hero!
      const batElapsed = marvelBatFx.active && marvelBatStartRef.current >= 0 ? t - marvelBatStartRef.current : 99;
      const bowlElapsed = marvelBowlFx.active && marvelBowlStartRef.current >= 0 ? t - marvelBowlStartRef.current : 99;
      const activeElapsed = Math.min(batElapsed, bowlElapsed);
      const isBlackout = activeElapsed >= 0 && activeElapsed < 2.6;
      const spotFade = isBlackout
        ? (activeElapsed < 1.95 ? Math.min(1, activeElapsed / 0.22) : Math.max(0, 1 - (activeElapsed - 1.95) / 0.65))
        : 0;

      const baseAmbient = powerFlicker ? 0.22 : pitchId === 'exam_tension' ? theme.ambientIntensity * 0.72 : theme.ambientIntensity;
      const baseDir = powerFlicker ? 0.42 : theme.sunIntensity;
      if (ambientLightRef.current) {
        ambientLightRef.current.intensity = THREE.MathUtils.lerp(baseAmbient, 0.04, spotFade);
      }
      if (dirLightRef.current) {
        dirLightRef.current.intensity = THREE.MathUtils.lerp(baseDir, 0.06, spotFade);
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.45, 0.03, spotFade);
      }
      if (blackoutRef.current) {
        blackoutRef.current.visible = spotFade > 0.02;
        if (blackoutRef.current.material) blackoutRef.current.material.opacity = spotFade * 0.78;
      }

      if (ballRef.current) {
        ballRef.current.position.set(0.45, 1.3 + Math.sin(t * 2.5) * 0.05, BOWLING_Z);
      }
    }

    // Restore classroom lights instantly whenever a real ball delivery is running
    if (phaseRef.current !== 'idle') {
      const baseAmbient = powerFlicker ? 0.22 : pitchId === 'exam_tension' ? theme.ambientIntensity * 0.72 : theme.ambientIntensity;
      const baseDir = powerFlicker ? 0.42 : theme.sunIntensity;
      if (ambientLightRef.current) ambientLightRef.current.intensity = baseAmbient;
      if (dirLightRef.current) dirLightRef.current.intensity = baseDir;
      if (hemiLightRef.current) hemiLightRef.current.intensity = 0.45;
      if (blackoutRef.current) blackoutRef.current.visible = false;
    }

    // Glowing trail orb + animated Legendary Fire / Lightning VFX follow ball
    if (trailRef.current && ballRef.current) {
      trailRef.current.position.copy(ballRef.current.position);
      trailRef.current.visible = phaseRef.current === 'delivery' || phaseRef.current === 'outcome';
    }
    if (ballVfxRef.current && ballRef.current) {
      ballVfxRef.current.position.copy(ballRef.current.position);
      ballVfxRef.current.rotation.y = t * 9;
      ballVfxRef.current.rotation.x = t * 6;
      const flicker = 0.9 + Math.sin(t * 22) * 0.25;
      ballVfxRef.current.scale.setScalar(flicker);
    }

    // Auto-adapt FOV on portrait AND short horizontal phones so the entire pitch, stumps, batsman, bowler & blackboard fit!
    const isLandscapePhone = size.width > size.height && size.height < 520;
    const targetFov = isPortrait ? 68 : isLandscapePhone ? 56 : 50;
    if (Math.abs(camera.fov - targetFov) > 0.5) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    // Live 3D Field Placement + Reactive Fielder Chase / Dive / Throw / Despair / Walk-In!
    if (fieldersGroupRef.current && !(activeUnexpected === 'TEACHER_SCOLDING' || activeUnexpected === 'PRINCIPAL_PATROL')) {
      const fPreset = sb?.fieldPreset || 'balanced';
      const fTargets = fPreset === 'attacking'
        ? [[3.8, -3.2], [-3.8, 1.8], [4.1, 1.8]]
        : fPreset === 'boundary'
          ? [[7.5, -1.5], [-7.5, 6.2], [7.6, 6.4]]
          : [[5.9, -2.0], [-5.6, 4.4], [6.1, 4.6]];
      const isRunupOrDel = phaseRef.current === 'runup' || phaseRef.current === 'delivery';
      const isOutcome = phaseRef.current === 'outcome';
      const dir = ev?.shotDirection || 'straight';
      // Match ball direction to closest outfielder (0: leg-square, 1: off-deep, 2: leg-deep)
      const chaserIdx = dir === 'off' ? 1 : dir === 'leg' ? (ev?.runs === 1 ? 0 : 2) : (ev?.runs >= 4 ? 1 : 2);
      const tOut = phaseTimeRef.current;

      // Update discrete fielder animation states ONLY when stage changes (zero GC lag!)
      let nextStage = 'idle';
      let nextStates = null;
      if (isRunupOrDel) {
        nextStage = 'walk_in';
        nextStates = ['walk_in', 'walk_in', 'walk_in'];
      } else if (isOutcome && ev?.isWicket) {
        if (ev.wicketType === 'Run Out' && tOut < 0.72) {
          nextStage = 'runout_throw';
          nextStates = [tOut < 0.52 ? 'run' : 'throw', 'walk_in', 'walk_in'];
        } else {
          nextStage = 'wkt_cheer';
          nextStates = ['cheer', 'cheer', 'cheer'];
        }
      } else if (isOutcome && ev?.runs >= 6) {
        nextStage = tOut < 0.9 ? 'six_watch' : 'six_despair';
        nextStates = tOut < 0.9
          ? ['walk_in', 'walk_in', 'walk_in']
          : ['despair', chaserIdx === 1 ? 'despair' : 'idle', chaserIdx === 2 ? 'despair' : 'idle'];
      } else if (isOutcome && ev?.runs === 4) {
        nextStage = tOut < 0.65 ? 'four_chase' : tOut < 1.15 ? 'four_dive' : 'four_despair';
        const act = tOut < 0.65 ? 'run' : tOut < 1.15 ? 'dive' : 'despair';
        nextStates = [0, 1, 2].map((i) => (i === chaserIdx ? act : 'walk_in'));
      } else if (isOutcome && (ev?.runs === 1 || ev?.runs === 2)) {
        nextStage = tOut < 0.78 ? 'run_chase' : 'run_throw';
        const act = tOut < 0.78 ? 'run' : 'throw';
        nextStates = [0, 1, 2].map((i) => (i === chaserIdx ? act : 'walk_in'));
      }
      if (nextStates && fielderStageRef.current !== nextStage) {
        fielderStageRef.current = nextStage;
        setFielderStates(nextStates);
      }

      fieldersGroupRef.current.children.forEach((child, idx) => {
        const base = fTargets[idx];
        if (!base) return;
        let tx = base[0];
        let tz = base[1];
        if (isRunupOrDel) {
          // Creep briskly inward toward the pitch as the bowler runs in!
          tx = base[0] * 0.87;
          tz = base[1] - 0.65;
        } else if (isOutcome && ev?.isWicket && ev.wicketType === 'Run Out' && idx === 0 && tOut < 0.85) {
          tx = 4.2;
          tz = 0.5;
        } else if (isOutcome && ev?.isWicket) {
          // Sprint inward to celebrate wickets with the bowler!
          tx = base[0] * 0.72;
          tz = THREE.MathUtils.lerp(base[1], BATTING_Z * 0.4, 0.35);
        } else if (isOutcome && idx === chaserIdx && (ev?.runs === 4 || ev?.runs === 2 || ev?.runs === 1)) {
          // Sprint toward the ball intercept point!
          const bx = ballRef.current?.position.x ?? base[0];
          const bz = ballRef.current?.position.z ?? base[1];
          tx = THREE.MathUtils.clamp(THREE.MathUtils.lerp(base[0], bx, ev.runs === 4 ? 0.72 : 0.68), -8.4, 8.4);
          tz = THREE.MathUtils.clamp(THREE.MathUtils.lerp(base[1], bz, 0.72), -5.0, 8.5);
        }
        const lerpRate = isOutcome ? 0.11 : 0.06;
        child.position.x = THREE.MathUtils.lerp(child.position.x, tx, lerpRate);
        child.position.z = THREE.MathUtils.lerp(child.position.z, tz, lerpRate);
        // Smoothly face either the flying/rolling ball or the batter's crease!
        const lookX = isOutcome && ballRef.current ? ballRef.current.position.x : 0;
        const lookZ = isOutcome && ballRef.current ? ballRef.current.position.z : BATTING_Z;
        const targetYaw = Math.atan2(lookX - child.position.x, lookZ - child.position.z);
        child.rotation.y = THREE.MathUtils.lerp(child.rotation.y, targetYaw, 0.12);
      });
    }

    // Smooth dynamic camera movement (incl. Marvel Spotlight Blackout zoom, Slow-Mo replay & Final-Ball Thriller zoom!)
    const mBatEl = phaseRef.current === 'idle' && marvelBatFx.active && marvelBatStartRef.current >= 0 ? t - marvelBatStartRef.current : 99;
    const mBowlEl = phaseRef.current === 'idle' && marvelBowlFx.active && marvelBowlStartRef.current >= 0 ? t - marvelBowlStartRef.current : 99;
    const mActiveEl = Math.min(mBatEl, mBowlEl);
    if (mActiveEl >= 0 && mActiveEl < 2.6) {
      const focusBat = mBatEl <= mBowlEl;
      const focusZ = focusBat ? BATTING_Z + 0.48 : BOWLING_Z;
      const focusX = focusBat ? 0.56 : 0.62;
      desiredCam.set(
        focusX + (isPortrait ? 0.4 : 2.1),
        isPortrait ? 2.35 : 2.15,
        focusZ + (focusBat ? (isPortrait ? 6.0 : 5.2) : (isPortrait ? -6.0 : -5.2))
      );
      lookTarget.set(focusX, 1.35, focusZ);
    } else if (animEvent?.slowMo && phaseRef.current !== 'idle') {
      desiredCam.set(isPortrait ? 5.8 : 6.2, isPortrait ? 3.2 : 2.8, isPortrait ? -0.8 : -2.2);
      lookTarget.set(ballRef.current?.position.x * 0.4 || 0, Math.max(0.8, (ballRef.current?.position.y || 1.2) * 0.6), BATTING_Z + 1.2);
    } else if (godBeam && phaseRef.current !== 'idle') {
      desiredCam.set(Math.sin(t * 1.8) * (isPortrait ? 5.2 : 6.5), isPortrait ? 4.8 : 4.4, isPortrait ? 12.2 : 9.5);
      lookTarget.set(0, isPortrait ? 0.5 : 1.6, BATTING_Z + 1.5);
    } else if (phaseRef.current === 'outcome' && ev?.runs === 6) {
      // Smooth airborne ball-follow camera tracking towering SIXES across desks & windows!
      const bx = ballRef.current?.position.x || 0;
      const by = ballRef.current?.position.y || 2;
      const bz = ballRef.current?.position.z || 0;
      desiredCam.set(bx * 0.24 + 2.1, Math.max(isPortrait ? 4.8 : 4.2, by * 0.65 + 2.2), isPortrait ? 13.0 : 10.2);
      lookTarget.set(bx * 0.48, Math.max(1.4, by * 0.6), bz * 0.35);
    } else if (phaseRef.current === 'outcome' && ev?.runs === 4) {
      const bx = ballRef.current?.position.x || 0;
      desiredCam.set(bx * 0.15 + 1.2, isPortrait ? 4.6 : 3.9, isPortrait ? 12.6 : 10.4);
      lookTarget.set(bx * 0.35, 1.0, (ballRef.current?.position.z || 0) * 0.25);
    } else if (phaseRef.current === 'outcome' && ev?.isWicket) {
      if (ev.wicketType === 'Caught') {
        desiredCam.set(-0.2, 2.9, isPortrait ? 4.2 : 2.6);
        lookTarget.set(-3.3, 1.55, -1.8);
      } else if (ev.wicketType === 'Caught Behind') {
        // Dramatic slip-cordon angle framing outside edge, diving keeper & umpire finger!
        desiredCam.set(2.9, 1.85, BATTING_Z + (isPortrait ? 3.4 : 2.3));
        lookTarget.set(0.55, 1.05, BATTING_Z - 1.35);
      } else if (ev.wicketType === 'Stumped') {
        desiredCam.set(2.4, 2.15, BATTING_Z + (isPortrait ? 3.8 : 2.7));
        lookTarget.set(0.1, 1.0, BATTING_Z - 1.0);
      } else if (ev.wicketType === 'Bowled') {
        // Dramatic low stumps-level angle tracking cartwheeling middle stump & flying Zing bails!
        desiredCam.set(2.15, 1.35, BATTING_Z + (isPortrait ? 3.5 : 2.65));
        lookTarget.set(0.0, 0.78, BATTING_Z - 1.15);
      } else {
        desiredCam.set(2.6, 2.5, isPortrait ? 1.5 : -1.8);
        lookTarget.set(0, 0.85, BATTING_Z - 0.5);
      }
    } else if (sb?.isFinalBallThriller && cameraMode === 'broadcast') {
      desiredCam.set(Math.sin(t * 0.55) * 0.75, isPortrait ? 4.5 : 3.7, isPortrait ? 11.8 : 9.3);
      lookTarget.set(0, isPortrait ? -0.1 : 1.5, BATTING_Z + 0.8);
    } else if (cameraMode === 'batting') {
      desiredCam.set(isPortrait ? 0.9 : 1.2, isPortrait ? 2.9 : 2.55, isPortrait ? -10.2 : -8.8);
      lookTarget.set(0, 1.0, 4.5);
    } else if (cameraMode === 'bowler') {
      desiredCam.set(0.95, 3.25, isPortrait ? 13.8 : 11.8);
      lookTarget.set(0, isPortrait ? 0.4 : 1.6, BATTING_Z);
    } else if (cameraMode === 'blackboard') {
      desiredCam.set(0, 4.2, isPortrait ? 9.0 : 5.2);
      lookTarget.set(0, 3.8, -13.5);
    } else if (isPortrait) {
      // Portrait phone framing: pulls back & shifts aim slightly higher so pitch, umpire & players sit cleanly above bottom controls!
      desiredCam.set(Math.sin(t * 0.14) * 0.6, 5.2, 14.8);
      lookTarget.set(0, -0.25, -2.5);
    } else {
      // Broadcast desktop framing showing pitch, umpire behind stumps, bowler, batter & live blackboard
      desiredCam.set(Math.sin(t * 0.16) * 0.9, 4.55, 12.8);
      lookTarget.set(0, 1.85, -3.5);
    }

    // Framerate-independent exponential spring camera smoothing!
    const camLerp = 1 - Math.exp(-4.8 * safeRaw);
    camera.position.lerp(desiredCam, camLerp);
    // Subtle impact screen shake on Six / Wicket / Run Out / Window Broken
    if (shakeRef.current > 0.005) {
      camera.position.x += (Math.random() - 0.5) * shakeRef.current;
      camera.position.y += (Math.random() - 0.5) * shakeRef.current;
      shakeRef.current *= 0.88;
    }
    camera.lookAt(lookTarget);
  });

  const sb = match?.scoreboard;
  const strikerIsGodarko = Boolean(animEvent?.ball?.godarkoEvent === 'batting' || animEvent?.ball?.godarkoEvent === 'clash' || sb?.striker?.isGodarko);
  const bowlerIsGodarko = Boolean(animEvent?.ball?.godarkoEvent === 'bowling' || sb?.bowler?.isGodarko);
  const batTeamColor = match?.players?.[sb?.battingTeamSlot ?? 0]?.teamColor || '#2563eb';
  const bowlTeamColor = match?.players?.[sb?.bowlingTeamSlot ?? 1]?.teamColor || '#dc2626';

  const studentPalette = ['#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899'];
  const skinPalette = ['#f5cfa0', '#e6b88a', '#d9a06c', '#c68642', '#a86b38'];

  const pitchId = match?.pitchCondition?.id || 'sunny_window';
  const dynFog =
    pitchId === 'chalk_dusty'
      ? '#475569'
      : pitchId === 'wet_floor'
        ? '#1e3a5f'
        : pitchId === 'exam_tension'
          ? '#2c1420'
          : theme.fogColor;

  return (
    <>
      <color attach="background" args={[dynFog]} />
      <fog attach="fog" args={[dynFog, pitchId === 'chalk_dusty' ? 14 : 18, pitchId === 'chalk_dusty' ? 36 : 46]} />

      {/* Lighting (flickers dramatically during POWER_CUT & shifts with Pitch Condition!) */}
      <ambientLight
        ref={ambientLightRef}
        color={match?.pitchCondition?.tint || theme.ambient}
        intensity={powerFlicker ? 0.22 : pitchId === 'exam_tension' ? theme.ambientIntensity * 0.72 : theme.ambientIntensity}
      />
      <directionalLight
        ref={dirLightRef}
        position={[-10, 13, 8]}
        color={theme.sunColor}
        intensity={powerFlicker ? 0.42 : theme.sunIntensity}
        castShadow={!lowGraphics}
        shadow-mapSize={[512, 512]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
      />
      <hemisphereLight ref={hemiLightRef} args={[theme.skyColor, '#5a4634', 0.45]} />

      {/* Ultra-cheap 1-mesh blackout dome during Marvel hero spotlight entrances */}
      <mesh ref={blackoutRef} visible={false} renderOrder={-1}>
        <sphereGeometry args={[28, 12, 10]} />
        <meshBasicMaterial color="#020617" side={THREE.BackSide} transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Fluorescent classroom ceiling strips */}
      {[-4.2, 4.2].map((x) =>
        [-6, 2].map((z) => (
          <group key={`${x}_${z}`} position={[x, 8.6, z]}>
            <mesh>
              <boxGeometry args={[2.8, 0.1, 0.35]} />
              <meshStandardMaterial color="#f8fafc" emissive="#fefce8" emissiveIntensity={1.1} />
            </mesh>
          </group>
        ))
      )}

      {/* Spinning Ceiling Fans (slow down during POWER_CUT!) */}
      <CeilingFan position={[0, 8.2, -3]} slow={powerFlicker} />
      <CeilingFan position={[0, 8.2, 5.5]} slow={powerFlicker} />

      {/* ==================== CLASSROOM SHELL ==================== */}
      {/* Wooden Classroom Floor (glossy reflection on Wet Corridor Floor!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 34]} />
        <meshStandardMaterial
          color={pitchId === 'wet_floor' ? '#4a5568' : theme.floor}
          roughness={pitchId === 'wet_floor' ? 0.28 : 0.78}
          metalness={pitchId === 'wet_floor' ? 0.18 : 0.0}
        />
      </mesh>
      {/* Subtle wood plank stripes */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-13 + i * 2, 0.004, 0]} receiveShadow>
          <planeGeometry args={[0.06, 34]} />
          <meshStandardMaterial color={theme.floorPlank} />
        </mesh>
      ))}

      {/* Painted Oval Classroom Boundary Line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[8.4, 8.62, 64]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[8.25, 8.4, 64]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.55} />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 8.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 34]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
      </mesh>

      {/* Front Wall (behind batsman & blackboard) */}
      <mesh position={[0, 4.4, -14.2]} receiveShadow>
        <boxGeometry args={[28, 8.8, 0.4]} />
        <meshStandardMaterial color={theme.wall} roughness={0.88} />
      </mesh>
      {/* Wainscot lower paneling */}
      <mesh position={[0, 1.15, -13.98]}>
        <boxGeometry args={[28, 2.3, 0.08]} />
        <meshStandardMaterial color={theme.wallAccent} roughness={0.8} />
      </mesh>

      {/* Back Wall */}
      <mesh position={[0, 4.4, 15.8]}>
        <boxGeometry args={[28, 8.8, 0.4]} />
        <meshStandardMaterial color={theme.wall} roughness={0.88} />
      </mesh>

      {/* Left Wall with Windows (shatters realistically when 2 consecutive sixes are hit!) */}
      <mesh position={[-13.8, 4.4, 0.8]}>
        <boxGeometry args={[0.4, 8.8, 32]} />
        <meshStandardMaterial color={theme.wall} roughness={0.88} />
      </mesh>
      {[-8, -1, 6].map((z, winIdx) => {
        const isBroken = (sb?.brokenWindows || 0) > winIdx;
        return (
          <group key={z} position={[-13.52, 4.5, z]}>
            {/* Window sky glass or dark shattered opening */}
            <mesh>
              <boxGeometry args={[0.12, 3.6, 4.2]} />
              {isBroken ? (
                <meshStandardMaterial color="#0f172a" roughness={0.95} />
              ) : (
                <meshStandardMaterial color={theme.skyColor} emissive={theme.skyColor} emissiveIntensity={0.65} />
              )}
            </mesh>
            {/* Jagged shattered glass shards sticking around the broken frame */}
            {isBroken && (
              <group position={[0.12, 0, 0]}>
                {[
                  [0, 1.35, -1.2, 0.45, 0.9, 0.3],
                  [0, 1.4, 0.9, 0.35, 0.8, -0.4],
                  [0, -1.35, -0.7, 0.4, 0.75, 2.7],
                  [0, -1.3, 1.35, 0.35, 0.85, -2.5],
                  [0, 0.2, -1.75, 0.4, 0.7, 1.2],
                  [0, -0.1, 1.75, 0.45, 0.75, -1.4],
                ].map(([sx, sy, sz, sr, sh, rotX], si) => (
                  <mesh key={si} position={[sx, sy, sz]} rotation={[rotX, 0, 0]}>
                    <coneGeometry args={[sr, sh, 3]} />
                    <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.45} transparent opacity={0.85} />
                  </mesh>
                ))}
              </group>
            )}
            {/* Window wooden frames */}
            <mesh position={[0.08, 0, 0]}>
              <boxGeometry args={[0.08, 3.8, 0.14]} />
              <meshStandardMaterial color="#5c3a21" />
            </mesh>
            <mesh position={[0.08, 0, 0]}>
              <boxGeometry args={[0.08, 0.14, 4.3]} />
              <meshStandardMaterial color="#5c3a21" />
            </mesh>
            {/* Sunlight shaft onto floor (dims slightly when window broken) */}
            <mesh position={[3.6, -1.6, 0]} rotation={[0, 0, 0.55]}>
              <planeGeometry args={[5.5, 3.8]} />
              <meshBasicMaterial color={theme.sunColor} transparent opacity={isBroken ? 0.03 : 0.07} side={2} depthWrite={false} />
            </mesh>
          </group>
        );
      })}

      {/* Right Wall with Door & Notice Board */}
      <mesh position={[13.8, 4.4, 0.8]}>
        <boxGeometry args={[0.4, 8.8, 32]} />
        <meshStandardMaterial color={theme.wall} roughness={0.88} />
      </mesh>
      {/* Classroom Door (swings open when Teacher or Principal arrives!) */}
      <group ref={doorPivotRef} position={[13.52, 2.0, -7]}>
        <mesh>
          <boxGeometry args={[0.12, 4.0, 2.1]} />
          <meshStandardMaterial color="#6b3f22" roughness={0.7} />
        </mesh>
        <mesh position={[-0.1, -0.1, 0.72]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* 3D Teacher / Principal Figure entering the classroom doorway */}
      <group ref={authorityRef} position={[15.2, 0, -7]} visible={activeUnexpected === 'TEACHER_SCOLDING' || activeUnexpected === 'PRINCIPAL_PATROL'}>
        <CharacterRig
          role="umpire"
          position={[0, 0, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          jerseyColor={activeUnexpected === 'PRINCIPAL_PATROL' ? '#0f172a' : '#7f1d1d'}
          accentColor="#facc15"
          skinColor="#d9a06c"
          scale={1.12}
          animState="out"
        />
      </group>
      {/* Cork Notice Board with wooden frame & thumbtacks */}
      <group position={[13.52, 4.3, 1.5]}>
        <mesh>
          <boxGeometry args={[0.12, 3.0, 5.0]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.75} />
        </mesh>
        <mesh position={[-0.03, 0, 0]}>
          <boxGeometry args={[0.1, 2.72, 4.72]} />
          <meshStandardMaterial color="#b47b44" roughness={0.9} />
        </mesh>
        {[-1.5, -0.2, 1.1].map((z, i) => (
          <group key={i} position={[-0.09, i === 1 ? -0.35 : 0.3, z]}>
            <mesh>
              <boxGeometry args={[0.02, 1.0, 0.85]} />
              <meshStandardMaterial color={['#fef08a', '#bae6fd', '#fecdd3'][i]} />
            </mesh>
            <mesh position={[-0.02, 0.42, 0]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color={['#ef4444', '#2563eb', '#10b981'][i]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Detailed Classroom Props (posters, bookshelf, trophy, teacher desk, globe, plants, curtains, dustbin, speaker, backpacks, ceiling beams, baseboards) */}
      <ClassroomDecorDetails theme={theme} lowGraphics={lowGraphics} />

      {/* Wall Clock above blackboard */}
      <group position={[0, 7.25, -13.92]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 0.1, 24]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.06]}>
          <cylinderGeometry args={[0.52, 0.52, 0.02, 24]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.16, 0.09]}>
          <boxGeometry args={[0.05, 0.32, 0.02]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.15, 0, 0.09]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.04, 0.28, 0.02]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      {/* Classroom Pennant Bunting Decor */}
      {[-9.5, -2.5].map((z, rowIdx) => (
        <group key={rowIdx} position={[0, 7.1, z]}>
          {Array.from({ length: 13 }, (_, i) => {
            const x = -10.8 + i * 1.8;
            const droop = Math.cos((i - 6) * 0.24) * -0.55;
            return (
              <mesh
                key={i}
                position={[x, droop, 0]}
                rotation={[Math.PI, 0, 0]}
              >
                <coneGeometry args={[0.38, 0.68, 3]} />
                <meshStandardMaterial
                  color={['#facc15', '#ef4444', '#3b82f6', '#10b981', '#d946ef'][i % 5]}
                />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* ==================== LIVE BLACKBOARD SCOREBOARD ==================== */}
      <group position={[0, 4.15, -13.9]}>
        {/* Wooden Blackboard Frame */}
        <mesh castShadow>
          <boxGeometry args={[10.4, 5.2, 0.18]} />
          <meshStandardMaterial color={theme.boardFrame} roughness={0.7} />
        </mesh>
        {/* Dynamic Scoreboard Slate */}
        <mesh position={[0, 0, 0.1]}>
          <planeGeometry args={[9.8, 4.65]} />
          <meshStandardMaterial map={boardObj.texture} roughness={0.85} />
        </mesh>
        {/* Chalk tray ledge */}
        <mesh position={[0, -2.65, 0.22]}>
          <boxGeometry args={[10.4, 0.14, 0.36]} />
          <meshStandardMaterial color={theme.boardFrame} roughness={0.75} />
        </mesh>
        {/* Duster & chalk sticks */}
        <mesh position={[-2.8, -2.52, 0.24]}>
          <boxGeometry args={[0.6, 0.14, 0.2]} />
          <meshStandardMaterial color="#f59e0b" />
        </mesh>
        <mesh position={[2.2, -2.54, 0.24]} rotation={[0, 0.3, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.35, 8]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      </group>

      {/* ==================== CRICKET PITCH ==================== */}
      <group position={[0, 0.02, 0]}>
        {/* Coir cricket mat pitch (shifts look for Chalk Dusty / Wet Floor!) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[2.9, 13.8]} />
          <meshStandardMaterial
            color={
              match?.pitchCondition?.id === 'chalk_dusty'
                ? '#d6d3d1'
                : match?.pitchCondition?.id === 'wet_floor'
                  ? '#7c8b78'
                  : match?.pitchCondition?.id === 'exam_tension'
                    ? '#bfa58e'
                    : '#c9b489'
            }
            roughness={match?.pitchCondition?.id === 'wet_floor' ? 0.38 : 0.92}
          />
        </mesh>
        {/* Pitch inner strip highlight */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} receiveShadow>
          <planeGeometry args={[2.2, 11.4]} />
          <meshStandardMaterial color="#d8c69f" roughness={0.95} />
        </mesh>
        {/* Popping creases */}
        {[BATTING_Z + 0.9, BOWLING_Z - 0.9].map((z, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.009, z]}>
            <planeGeometry args={[3.4, 0.09]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
        {/* Bowler & Batsman Stump Creases */}
        {[BATTING_Z - 0.45, BOWLING_Z + 0.45].map((z, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.009, z]}>
            <planeGeometry args={[2.6, 0.07]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
        {/* Return crease side lines */}
        {[-1.3, 1.3].map((x) =>
          [BATTING_Z + 0.25, BOWLING_Z - 0.25].map((z) => (
            <mesh key={`${x}_${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.009, z]}>
              <planeGeometry args={[0.07, 1.35]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          ))
        )}
      </group>

      {/* Stumps at both ends */}
      <Stumps position={[0, 0, BATTING_Z - 0.45]} shattered={stumpsShattered} shatterTimeRef={shatterTimeRef} />
      <Stumps position={[0, 0, BOWLING_Z + 0.45]} shattered={false} shatterTimeRef={null} />

      {/* ==================== DESKS, BENCHES & STUDENT SPECTATORS ==================== */}
      {/* Left side rows (trimmed on mobile Eco mode for massive FPS boost!) */}
      {(lowGraphics ? [-6.5, 0.5] : [-8.2, -4.4, -0.6, 3.2, 7.0]).map((z, idx) => (
        <DeskSet
          key={`L_${idx}`}
          position={[-10.4, 0, z]}
          rotation={[0, Math.PI / 2, 0]}
          hasStudent={!lowGraphics || idx === 0}
          cheer={crowdCheer}
          studentColor={studentPalette[idx % studentPalette.length]}
          skin={skinPalette[idx % skinPalette.length]}
        />
      ))}
      {/* Right side rows */}
      {(lowGraphics ? [-6.5, 0.5] : [-8.2, -4.4, -0.6, 3.2, 7.0]).map((z, idx) => (
        <DeskSet
          key={`R_${idx}`}
          position={[10.4, 0, z]}
          rotation={[0, -Math.PI / 2, 0]}
          hasStudent={!lowGraphics || idx === 0}
          cheer={crowdCheer}
          studentColor={studentPalette[(idx + 3) % studentPalette.length]}
          skin={skinPalette[(idx + 2) % skinPalette.length]}
        />
      ))}
      {/* Back wall gallery desks (hidden behind camera on mobile Eco mode!) */}
      {!lowGraphics && [-6.5, -2.2, 2.2, 6.5].map((x, idx) => (
        <DeskSet
          key={`B_${idx}`}
          position={[x, 0, 12.6]}
          rotation={[0, Math.PI, 0]}
          hasStudent
          cheer={crowdCheer}
          studentColor={studentPalette[(idx + 5) % studentPalette.length]}
          skin={skinPalette[(idx + 1) % skinPalette.length]}
        />
      ))}

      {/* ==================== SIDELINE GIRL CHEERLEADERS (duck when Teacher/Principal arrives!) ==================== */}
      <CheerleaderSquad
        cheer={crowdCheer || (match?.status === 'completed' && victoryDanceReady)}
        hide={activeUnexpected === 'TEACHER_SCOLDING' || activeUnexpected === 'PRINCIPAL_PATROL'}
      />

      {/* ==================== ACTIVE CRICKETERS ==================== */}
      {(() => {
        const matchWon = (match?.status === 'completed' && victoryDanceReady) || previewDance;
        const winSlot = match?.result?.winnerSlot;
        const batDance = matchWon && (winSlot === null || winSlot === sb?.battingTeamSlot);
        const bowlDance = matchWon && (winSlot === null || winSlot === sb?.bowlingTeamSlot);
        const previewHeroTheme = previewEvent?.kind === 'marvel' ? previewEvent.theme : null;
        const previewHeroSide = previewEvent?.kind === 'marvel' ? (previewEvent.side || 'bat') : null;
        const GIRL_MARVEL_THEMES = new Set(['spider', 'scarlet', 'captain']);
        const strikerMarvelTheme = (previewHeroSide === 'bat' ? previewHeroTheme : null) || sb?.striker?.marvelTheme || null;
        const strikerGender = previewHeroSide === 'bat' && previewHeroTheme
          ? (GIRL_MARVEL_THEMES.has(previewHeroTheme) ? 'F' : 'M')
          : (sb?.striker?.gender || 'M');
        const bowlerMarvelTheme = (previewHeroSide === 'bowl' ? previewHeroTheme : null) || sb?.bowler?.marvelTheme || null;
        const bowlerGender = previewHeroSide === 'bowl' && previewHeroTheme
          ? (GIRL_MARVEL_THEMES.has(previewHeroTheme) ? 'F' : 'M')
          : (sb?.bowler?.gender || 'M');
        return (
          <>
            {/* Striker (Batsman) — faces DOWN THE PITCH (+Z) toward the bowler in authentic side-on stance! */}
            <group ref={strikerGroupRef} position={[0.56, 0, BATTING_Z + 0.48]}>
              <CharacterRig
                role="batsman"
                position={[0, 0, 0]}
                rotation={[0, -0.42, 0]}
                jerseyColor={batTeamColor}
                accentColor="#fde047"
                jerseyNumber={sb?.striker?.number ?? 7}
                skinColor={sb?.striker?.avatarConfig?.skin || '#d9a06c'}
                hairColor={sb?.striker?.avatarConfig?.hair || '#1e1b18'}
                gender={strikerGender}
                marvelTheme={strikerMarvelTheme}
                isGodarko={strikerIsGodarko}
                goldBat={goldBat}
                batSkin={batSkin}
                animState={batDance ? 'dance' : batterState}
                animProgressRef={batProgressRef}
              />
            </group>

            {/* Non-striker (left side of bowler's-end stumps, clear of umpire & bowler!) */}
            <group ref={nonStrikerGroupRef} position={[-0.85, 0, BOWLING_Z - 0.45]}>
              <CharacterRig
                role="batsman"
                position={[0, 0, 0]}
                rotation={[0, Math.PI + 0.15, 0]}
                jerseyColor={batTeamColor}
                accentColor="#fde047"
                skinColor={sb?.nonStriker?.avatarConfig?.skin || '#c68642'}
                hairColor={sb?.nonStriker?.avatarConfig?.hair || '#2c1e16'}
                gender={sb?.nonStriker?.gender || 'M'}
                marvelTheme={sb?.nonStriker?.marvelTheme || null}
                scale={0.94}
                animState={batDance ? 'dance' : (nonStrikerState !== 'idle' ? nonStrikerState : (crowdCheer && !stumpsShattered ? 'celebrate' : 'idle'))}
              />
            </group>

            {/* Bowler (right-arm over-the-wicket, beside umpire & clear of stumps!) */}
            <group ref={bowlerGroupRef} position={[0.62, 0, BOWLING_Z]}>
              <CharacterRig
                role="bowler"
                position={[0, 0, 0]}
                rotation={[0, Math.PI, 0]}
                jerseyColor={bowlTeamColor}
                accentColor="#93c5fd"
                jerseyNumber={sb?.bowler?.number ?? 1}
                skinColor={sb?.bowler?.avatarConfig?.skin || '#c68642'}
                hairColor={sb?.bowler?.avatarConfig?.hair || '#1e1b18'}
                gender={bowlerGender}
                marvelTheme={bowlerMarvelTheme}
                isGodarko={bowlerIsGodarko}
                animState={bowlDance ? 'dance' : bowlerState}
                animProgressRef={bowlProgressRef}
              />
            </group>

            {/* Wicketkeeper behind stumps */}
            <group ref={keeperGroupRef} position={[0.05, 0, BATTING_Z - 2.3]}>
              <CharacterRig
                role="fielder"
                position={[0, 0, 0]}
                rotation={[0, 0, 0]}
                jerseyColor={bowlTeamColor}
                accentColor="#f8fafc"
                skinColor="#e0ac69"
                gender={match?.players?.[sb?.bowlingTeamSlot]?.squad?.[1]?.gender || 'M'}
                animState={
                  bowlDance
                    ? 'dance'
                    : activeUnexpected === 'TEACHER_SCOLDING' || activeUnexpected === 'PRINCIPAL_PATROL'
                      ? 'run'
                      : keeperState !== 'idle'
                        ? keeperState
                        : evCatchBehind(animEvent)
                          ? 'catch'
                          : (crowdCheer && stumpsShattered ? 'cheer' : 'idle')
                }
              />
            </group>

            {/* Dynamic Catching Fielder (sprints & leaps on Caught wickets!) */}
            <group ref={catchFielderRef} position={[-5.8, 0, -2.5]}>
              <CharacterRig
                role="fielder"
                position={[0, 0, 0]}
                rotation={[0, Math.atan2(5.8, BATTING_Z + 2.5), 0]}
                jerseyColor={bowlTeamColor}
                accentColor="#cbd5e1"
                skinColor={skinPalette[0]}
                gender={match?.players?.[sb?.bowlingTeamSlot]?.squad?.[2]?.gender || 'F'}
                scale={0.92}
                animState={
                  bowlDance
                    ? 'dance'
                    : catchFielderState !== 'idle'
                      ? catchFielderState
                      : (crowdCheer && stumpsShattered ? 'cheer' : 'idle')
                }
              />
            </group>

            {/* Remaining Fielders (smoothly shift between Attacking / Balanced / Boundary!) */}
            <group ref={fieldersGroupRef}>
              {[
                [5.9, 0, -2.0],
                [-5.6, 0, 4.4],
                [6.1, 0, 4.6],
              ].map((pos, idx) => (
                <group key={idx} position={pos}>
                  <CharacterRig
                    role="fielder"
                    position={[0, 0, 0]}
                    rotation={[0, 0, 0]}
                    jerseyColor={bowlTeamColor}
                    accentColor="#cbd5e1"
                    skinColor={skinPalette[(idx + 1) % skinPalette.length]}
                    gender={match?.players?.[sb?.bowlingTeamSlot]?.squad?.[(idx + 3) % (match?.players?.[sb?.bowlingTeamSlot]?.squad?.length || 1)]?.gender || (idx % 2 === 0 ? 'M' : 'F')}
                    scale={0.92}
                    animState={
                      bowlDance
                        ? 'dance'
                        : activeUnexpected === 'TEACHER_SCOLDING' || activeUnexpected === 'PRINCIPAL_PATROL'
                          ? 'run'
                          : fielderStates[idx] !== 'idle'
                            ? fielderStates[idx]
                            : (crowdCheer && stumpsShattered ? 'cheer' : 'idle')
                    }
                  />
                </group>
              ))}
            </group>

            {/* Classroom Umpire (dead-center directly behind bowler's-end stumps!) */}
            <CharacterRig
              role="umpire"
              position={[0, 0, BOWLING_Z + 1.65]}
              rotation={[0, Math.PI, 0]}
              animState={matchWon ? 'dance' : umpireState}
              scale={0.98}
            />
          </>
        );
      })()}

      {/* ==================== CRICKET BALL & EFFECTS ==================== */}
      <mesh ref={ballRef} position={[0.45, 1.35, BOWLING_Z]} castShadow>
        <sphereGeometry args={[0.115, 16, 16]} />
        <meshStandardMaterial
          color={godBeam ? '#facc15' : activeBallLook.color}
          roughness={0.28}
          metalness={godBeam || ballSkin !== 'default_ball' ? 0.65 : 0.15}
          emissive={godBeam ? '#a855f7' : activeBallLook.emissive}
          emissiveIntensity={godBeam ? 1.2 : activeBallLook.emissiveIntensity}
        />
      </mesh>

      {/* Trail halo */}
      <mesh ref={trailRef} visible={false}>
        <sphereGeometry args={[0.24, 12, 12]} />
        <meshBasicMaterial
          color={godBeam ? '#facc15' : activeBallLook.trail}
          transparent
          opacity={0.38}
        />
      </mesh>

      {/* Legendary Animated Ball VFX (Inferno Fire Ball / Thunderstorm Ball) */}
      {(activeBallLook.vfx === 'fire' || activeBallLook.vfx === 'lightning') && (
        <group ref={ballVfxRef} position={[0.45, 1.35, BOWLING_Z]}>
          {!lowGraphics && (
            <pointLight
              color={activeBallLook.vfx === 'fire' ? '#f97316' : '#38bdf8'}
              intensity={3.5}
              distance={6}
            />
          )}
          {activeBallLook.vfx === 'fire' ? (
            <>
              <mesh>
                <octahedronGeometry args={[0.22, 0]} />
                <meshBasicMaterial color="#f97316" transparent opacity={0.72} />
              </mesh>
              <mesh rotation={[0.8, 0.5, 0]}>
                <octahedronGeometry args={[0.27, 0]} />
                <meshBasicMaterial color="#facc15" transparent opacity={0.45} />
              </mesh>
            </>
          ) : (
            <>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.24, 0.022, 8, 22]} />
                <meshBasicMaterial color="#7dd3fc" transparent opacity={0.95} />
              </mesh>
              <mesh rotation={[0, Math.PI / 3, 0]}>
                <torusGeometry args={[0.28, 0.018, 8, 22]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* Pitch bounce chalk-dust ring */}
      <mesh ref={dustRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.12, 0.34, 16]} />
        <meshBasicMaterial color="#fef3c7" transparent opacity={0.65} />
      </mesh>

      {/* FREE HIT Golden Crease Ring */}
      {sb?.freeHit && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, BATTING_Z + 0.2]}>
          <ringGeometry args={[1.05, 1.38, 32]} />
          <meshBasicMaterial color="#fde047" transparent opacity={0.82} side={2} />
        </mesh>
      )}

      {/* ON-FIRE Hot-Streak Aura Ring around Striker! */}
      {sb?.batterOnFire && !godBeam && (
        <group position={[0.56, 0.06, BATTING_Z + 0.48]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.72, 1.02, 24]} />
            <meshBasicMaterial color="#f97316" transparent opacity={0.88} side={2} />
          </mesh>
          {!lowGraphics && <pointLight color="#f97316" intensity={3.2} distance={5} />}
        </group>
      )}

      {/* Active Hitwicket-Style Power-Up Aura Ring (Shield / Ultimate / Multiplier / Freeze!) */}
      {(() => {
        const batPUs = sb?.powerUps?.activeBySlot?.[sb?.battingTeamSlot ?? 0] || [];
        const hasUlt = batPUs.some((p) => p.id === 'ultimate_power');
        const hasShield = batPUs.some((p) => p.id === 'shield' || p.id === 'second_chance');
        const hasMult = batPUs.some((p) => p.id === 'double_score' || p.id === 'score_multiplier' || p.id === 'critical_strike' || p.id === 'super_hit');
        const hasFreeze = (sb?.powerUps?.activeBySlot?.[sb?.battingTeamSlot ?? 0] || []).some((p) => p.id === 'freeze') ||
          (sb?.powerUps?.activeBySlot?.[sb?.bowlingTeamSlot ?? 1] || []).some((p) => p.id === 'freeze');
        if (!hasUlt && !hasShield && !hasMult && !hasFreeze) return null;
        const puColor = hasUlt ? '#fde047' : hasShield ? '#38bdf8' : hasFreeze ? '#67e8f9' : '#e879f9';
        return (
          <group position={[0.56, 0.09, BATTING_Z + 0.48]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.92, 1.18, 28]} />
              <meshBasicMaterial color={puColor} transparent opacity={0.78} side={2} />
            </mesh>
            {hasUlt && (
              <mesh position={[0, 1.2, 0]}>
                <cylinderGeometry args={[1.0, 1.35, 2.4, 24, 1, true]} />
                <meshBasicMaterial color="#facc15" transparent opacity={0.14} side={2} depthWrite={false} />
              </mesh>
            )}
            {!lowGraphics && <pointLight color={puColor} intensity={hasUlt ? 4.5 : 2.6} distance={6} />}
          </group>
        );
      })()}

      {/* GODARKO Royal Spotlight Column */}
      {godBeam && (
        <group position={[0, 4.4, BATTING_Z]}>
          <mesh>
            <cylinderGeometry args={[1.4, 2.8, 8.8, 24, 1, true]} />
            <meshBasicMaterial color="#a855f7" transparent opacity={0.22} side={2} depthWrite={false} />
          </mesh>
          {!lowGraphics && <pointLight color="#facc15" intensity={5} distance={14} />}
        </group>
      )}

      {/* Marvel Edition 3D Superhero Entrances (Batter & Bowler!) */}
      <MarvelEntranceFX
        theme={marvelBatFx.theme}
        origin={[0.56, 0, BATTING_Z + 0.48]}
        active={marvelBatFx.active}
        startTimeRef={marvelBatStartRef}
        lowGraphics={lowGraphics}
      />
      <MarvelEntranceFX
        theme={marvelBowlFx.theme}
        origin={[0.62, 0, BOWLING_Z]}
        active={marvelBowlFx.active}
        startTimeRef={marvelBowlStartRef}
        lowGraphics={lowGraphics}
      />

      {/* Celebratory / Wicket / DOOMARKO Particle Burst */}
      <BurstParticles
        active={burst.active}
        color={burst.color}
        secondaryColor={burst.secondary}
        origin={burst.origin}
      />

      {/* Ambient Sun-Dust / Chalk Mist / Cool Skylight Motes */}
      {!lowGraphics && <AmbientMotes pitchId={pitchId} count={pitchId === 'chalk_dusty' ? 48 : 30} />}

      {/* 3D Victory Fireworks & Chalk Confetti on Match Win / Century / Hat-Trick! */}
      {!lowGraphics && (
        <VictoryFireworks
          active={
            (match?.status === 'completed' && victoryDanceReady) ||
            animEvent?.ball?.milestone?.type === 'HUNDRED' ||
            animEvent?.ball?.milestone?.type === 'HATTRICK'
          }
        />
      )}

      {/* Unexpected Classroom Chaos 3D Animations! */}
      <ClassroomDog active={activeUnexpected === 'DOG_ON_GROUND'} timeRef={eventTimeRef} />
      <SteelBottle active={activeUnexpected === 'WATER_BOTTLE_SAVE'} timeRef={eventTimeRef} />
      <ChalkDustCloud active={activeUnexpected === 'CHALK_DUST_STORM'} timeRef={eventTimeRef} />
    </>
  );
}

export function ClassroomScene({ match, themeKey = 'classic_green', animEvent = null, previewEvent = null, cameraMode = 'broadcast', goldBat = false, neonBall = false, batSkin = 'default_bat', ballSkin = 'default_ball', lowGraphics = false, paused = false }) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        frameloop={paused ? 'never' : 'always'}
        shadows={!lowGraphics}
        flat={lowGraphics}
        dpr={lowGraphics ? [0.75, 1] : [1, 1.5]}
        camera={{ position: [0, 4.55, 12.8], fov: 50, near: 0.2, far: 68 }}
        gl={{
          antialias: !lowGraphics,
          stencil: false,
          preserveDrawingBuffer: false,
          powerPreference: lowGraphics ? 'default' : 'high-performance',
        }}
      >
        <ClassroomWorld
          match={match}
          themeKey={themeKey}
          animEvent={animEvent}
          previewEvent={previewEvent}
          cameraMode={cameraMode}
          goldBat={goldBat}
          neonBall={neonBall}
          batSkin={batSkin}
          ballSkin={ballSkin}
          lowGraphics={lowGraphics}
        />
      </Canvas>
    </div>
  );
}
