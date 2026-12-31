import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';

function SpinningCoin({ flipping, result }) {
  const coinRef = useRef();
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (!coinRef.current) return;
    if (flipping) {
      elapsed.current += delta;
      coinRef.current.rotation.x += delta * 18;
      coinRef.current.rotation.y += delta * 5;
      coinRef.current.position.y = Math.sin(Math.min(1, elapsed.current / 1.2) * Math.PI) * 1.9;
    } else {
      elapsed.current = 0;
      const targetX = result === 'Tails' ? Math.PI : 0;
      coinRef.current.rotation.x += (targetX - coinRef.current.rotation.x) * 0.14;
      coinRef.current.rotation.y += delta * 0.9;
      coinRef.current.position.y += (0 - coinRef.current.position.y) * 0.14;
    }
  });

  return (
    <group ref={coinRef}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[1.35, 1.35, 0.22, 36]} />
        <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
      </mesh>
      {/* Heads ring */}
      <mesh position={[0, 0, 0.12]}>
        <ringGeometry args={[0.72, 1.05, 32]} />
        <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.125]}>
        <circleGeometry args={[0.48, 24]} />
        <meshStandardMaterial color="#fef08a" metalness={0.85} roughness={0.15} />
      </mesh>
      {/* Tails emblem */}
      <mesh position={[0, 0, -0.12]} rotation={[0, Math.PI, 0]}>
        <ringGeometry args={[0.68, 1.0, 6]} />
        <meshStandardMaterial color="#581c87" metalness={0.75} roughness={0.25} />
      </mesh>
    </group>
  );
}

export function CoinToss3D({ flipping, result }) {
  return (
    <div className="h-44 w-44 sm:h-52 sm:w-52">
      <Canvas camera={{ position: [0, 0.6, 5.2], fov: 42 }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 6, 5]} intensity={1.8} color="#fff7cc" />
        <pointLight position={[-3, -2, 3]} intensity={0.9} color="#a855f7" />
        <SpinningCoin flipping={flipping} result={result} />
      </Canvas>
    </div>
  );
}
