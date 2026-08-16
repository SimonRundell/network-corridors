/**
 * @file ExplainerPanel.jsx
 * Teacher-facing panel explaining what the current router or link is
 * doing, in plain language. Reads brighter and glows while the
 * simulation is paused, since that's exactly when it's meant to be read
 * aloud to a class.
 */
import { useSimStore } from '../store/simStore.js';
import { getExplainer } from '../lib/explainers.js';

export default function ExplainerPanel() {
  const explainerVisible = useSimStore((s) => s.explainerVisible);
  const topology = useSimStore((s) => s.topology);
  const protocol = useSimStore((s) => s.protocol);
  const phase = useSimStore((s) => s.phase);
  const travel = useSimStore((s) => s.travel);
  const currentNodeId = useSimStore((s) => s.currentNodeId);
  const hops = useSimStore((s) => s.hops);
  const elapsedMs = useSimStore((s) => s.elapsedMs);
  const lastDecision = useSimStore((s) => s.lastDecision);
  const paused = useSimStore((s) => s.paused);

  if (!explainerVisible || !topology) return null;

  const explainer = getExplainer({ topology, protocol, phase, travel, currentNodeId, hops, elapsedMs, lastDecision });
  if (!explainer) return null;

  return (
    <div className={`explainer-panel${paused ? ' explainer-paused' : ''}`}>
      {paused && <div className="explainer-paused-tag">⏸ Paused for explanation</div>}
      <div className="explainer-title">{explainer.title}</div>
      <div className="explainer-body">{explainer.body}</div>
    </div>
  );
}
