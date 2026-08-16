/**
 * @file SettingsModal.jsx
 * Lets the teacher resize the network before regenerating it: how many
 * routers, and the minimum number of hops RIP's path must take. The hops
 * slider is capped at nodes-1, since that's the most hops a chain of that
 * many nodes can possibly have. Pushing both sliders to their minimum
 * (2 nodes / 1 hop) collapses the network to a single direct link, where
 * RIP and OSPF have nothing left to disagree about.
 *
 * Rendered via a portal to document.body: the trigger button lives inside
 * ControlPanel, which is itself position:absolute, and would otherwise
 * become this modal's containing block - collapsing the "fill the
 * viewport" overlay down to the control panel's own small box.
 */
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useSimStore } from '../store/simStore.js';

export default function SettingsModal({ onClose }) {
  const config = useSimStore((s) => s.config);
  const updateTopologyConfig = useSimStore((s) => s.updateTopologyConfig);

  const [nodes, setNodes] = useState(config.topology.minNodes);
  const [minHops, setMinHops] = useState(config.topology.minHops);

  const maxHops = Math.max(1, nodes - 1);
  const clampedHops = Math.min(minHops, maxHops);

  const handleNodesChange = (value) => {
    setNodes(value);
    if (minHops > value - 1) setMinHops(Math.max(1, value - 1));
  };

  const apply = () => {
    updateTopologyConfig({ minNodes: nodes, maxNodes: nodes, minHops: clampedHops });
    onClose();
  };

  return createPortal(
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-title">Network Settings</div>

        <label className="settings-field">
          <span className="hud-label">Nodes: {nodes}</span>
          <input type="range" min="2" max="16" step="1" value={nodes} onChange={(e) => handleNodesChange(parseInt(e.target.value, 10))} />
        </label>

        <label className="settings-field">
          <span className="hud-label">Minimum Hops: {clampedHops}</span>
          <input
            type="range"
            min="1"
            max={maxHops}
            step="1"
            value={clampedHops}
            onChange={(e) => setMinHops(parseInt(e.target.value, 10))}
          />
        </label>

        {nodes <= 2 && (
          <div className="settings-note">
            At 2 nodes there's only one possible link between them - RIP and OSPF will compute the exact same route.
          </div>
        )}

        <div className="settings-actions">
          <button className="control-button" onClick={apply}>
            Apply &amp; Regenerate
          </button>
          <button className="control-button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
