/**
 * @file ControlPanel.jsx
 * Teacher-facing controls: protocol switch (restarts the same run under
 * the other protocol for direct comparison), simulation speed slider,
 * restart, and regenerate-network buttons.
 */
import { useState } from 'react';
import { useSimStore } from '../store/simStore.js';
import SettingsModal from './SettingsModal.jsx';

export default function ControlPanel() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const protocol = useSimStore((s) => s.protocol);
  const setProtocol = useSimStore((s) => s.setProtocol);
  const speedMultiplier = useSimStore((s) => s.speedMultiplier);
  const setSpeedMultiplier = useSimStore((s) => s.setSpeedMultiplier);
  const regenerateTopology = useSimStore((s) => s.regenerateTopology);
  const resetRun = useSimStore((s) => s.resetRun);
  const wallStyle = useSimStore((s) => s.wallStyle);
  const setWallStyle = useSimStore((s) => s.setWallStyle);
  const cameraMotion = useSimStore((s) => s.cameraMotion);
  const setCameraMotion = useSimStore((s) => s.setCameraMotion);
  const paused = useSimStore((s) => s.paused);
  const setPaused = useSimStore((s) => s.setPaused);
  const autoPauseAtRouters = useSimStore((s) => s.autoPauseAtRouters);
  const setAutoPauseAtRouters = useSimStore((s) => s.setAutoPauseAtRouters);
  const explainerVisible = useSimStore((s) => s.explainerVisible);
  const setExplainerVisible = useSimStore((s) => s.setExplainerVisible);

  return (
    <div className="control-panel">
      <div className="control-group">
        <span className="hud-label">Playback</span>
        <div className="protocol-toggle">
          <button className={!paused ? 'active' : ''} onClick={() => setPaused(false)}>
            ▶ Play
          </button>
          <button className={paused ? 'active' : ''} onClick={() => setPaused(true)}>
            ⏸ Pause
          </button>
        </div>
      </div>

      <div className="control-group">
        <span className="hud-label">Protocol</span>
        <div className="protocol-toggle">
          <button className={protocol === 'RIP' ? 'active' : ''} onClick={() => setProtocol('RIP')}>
            RIP
          </button>
          <button className={protocol === 'OSPF' ? 'active' : ''} onClick={() => setProtocol('OSPF')}>
            OSPF
          </button>
        </div>
      </div>

      <div className="control-group">
        <span className="hud-label">Corridor Walls</span>
        <div className="protocol-toggle">
          <button className={wallStyle === 'solid' ? 'active' : ''} onClick={() => setWallStyle('solid')}>
            Solid
          </button>
          <button className={wallStyle === 'wireframe' ? 'active' : ''} onClick={() => setWallStyle('wireframe')}>
            Wireframe
          </button>
        </div>
      </div>

      <div className="control-group">
        <span className="hud-label">Camera Motion</span>
        <div className="protocol-toggle">
          <button className={cameraMotion === 'steady' ? 'active' : ''} onClick={() => setCameraMotion('steady')}>
            Steady
          </button>
          <button className={cameraMotion === 'dynamic' ? 'active' : ''} onClick={() => setCameraMotion('dynamic')}>
            Dynamic
          </button>
        </div>
      </div>

      <div className="control-group">
        <span className="hud-label">Auto-pause at Routers</span>
        <div className="protocol-toggle">
          <button className={autoPauseAtRouters ? 'active' : ''} onClick={() => setAutoPauseAtRouters(true)}>
            On
          </button>
          <button className={!autoPauseAtRouters ? 'active' : ''} onClick={() => setAutoPauseAtRouters(false)}>
            Off
          </button>
        </div>
      </div>

      <div className="control-group">
        <span className="hud-label">Teacher Notes</span>
        <div className="protocol-toggle">
          <button className={explainerVisible ? 'active' : ''} onClick={() => setExplainerVisible(true)}>
            On
          </button>
          <button className={!explainerVisible ? 'active' : ''} onClick={() => setExplainerVisible(false)}>
            Off
          </button>
        </div>
      </div>

      <div className="control-group">
        <span className="hud-label">Sim Speed ×{speedMultiplier.toFixed(2)}</span>
        <input
          type="range"
          min="0.1"
          max="3"
          step="0.1"
          value={speedMultiplier}
          onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
        />
      </div>

      <div className="control-group control-buttons">
        <button className="control-button" onClick={() => resetRun()}>
          Restart Run
        </button>
        <button className="control-button" onClick={() => regenerateTopology()}>
          New Network
        </button>
        <button className="control-button settings-cog" onClick={() => setSettingsOpen(true)} title="Network settings" aria-label="Network settings">
          ⚙
        </button>
      </div>

      <div className="control-hint">Hold M for map · Space to pause</div>

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
