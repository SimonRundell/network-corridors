/**
 * @file RouterChamber.jsx
 * Renders a router as a junction chamber with a floating label showing
 * its routing address, so the student can see exactly what address each
 * router is reading as the packet passes through. Follows the same
 * solid/wireframe wall style as the corridors for a consistent look.
 */
import { Text } from '@react-three/drei';

export default function RouterChamber({ node, active, isStart, isDest, wallStyle }) {
  let color = '#8899aa';
  if (isDest) color = '#33ff88';
  else if (isStart) color = '#33e6ff';
  else if (active) color = '#ffffff';

  const isSolid = wallStyle === 'solid';

  // The camera's eye height sits at node-y + 1.4 (see PacketCamera), both mid-corridor
  // and while paused at this very router. Keep the marker's geometry entirely below
  // that line so the camera flies past/over it instead of clipping through its shell.
  const markerY = -1.4;
  const markerRadius = 1.0;

  return (
    <group position={[node.pos.x, node.pos.y, node.pos.z]}>
      {isSolid && (
        <mesh position={[0, markerY, 0]} rotation={[Math.PI / 4, Math.PI / 4, 0]}>
          <icosahedronGeometry args={[markerRadius, 0]} />
          <meshBasicMaterial color={color} transparent opacity={0.75} />
        </mesh>
      )}
      <mesh position={[0, markerY, 0]} rotation={[Math.PI / 4, Math.PI / 4, 0]}>
        <icosahedronGeometry args={[markerRadius, 0]} />
        <meshBasicMaterial color={color} wireframe transparent={isSolid} opacity={isSolid ? 0.5 : 1} />
      </mesh>
      <Text position={[0, 3.1, 0]} fontSize={1.3} color={color} anchorX="center" anchorY="bottom" outlineWidth={0.04} outlineColor="#02040a">
        {node.label}
      </Text>
      <Text position={[0, 1.9, 0]} fontSize={0.75} color="#8fa3c8" anchorX="center" anchorY="bottom" outlineWidth={0.03} outlineColor="#02040a">
        {node.ip}
      </Text>
    </group>
  );
}
