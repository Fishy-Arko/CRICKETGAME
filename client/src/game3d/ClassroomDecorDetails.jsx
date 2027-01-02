import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * Lightweight, nostalgic school-classroom detail props (all pure primitives — zero texture downloads!).
 * Placed strictly along walls & corners so pitch, cameras, players & blackboard stay 100% unobstructed.
 */
export function ClassroomDecorDetails({ theme = {}, lowGraphics = false }) {
  const globeRef = useRef();

  useFrame((_, rawDelta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += Math.min(rawDelta, 0.05) * 0.25;
    }
  });

  const wallAccent = theme.wallAccent || '#334155';
  const woodDark = '#5c3a21';
  const woodMid = '#854d27';
  const woodLight = '#b47b44';

  return (
    <group>
      {/* 1. Floor Baseboards / Skirting Molding around all 4 walls */}
      <mesh position={[0, 0.14, -13.96]}>
        <boxGeometry args={[28, 0.28, 0.09]} />
        <meshStandardMaterial color={woodDark} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.14, 15.56]}>
        <boxGeometry args={[28, 0.28, 0.09]} />
        <meshStandardMaterial color={woodDark} roughness={0.8} />
      </mesh>
      <mesh position={[-13.56, 0.14, 0.8]}>
        <boxGeometry args={[0.09, 0.28, 32]} />
        <meshStandardMaterial color={woodDark} roughness={0.8} />
      </mesh>
      <mesh position={[13.56, 0.14, 0.8]}>
        <boxGeometry args={[0.09, 0.28, 32]} />
        <meshStandardMaterial color={woodDark} roughness={0.8} />
      </mesh>

      {/* 2. Subtle Structural Ceiling Beams for real architectural depth */}
      {[-9.5, -2.5, 4.5, 11.5].map((z) => (
        <mesh key={z} position={[0, 8.62, z]}>
          <boxGeometry args={[27.6, 0.32, 0.42]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.88} />
        </mesh>
      ))}

      {/* 3. Framed Educational Posters flanking the Blackboard (Front Wall) */}
      {/* Left Poster: Colorful Science / Periodic Table Chart */}
      <group position={[-8.6, 4.45, -13.92]}>
        <mesh>
          <boxGeometry args={[3.4, 2.55, 0.08]} />
          <meshStandardMaterial color={woodDark} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[3.1, 2.25]} />
          <meshStandardMaterial color="#fefce8" roughness={0.9} />
        </mesh>
        {/* Header bar */}
        <mesh position={[0, 0.86, 0.06]}>
          <planeGeometry args={[2.7, 0.24]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
        {/* Periodic table colored cells */}
        {!lowGraphics &&
          Array.from({ length: 4 }, (_, row) =>
            Array.from({ length: 7 }, (_, col) => (
              <mesh
                key={`${row}_${col}`}
                position={[-1.08 + col * 0.36, 0.42 - row * 0.36, 0.065]}
              >
                <planeGeometry args={[0.3, 0.28]} />
                <meshStandardMaterial
                  color={['#38bdf8', '#fb923c', '#4ade80', '#facc15', '#c084fc', '#fb7185'][(row + col) % 6]}
                />
              </mesh>
            ))
          )}
      </group>

      {/* Right Poster: Solar System / Classroom Chart */}
      <group position={[8.6, 4.45, -13.92]}>
        <mesh>
          <boxGeometry args={[3.4, 2.55, 0.08]} />
          <meshStandardMaterial color={woodDark} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[3.1, 2.25]} />
          <meshStandardMaterial color="#0f172a" roughness={0.9} />
        </mesh>
        {/* Glowing Sun + Orbits + Planets */}
        <mesh position={[-1.0, 0, 0.065]}>
          <circleGeometry args={[0.38, 20]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
        {[
          [-0.42, 0.16, 0.08, '#94a3b8'],
          [-0.1, -0.2, 0.13, '#38bdf8'],
          [0.28, 0.24, 0.11, '#ef4444'],
          [0.72, -0.08, 0.2, '#f59e0b'],
          [1.18, 0.26, 0.15, '#e9d5ff'],
        ].map(([px, py, pr, col], idx) => (
          <mesh key={idx} position={[px, py, 0.065]}>
            <circleGeometry args={[pr, 16]} />
            <meshBasicMaterial color={col} />
          </mesh>
        ))}
        {/* Title strip */}
        <mesh position={[0, 0.9, 0.06]}>
          <planeGeometry args={[2.5, 0.18]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
      </group>

      {/* 4. School PA Speaker / Intercom Bell Box (Front Wall upper right) */}
      <group position={[10.8, 7.1, -13.86]}>
        <mesh>
          <boxGeometry args={[0.95, 0.72, 0.26]} />
          <meshStandardMaterial color="#475569" roughness={0.6} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.14]}>
          <planeGeometry args={[0.72, 0.5]} />
          <meshStandardMaterial color="#1e293b" roughness={0.85} />
        </mesh>
        <mesh position={[0.32, -0.24, 0.145]}>
          <circleGeometry args={[0.04, 10]} />
          <meshBasicMaterial color="#22c55e" />
        </mesh>
      </group>

      {/* 5. Wooden Bookshelf & Classroom Cup Trophy (Front-Left Corner) */}
      <group position={[-11.2, 0, -12.6]} rotation={[0, 0.28, 0]}>
        {/* Frame */}
        <mesh position={[0, 1.75, 0]}>
          <boxGeometry args={[2.6, 3.5, 0.72]} />
          <meshStandardMaterial color={woodMid} roughness={0.78} />
        </mesh>
        {/* Inner dark backing */}
        <mesh position={[0, 1.75, 0.06]}>
          <boxGeometry args={[2.36, 3.22, 0.64]} />
          <meshStandardMaterial color="#3b2314" roughness={0.9} />
        </mesh>
        {/* Shelves + colorful books */}
        {[0.55, 1.45, 2.35, 3.1].map((sy, si) => (
          <group key={si} position={[0, sy, 0.08]}>
            <mesh position={[0, -0.05, 0.04]}>
              <boxGeometry args={[2.4, 0.09, 0.66]} />
              <meshStandardMaterial color={woodLight} roughness={0.75} />
            </mesh>
            {si < 3 &&
              Array.from({ length: lowGraphics ? 4 : 7 }, (_, bi) => {
                const bh = 0.48 + ((si * 7 + bi * 3) % 4) * 0.07;
                const colors = ['#dc2626', '#2563eb', '#16a34a', '#eab308', '#9333ea', '#0891b2', '#ea580c'];
                return (
                  <mesh
                    key={bi}
                    position={[-0.9 + bi * 0.28, bh / 2, 0.14]}
                    rotation={[0, 0, bi === 6 ? -0.18 : 0]}
                  >
                    <boxGeometry args={[0.18, bh, 0.34]} />
                    <meshStandardMaterial color={colors[(si * 3 + bi) % colors.length]} roughness={0.7} />
                  </mesh>
                );
              })}
          </group>
        ))}
        {/* Golden Classroom Trophy on top of bookshelf! */}
        <group position={[0, 3.55, 0.08]}>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[0.42, 0.24, 0.42]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.07, 0.12, 0.26, 12]} />
            <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.64, 0]}>
            <cylinderGeometry args={[0.24, 0.12, 0.38, 16]} />
            <meshStandardMaterial color="#fde047" metalness={0.88} roughness={0.18} />
          </mesh>
        </group>
      </group>

      {/* 6. Teacher's Desk with Books, Chalk Box & Spinning Globe (Front-Right Corner) */}
      <group position={[9.4, 0, -11.4]} rotation={[0, -0.35, 0]}>
        {/* Desk top */}
        <mesh position={[0, 1.38, 0]}>
          <boxGeometry args={[2.5, 0.12, 1.25]} />
          <meshStandardMaterial color={woodMid} roughness={0.72} />
        </mesh>
        {/* Front modesty panel */}
        <mesh position={[0, 0.72, 0.46]}>
          <boxGeometry args={[2.3, 1.25, 0.1]} />
          <meshStandardMaterial color={woodDark} roughness={0.8} />
        </mesh>
        {/* Side legs */}
        {[-1.12, 1.12].map((lx) => (
          <mesh key={lx} position={[lx, 0.69, 0]}>
            <boxGeometry args={[0.12, 1.38, 1.12]} />
            <meshStandardMaterial color={woodDark} roughness={0.8} />
          </mesh>
        ))}
        {/* Stack of textbooks */}
        <mesh position={[-0.72, 1.51, -0.05]}>
          <boxGeometry args={[0.56, 0.14, 0.42]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.75} />
        </mesh>
        <mesh position={[-0.7, 1.63, -0.05]} rotation={[0, 0.15, 0]}>
          <boxGeometry args={[0.5, 0.1, 0.38]} />
          <meshStandardMaterial color="#dc2626" roughness={0.75} />
        </mesh>
        {/* Chalk box */}
        <mesh position={[0.05, 1.52, -0.1]}>
          <boxGeometry args={[0.26, 0.16, 0.2]} />
          <meshStandardMaterial color="#fef08a" roughness={0.8} />
        </mesh>
        {/* Spinning Classroom Globe */}
        <group position={[0.76, 1.44, -0.08]}>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.18, 0.24, 0.1, 14]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.32, 8]} />
            <meshStandardMaterial color="#facc15" metalness={0.8} roughness={0.25} />
          </mesh>
          <group ref={globeRef} position={[0, 0.46, 0]} rotation={[0, 0, 0.28]}>
            <mesh>
              <sphereGeometry args={[0.28, 16, 14]} />
              <meshStandardMaterial color="#0284c7" roughness={0.55} />
            </mesh>
            {/* Simple continent patches */}
            <mesh position={[0.18, 0.06, 0.14]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial color="#22c55e" roughness={0.85} />
            </mesh>
            <mesh position={[-0.17, -0.05, -0.15]}>
              <sphereGeometry args={[0.13, 8, 8]} />
              <meshStandardMaterial color="#16a34a" roughness={0.85} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 7. Green Classroom Dustbin with Paper Balls (Right Corner beside Door) */}
      <group position={[12.35, 0, -9.8]}>
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.38, 0.3, 1.04, 16]} />
          <meshStandardMaterial color="#15803d" roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh position={[0, 1.05, 0]}>
          <torusGeometry args={[0.38, 0.035, 8, 20]} />
          <meshStandardMaterial color="#14532d" roughness={0.5} />
        </mesh>
        {!lowGraphics && (
          <>
            <mesh position={[-0.08, 1.06, 0.06]}>
              <dodecahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.95} />
            </mesh>
            <mesh position={[0.12, 1.08, -0.05]}>
              <dodecahedronGeometry args={[0.1, 0]} />
              <meshStandardMaterial color="#fef08a" roughness={0.95} />
            </mesh>
          </>
        )}
      </group>

      {/* 8. Left Wall Window Sills, Curtains & Potted Plants */}
      {[-8, -1, 6].map((z, idx) => (
        <group key={z} position={[-13.42, 4.5, z]}>
          {/* Deep wooden sill ledge */}
          <mesh position={[0.18, -1.9, 0]}>
            <boxGeometry args={[0.42, 0.14, 4.5]} />
            <meshStandardMaterial color={woodDark} roughness={0.75} />
          </mesh>
          {/* Side curtain drapes */}
          {!lowGraphics &&
            [-2.05, 2.05].map((dz, ci) => (
              <mesh key={ci} position={[0.16, 0, dz]}>
                <boxGeometry args={[0.14, 3.85, 0.42]} />
                <meshStandardMaterial color={idx === 1 ? '#1d4ed8' : '#2563eb'} roughness={0.92} />
              </mesh>
            ))}
          {/* Potted plant resting on center/first window sill */}
          {idx !== 2 && (
            <group position={[0.2, -1.82, idx === 0 ? 1.3 : -1.3]}>
              <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.18, 0.13, 0.36, 12]} />
                <meshStandardMaterial color="#c2410c" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.48, 0]}>
                <dodecahedronGeometry args={[0.26, 0]} />
                <meshStandardMaterial color="#16a34a" roughness={0.9} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* 9. Classroom Door Frame, Transom Window & "CLASS X-A" Plaque (Right Wall) */}
      <group position={[13.5, 0, -7]}>
        {/* Architrave frame pillars */}
        <mesh position={[0, 2.05, -1.16]}>
          <boxGeometry args={[0.2, 4.15, 0.18]} />
          <meshStandardMaterial color={woodDark} roughness={0.72} />
        </mesh>
        <mesh position={[0, 2.05, 1.16]}>
          <boxGeometry args={[0.2, 4.15, 0.18]} />
          <meshStandardMaterial color={woodDark} roughness={0.72} />
        </mesh>
        <mesh position={[0, 4.12, 0]}>
          <boxGeometry args={[0.22, 0.18, 2.52]} />
          <meshStandardMaterial color={woodDark} roughness={0.72} />
        </mesh>
        {/* Transom glass pane above door */}
        <mesh position={[0.02, 4.65, 0]}>
          <boxGeometry args={[0.08, 0.72, 2.18]} />
          <meshStandardMaterial color="#bae6fd" emissive="#e0f2fe" emissiveIntensity={0.4} />
        </mesh>
        {/* Golden Door Plaque */}
        <mesh position={[-0.08, 4.5, -1.85]}>
          <boxGeometry args={[0.05, 0.42, 1.15]} />
          <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.28} />
        </mesh>
      </group>

      {/* 10. Colorful School Backpacks resting along the Back-Side Edges */}
      {!lowGraphics &&
        [
          [-12.2, 0, -4.8, 0.9, '#dc2626'],
          [-12.1, 0, 2.6, 1.4, '#2563eb'],
          [12.1, 0, -3.5, -1.2, '#f59e0b'],
          [12.1, 0, 5.4, -1.5, '#7c3aed'],
        ].map(([bx, by, bz, ry, col], i) => (
          <group key={i} position={[bx, by, bz]} rotation={[0, ry, 0]}>
            <mesh position={[0, 0.36, 0]}>
              <boxGeometry args={[0.46, 0.68, 0.28]} />
              <meshStandardMaterial color={col} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.22, 0.16]}>
              <boxGeometry args={[0.32, 0.28, 0.1]} />
              <meshStandardMaterial color="#1e293b" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <torusGeometry args={[0.09, 0.025, 6, 12, Math.PI]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
          </group>
        ))}

      {/* Right Wall Secondary Banner strip */}
      <mesh position={[13.54, 1.15, 0.8]}>
        <boxGeometry args={[0.06, 2.3, 32]} />
        <meshStandardMaterial color={wallAccent} roughness={0.85} />
      </mesh>
    </group>
  );
}
