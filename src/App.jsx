/**
 * @file App.jsx
 * Top-level app: loads config, renders the 3D corridor scene with its
 * overlays, and wires the M key to a hold-to-view network map.
 */
import { useEffect } from 'react';
import { useSimStore } from './store/simStore.js';
import Scene from './components/Scene.jsx';
import HUD from './components/HUD.jsx';
import MapOverlay from './components/MapOverlay.jsx';
import RoutingTableOverlay from './components/RoutingTableOverlay.jsx';
import ExplainerPanel from './components/ExplainerPanel.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import './App.css';

function App() {
  const loadConfig = useSimStore((s) => s.loadConfig);
  const setMapVisible = useSimStore((s) => s.setMapVisible);
  const togglePause = useSimStore((s) => s.togglePause);
  const topology = useSimStore((s) => s.topology);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'm' || e.key === 'M') setMapVisible(true);
      if (e.code === 'Space' && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        togglePause();
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'm' || e.key === 'M') setMapVisible(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [setMapVisible, togglePause]);

  if (!topology) {
    return (
      <div className="loading-screen">
        <div className="loading-text">Establishing connection…</div>
      </div>
    );
  }

  return (
    <div className="app-root">
      <Scene />
      <HUD />
      <div className="right-rail">
        <ExplainerPanel />
        <RoutingTableOverlay />
      </div>
      <ControlPanel />
      <MapOverlay />
    </div>
  );
}

export default App;
