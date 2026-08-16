/**
 * @file MapOverlay.jsx
 * Overhead map of the whole topology, shown while the M key is held or
 * toggled. Links are colour-coded by speed, the active protocol's path
 * is highlighted, and the packet's live position is marked - lets the
 * student see the choice a router is making in context.
 */
import { useMemo } from 'react';
import { useSimStore } from '../store/simStore.js';

const TIER_COLOR = { fast: '#33e6ff', medium: '#ffd23f', bottleneck: '#ff3860' };

export default function MapOverlay() {
  const topology = useSimStore((s) => s.topology);
  const mapVisible = useSimStore((s) => s.mapVisible);
  const protocol = useSimStore((s) => s.protocol);
  const currentNodeId = useSimStore((s) => s.currentNodeId);
  const travel = useSimStore((s) => s.travel);
  const edgeProgress = useSimStore((s) => s.edgeProgress);
  const phase = useSimStore((s) => s.phase);

  const layout = useMemo(() => {
    if (!topology) return null;
    const xs = topology.nodes.map((n) => n.pos.x);
    const zs = topology.nodes.map((n) => n.pos.z);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);
    const pad = 60;
    const width = 900;
    const height = 480;
    const scaleX = (width - pad * 2) / Math.max(1, maxX - minX);
    const scaleZ = (height - pad * 2) / Math.max(1, maxZ - minZ);
    const project = (x, z) => ({
      x: pad + (x - minX) * scaleX,
      y: pad + (z - minZ) * scaleZ,
    });
    return { project, width, height };
  }, [topology]);

  if (!mapVisible || !topology || !layout) return null;

  const { project, width, height } = layout;
  const activePath = protocol === 'RIP' ? topology.ripPath : topology.ospfPath;
  const activeEdgeIds = new Set(activePath.edges.map((e) => e.id));

  let markerPos;
  if (phase === 'traveling' && travel) {
    const a = topology.nodes.find((n) => n.id === travel.from);
    const b = topology.nodes.find((n) => n.id === travel.to);
    const pa = project(a.pos.x, a.pos.z);
    const pb = project(b.pos.x, b.pos.z);
    markerPos = { x: pa.x + (pb.x - pa.x) * edgeProgress, y: pa.y + (pb.y - pa.y) * edgeProgress };
  } else {
    const n = topology.nodes.find((n2) => n2.id === currentNodeId);
    markerPos = project(n.pos.x, n.pos.z);
  }

  return (
    <div className="map-overlay">
      <div className="map-panel">
        <div className="map-title">Network Map — {protocol} active path highlighted</div>
        <svg width={width} height={height} className="map-svg">
          {topology.edges.map((e) => {
            const a = topology.nodes.find((n) => n.id === e.a);
            const b = topology.nodes.find((n) => n.id === e.b);
            const pa = project(a.pos.x, a.pos.z);
            const pb = project(b.pos.x, b.pos.z);
            const isActive = activeEdgeIds.has(e.id);
            return (
              <line
                key={e.id}
                x1={pa.x}
                y1={pa.y}
                x2={pb.x}
                y2={pb.y}
                stroke={TIER_COLOR[e.tier]}
                strokeWidth={isActive ? 5 : 2}
                opacity={isActive ? 1 : 0.35}
              />
            );
          })}
          {topology.nodes.map((n) => {
            const p = project(n.pos.x, n.pos.z);
            const isDest = n.id === topology.destId;
            const isStart = n.id === topology.startId;
            const fill = isDest ? '#33ff88' : isStart ? '#33e6ff' : '#0d1626';
            return (
              <g key={n.id}>
                <circle cx={p.x} cy={p.y} r={12} fill={fill} stroke="#8fa3c8" strokeWidth={2} />
                <text x={p.x} y={p.y - 18} textAnchor="middle" className="map-label">
                  {n.label}
                </text>
              </g>
            );
          })}
          <circle cx={markerPos.x} cy={markerPos.y} r={7} className="map-packet-marker" />
        </svg>
        <div className="map-legend">
          <span>
            <i style={{ background: TIER_COLOR.fast }} /> 100 Gb/s
          </span>
          <span>
            <i style={{ background: TIER_COLOR.medium }} /> 40 Gb/s
          </span>
          <span>
            <i style={{ background: TIER_COLOR.bottleneck }} /> 5 Gb/s bottleneck
          </span>
        </div>
        <div className="map-hint">Hold M to view · release to return to the corridor</div>
      </div>
    </div>
  );
}
