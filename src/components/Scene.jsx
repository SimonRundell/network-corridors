/**
 * @file Scene.jsx
 * The 3D world: builds a corridor tube for every link and a chamber for
 * every router from the current topology, and hands camera control to
 * PacketCamera.
 */
import { Canvas } from '@react-three/fiber';
import { useSimStore } from '../store/simStore.js';
import CorridorTube from './CorridorTube.jsx';
import RouterChamber from './RouterChamber.jsx';
import PacketCamera from './PacketCamera.jsx';

export default function Scene() {
  const topology = useSimStore((s) => s.topology);
  const config = useSimStore((s) => s.config);
  const currentNodeId = useSimStore((s) => s.currentNodeId);
  const protocol = useSimStore((s) => s.protocol);
  const wallStyle = useSimStore((s) => s.wallStyle);

  if (!topology || !config) return null;

  const bg = config.colors.background;
  const activePath = protocol === 'RIP' ? topology.ripPath : topology.ospfPath;
  const activeEdgeIds = new Set(activePath.edges.map((e) => e.id));

  return (
    <Canvas camera={{ fov: 78, near: 0.1, far: 400 }} gl={{ antialias: true }}>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 15, 130]} />
      <ambientLight intensity={0.7} />
      <pointLight position={[0, 20, 0]} intensity={0.5} />

      {topology.edges.map((e) => {
        const nodeA = topology.nodes.find((n) => n.id === e.a);
        const nodeB = topology.nodes.find((n) => n.id === e.b);
        return (
          <CorridorTube key={e.id} nodeA={nodeA} nodeB={nodeB} tier={e.tier} highlighted={activeEdgeIds.has(e.id)} wallStyle={wallStyle} />
        );
      })}

      {topology.nodes.map((n) => (
        <RouterChamber
          key={n.id}
          node={n}
          active={n.id === currentNodeId}
          isStart={n.id === topology.startId}
          isDest={n.id === topology.destId}
          wallStyle={wallStyle}
        />
      ))}

      <PacketCamera />
    </Canvas>
  );
}
