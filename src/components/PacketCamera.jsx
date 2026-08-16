/**
 * @file PacketCamera.jsx
 * Drives the simulation clock and positions the first-person camera so
 * the player experiences the packet's own journey down the corridors,
 * pausing to "look around" at each router while a routing decision is made.
 */
import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimStore } from '../store/simStore.js';

function nodePos(topology, id) {
  const n = topology.nodes.find((x) => x.id === id);
  return new THREE.Vector3(n.pos.x, n.pos.y, n.pos.z);
}

export default function PacketCamera() {
  const { camera } = useThree();
  const clockRef = useRef(0);
  const facingRef = useRef(new THREE.Vector3(1, 0, 0));

  useFrame((_, delta) => {
    useSimStore.getState().tick(delta * 1000);

    const { topology, phase, travel, edgeProgress, currentNodeId, paused, cameraMotion } = useSimStore.getState();
    if (!topology) return;

    if (!paused) {
      clockRef.current += delta;
    }
    const bobY = cameraMotion === 'dynamic' && !paused ? Math.sin(clockRef.current * 2.4) * 0.12 : 0;
    const bobX = cameraMotion === 'dynamic' && !paused ? Math.cos(clockRef.current * 1.7) * 0.08 : 0;

    let pos;
    if (phase === 'traveling' && travel) {
      const from = nodePos(topology, travel.from);
      const to = nodePos(topology, travel.to);
      pos = from.clone().lerp(to, edgeProgress);
      facingRef.current = to.clone().sub(from).normalize();
    } else {
      pos = nodePos(topology, currentNodeId);
      // Facing direction stays frozen while the router "consults its table".
    }

    camera.position.set(pos.x + bobX, pos.y + 1.4 + bobY, pos.z);
    const lookAt = pos.clone().add(facingRef.current.clone().multiplyScalar(20));
    camera.lookAt(lookAt.x, lookAt.y + 1.4, lookAt.z);
  });

  return null;
}
