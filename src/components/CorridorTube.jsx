/**
 * @file CorridorTube.jsx
 * Renders one network link as a 90s-tunnel corridor, colour-coded by
 * link tier. Supports two wall styles: 'wireframe' (open lattice, see
 * every corridor at once) and 'solid' (opaque walls that occlude
 * corridors behind them, reading as a real hallway instead of a tangle
 * of crossing lines). Bottleneck links are drawn narrower with densely
 * packed rings to read as visually "clogged".
 */
import { useMemo } from 'react';
import * as THREE from 'three';

const TIER_COLOR = { fast: '#33e6ff', medium: '#ffd23f', bottleneck: '#ff3860' };
const TIER_RADIUS = { fast: 3.4, medium: 2.9, bottleneck: 2.1 };
const TIER_RING_SPACING = { fast: 5, medium: 3.6, bottleneck: 1.8 };

/** Compute the midpoint, length and orientation quaternion for a tube between two 3D points. */
function useTubeTransform(a, b) {
  return useMemo(() => {
    const start = new THREE.Vector3(a.x, a.y, a.z);
    const end = new THREE.Vector3(b.x, b.y, b.z);
    const mid = start.clone().lerp(end, 0.5);
    const dir = end.clone().sub(start);
    const length = dir.length();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { mid, length, quaternion };
  }, [a.x, a.y, a.z, b.x, b.y, b.z]);
}

export default function CorridorTube({ nodeA, nodeB, tier, highlighted, wallStyle }) {
  const { mid, length, quaternion } = useTubeTransform(nodeA.pos, nodeB.pos);
  const color = TIER_COLOR[tier];
  const radius = TIER_RADIUS[tier];
  const ringCount = Math.max(4, Math.round(length / TIER_RING_SPACING[tier]));
  const isSolid = wallStyle === 'solid';

  return (
    <group position={mid} quaternion={quaternion}>
      {isSolid && (
        <mesh>
          <cylinderGeometry args={[radius, radius, length, 14, 1, true]} />
          <meshBasicMaterial color={color} side={THREE.DoubleSide} transparent opacity={highlighted ? 0.5 : 0.12} />
        </mesh>
      )}
      <mesh>
        <cylinderGeometry args={[radius, radius, length, 12, 1, true]} />
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={isSolid ? (highlighted ? 0.5 : 0.1) : highlighted ? 0.9 : 0.28}
        />
      </mesh>
      {!isSolid && (
        <mesh>
          <cylinderGeometry args={[radius * 0.985, radius * 0.985, length, 12, 1, true]} />
          <meshBasicMaterial color={color} side={THREE.BackSide} transparent opacity={0.05} />
        </mesh>
      )}
      {Array.from({ length: ringCount }).map((_, i) => {
        const t = (i + 0.5) / ringCount - 0.5;
        return (
          <mesh key={i} position={[0, t * length, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[radius, 0.07, 6, 16]} />
            <meshBasicMaterial color={color} transparent opacity={highlighted ? 0.85 : isSolid ? 0.15 : 0.25} />
          </mesh>
        );
      })}
      {tier === 'bottleneck' && (
        <group position={[radius + 1.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <coneGeometry args={[1.1, 1.8, 8]} />
            <meshBasicMaterial color="#ff3860" wireframe />
          </mesh>
        </group>
      )}
    </group>
  );
}
