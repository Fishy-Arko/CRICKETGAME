import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Lightweight, high-impact 3D superhero entrance VFX rendered directly over the classroom pitch
 * whenever a Marvel Edition card enters to bat or bowl.
 */
export function MarvelEntranceFX({ theme, origin = [0, 0, 0], active = false, startTimeRef, duration = 2.6, lowGraphics = false }) {
  const groupRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const ring3Ref = useRef();
  const spiderRef = useRef();
  const beamRef = useRef();
  const rubbleRef = useRef();
  const spotConeRef = useRef();
  const spotPoolRef = useRef();

  const rubbleCount = lowGraphics ? 5 : 10;
  const ringSegs = lowGraphics ? 14 : 24;

  const rubbleSeeds = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const ang = (i / 10) * Math.PI * 2;
        return {
          vx: Math.cos(ang) * (1.8 + (i % 3) * 0.8),
          vz: Math.sin(ang) * (1.8 + (i % 3) * 0.8),
          vy: 2.8 + (i % 4) * 0.9,
          rotSpeed: 4 + (i % 3) * 2,
          scale: 0.14 + (i % 3) * 0.06,
        };
      }),
    []
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    if (!active || !theme) {
      groupRef.current.visible = false;
      return;
    }
    const elapsed = state.clock.elapsedTime - (startTimeRef?.current ?? state.clock.elapsedTime);
    if (elapsed < 0 || elapsed > duration) {
      groupRef.current.visible = false;
      return;
    }
    groupRef.current.visible = true;
    const p = Math.min(1, elapsed / duration);
    const fade = 1 - Math.pow(p, 2.2);
    const spotFade = elapsed < 2.0 ? Math.min(1, elapsed / 0.22) : Math.max(0, 1 - (elapsed - 2.0) / 0.6);

    if (spotConeRef.current?.material) {
      spotConeRef.current.material.opacity = spotFade * (lowGraphics ? 0.24 : 0.3);
    }
    if (spotPoolRef.current?.material) {
      spotPoolRef.current.material.opacity = spotFade * 0.72;
    }

    if (ring1Ref.current) {
      const s1 = 0.6 + p * (theme === 'hulk' ? 4.4 : 3.0);
      ring1Ref.current.scale.set(s1, s1, 1);
      if (ring1Ref.current.material) ring1Ref.current.material.opacity = fade * 0.9;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = elapsed * (theme === 'scarlet' ? 3.8 : 2.2);
      const rise = theme === 'scarlet' ? Math.min(2.2, elapsed * 1.4) : 0.08 + p * 0.8;
      ring2Ref.current.position.y = rise;
      if (ring2Ref.current.material) ring2Ref.current.material.opacity = fade * 0.85;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z = -elapsed * 3.1;
      ring3Ref.current.position.y = theme === 'scarlet' ? Math.min(1.4, elapsed * 0.9) : 0.15 + Math.sin(elapsed * 8) * 0.25;
      if (ring3Ref.current.material) ring3Ref.current.material.opacity = fade * 0.7;
    }
    if (spiderRef.current && theme === 'spider') {
      const dropK = Math.min(1, elapsed / 0.95);
      const eased = 1 - Math.pow(1 - dropK, 3);
      spiderRef.current.position.y = THREE.MathUtils.lerp(7.2, 2.1, eased);
      spiderRef.current.rotation.y = Math.sin(elapsed * 6) * 0.25;
    }
    if (beamRef.current) {
      const pulse = 0.75 + Math.sin(elapsed * 20) * 0.25;
      beamRef.current.scale.set(pulse, 1, pulse);
      if (beamRef.current.material) {
        beamRef.current.material.opacity = theme === 'thor'
          ? (elapsed < 0.7 ? (0.45 + Math.sin(elapsed * 65) * 0.4) : fade * 0.3)
          : fade * 0.35;
      }
    }
    if (rubbleRef.current && theme === 'hulk') {
      const impactT = Math.max(0, elapsed - 0.35);
      rubbleRef.current.visible = elapsed >= 0.35;
      rubbleRef.current.children.forEach((mesh, idx) => {
        const s = rubbleSeeds[idx];
        const y = Math.max(0.08, s.vy * impactT - 5.6 * impactT * impactT);
        mesh.position.set(s.vx * impactT, y, s.vz * impactT);
        mesh.rotation.x = impactT * s.rotSpeed;
        mesh.rotation.z = impactT * s.rotSpeed * 0.8;
      });
    }
  });

  if (!active || !theme) return null;

  const colors = {
    spider: { main: '#f8fafc', alt: '#ef4444' },
    ironman: { main: '#67e8f9', alt: '#facc15' },
    thor: { main: '#7dd3fc', alt: '#e0f2fe' },
    hulk: { main: '#4ade80', alt: '#bef264' },
    scarlet: { main: '#fb7185', alt: '#f472b6' },
    antman: { main: '#22d3ee', alt: '#f87171' },
    captain: { main: '#fde047', alt: '#60a5fa' },
    panther: { main: '#c084fc', alt: '#a855f7' },
  }[theme] || { main: '#fde047', alt: '#ef4444' };

  return (
    <group ref={groupRef} position={origin} visible={false}>
      {/* Dramatic Hero Spotlight Cone + Bright Floor Pool (cuts through blackout!) */}
      <mesh ref={spotConeRef} position={[0, 4.6, 0]}>
        <cylinderGeometry args={[0.55, 2.25, 9.2, lowGraphics ? 10 : 18, 1, true]} />
        <meshBasicMaterial color={colors.main} transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={spotPoolRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <circleGeometry args={[1.9, ringSegs]} />
        <meshBasicMaterial color={colors.main} transparent opacity={0.65} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>

      {/* Ground shockwave / portal ring */}
      <mesh ref={ring1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.7, 1.05, ringSegs]} />
        <meshBasicMaterial color={colors.main} transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Secondary rising magic / quantum / energy ring */}
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]}>
        <ringGeometry args={[0.95, 1.15, theme === 'scarlet' ? 6 : ringSegs]} />
        <meshBasicMaterial color={colors.alt} transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Third inner aura ring */}
      <mesh ref={ring3Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
        <ringGeometry args={[0.45, 0.62, 6]} />
        <meshBasicMaterial color={colors.main} transparent opacity={0.65} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Dynamic point light (bright hero isolation light during blackout!) */}
      {!lowGraphics && <pointLight color="#ffffff" intensity={8.5} distance={10} position={[0, 2.2, 0.6]} />}
      {!lowGraphics && <pointLight color={colors.main} intensity={5.2} distance={8} position={[0, 1.1, 0]} />}

      {/* SPIDER WOMAN: Ceiling silk web line + 3D dangling spider! */}
      {theme === 'spider' && (
        <>
          <mesh position={[0, 4.7, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 9.4, 6]} />
            <meshBasicMaterial color="#f8fafc" transparent opacity={0.9} />
          </mesh>
          <group ref={spiderRef} position={[0.45, 6.8, -0.35]}>
            {/* Hanging thread to spider */}
            <mesh position={[0, 2.2, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 4.4, 5]} />
              <meshBasicMaterial color="#e2e8f0" />
            </mesh>
            {/* Abdomen & head */}
            <mesh>
              <sphereGeometry args={[0.2, 10, 10]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.22, 0]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={0.6} />
            </mesh>
            {/* 8 spider legs */}
            {[-1, 1].map((side) =>
              [0, 1, 2, 3].map((li) => (
                <mesh
                  key={`${side}_${li}`}
                  position={[side * 0.28, (li - 1.5) * 0.09, 0.02]}
                  rotation={[0, 0, side * (0.55 - li * 0.24)]}
                >
                  <boxGeometry args={[0.38, 0.035, 0.035]} />
                  <meshStandardMaterial color="#111827" />
                </mesh>
              ))
            )}
          </group>
        </>
      )}

      {/* IRON MAN / THOR / CAPTAIN: Vertical sky energy beam / lightning column */}
      {(theme === 'ironman' || theme === 'thor' || theme === 'captain') && (
        <mesh ref={beamRef} position={[0, 4.4, 0]}>
          <cylinderGeometry args={[theme === 'thor' ? 0.28 : 0.65, theme === 'ironman' ? 1.25 : 0.9, 8.8, 12, 1, true]} />
          <meshBasicMaterial color={colors.main} transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}

      {/* HULK: Destroyed pitch crack slabs + flying concrete/chalk rubble chunks! */}
      {theme === 'hulk' && (
        <>
          <group position={[0, 0.035, 0]}>
            {[0, 0.8, 1.65, 2.5, 3.35, 4.3, 5.2].map((ang, i) => (
              <mesh key={i} rotation={[-Math.PI / 2, 0, ang]} position={[Math.cos(ang) * 0.85, 0, Math.sin(ang) * 0.85]}>
                <planeGeometry args={[1.65, 0.16 + (i % 2) * 0.08]} />
                <meshBasicMaterial color="#052e16" transparent opacity={0.9} depthWrite={false} />
              </mesh>
            ))}
          </group>
          <group ref={rubbleRef} visible={false}>
            {rubbleSeeds.slice(0, rubbleCount).map((s, i) => (
              <mesh key={i} scale={s.scale}>
                <dodecahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#78716c' : '#4ade80'} emissive={i % 3 === 0 ? '#22c55e' : '#000000'} emissiveIntensity={0.45} roughness={0.85} />
              </mesh>
            ))}
          </group>
        </>
      )}
    </group>
  );
}
