/**
 * @file HUD.jsx
 * Heads-up display overlay: routing address, elapsed-time/hop ticker,
 * live link speed with a bottleneck warning, and a rolling event log of
 * routing decisions made at each router.
 */
import { useSimStore } from '../store/simStore.js';

export default function HUD() {
  const topology = useSimStore((s) => s.topology);
  const protocol = useSimStore((s) => s.protocol);
  const phase = useSimStore((s) => s.phase);
  const travel = useSimStore((s) => s.travel);
  const elapsedMs = useSimStore((s) => s.elapsedMs);
  const hops = useSimStore((s) => s.hops);
  const log = useSimStore((s) => s.log);
  const currentNodeId = useSimStore((s) => s.currentNodeId);
  const paused = useSimStore((s) => s.paused);

  if (!topology) return null;

  const dest = topology.nodes.find((n) => n.id === topology.destId);
  const currentNode = topology.nodes.find((n) => n.id === currentNodeId);
  const currentSpeed = travel?.edge?.gbps;
  const isBottleneck = travel?.edge?.tier === 'bottleneck';

  return (
    <div className="hud">
      <div className="hud-top">
        <div className={`protocol-badge protocol-${protocol.toLowerCase()}`}>{protocol}</div>
        {paused && <div className="paused-badge">⏸ PAUSED</div>}
        <div className="routing-address">
          <span className="hud-label">Routing Address</span>
          <span className="hud-value mono">{dest.ip}</span>
        </div>
      </div>

      <div className="hud-stats">
        <div className="stat">
          <span className="hud-label">Elapsed</span>
          <span className="hud-value mono">{elapsedMs.toFixed(0)} ms</span>
        </div>
        <div className="stat">
          <span className="hud-label">Hops</span>
          <span className="hud-value mono">{hops}</span>
        </div>
        <div className={`stat ${isBottleneck ? 'stat-bottleneck' : ''}`}>
          <span className="hud-label">Link Speed</span>
          <span className="hud-value mono">{currentSpeed ? `${currentSpeed} Gb/s` : '—'}</span>
        </div>
        <div className="stat">
          <span className="hud-label">At Router</span>
          <span className="hud-value mono">{currentNode ? `${currentNode.label} · ${currentNode.ip}` : '—'}</span>
        </div>
      </div>

      {isBottleneck && phase === 'traveling' && (
        <div className="bottleneck-warning">⚠ CONGESTED LINK — THROUGHPUT DROPPED TO {currentSpeed}Gb/s</div>
      )}

      {phase === 'arrived' && (
        <div className="arrival-panel">
          <div className="arrival-title">Packet Delivered to {dest.label}</div>
          <div className="mono">
            {hops} hops · {elapsedMs.toFixed(0)} ms simulated
          </div>
        </div>
      )}

      <div className="event-log">
        {log.map((entry) => (
          <div key={entry.id} className="event-log-line">
            {entry.message}
          </div>
        ))}
      </div>
    </div>
  );
}
