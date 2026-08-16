/**
 * @file simStore.js
 * Zustand store driving the whole simulation: config loading, topology
 * generation, the packet's live position along the graph, and the
 * protocol-driven decision it makes at every router junction.
 */
import { create } from 'zustand';
import { generateFullTopology } from '../lib/topology.js';
import { edgeTraversalMs } from '../lib/routing.js';

/** Look up the node object for an id in the current topology. */
function findNode(topology, id) {
  return topology?.nodes.find((n) => n.id === id) ?? null;
}

function pushLog(state, message) {
  const entry = { id: `${Date.now()}-${Math.random()}`, message };
  const log = [...state.log, entry].slice(-8);
  return { log };
}

export const useSimStore = create((set, get) => ({
  config: null,
  topology: null,
  protocol: 'RIP',
  speedMultiplier: 1,
  mapVisible: false,
  wallStyle: 'solid', // 'solid' | 'wireframe'
  cameraMotion: 'steady', // 'steady' | 'dynamic'
  explainerVisible: true,

  paused: false,
  autoPauseAtRouters: true,

  phase: 'loading', // loading | pausingAtRouter | traveling | arrived
  currentNodeId: null,
  travel: null, // { from, to, edge }
  edgeProgress: 0,
  pauseRemainingMs: 0,
  visitedPath: [],
  elapsedMs: 0,
  hops: 0,
  log: [],
  lastDecision: null,

  /** Fetch the runtime config and generate the first topology. */
  async loadConfig() {
    const res = await fetch('/.config.json');
    const config = await res.json();
    set({ config, protocol: config.simulation.startProtocol ?? 'RIP', speedMultiplier: config.simulation.simSpeedMultiplier ?? 1 });
    get().regenerateTopology();
  },

  /** Generate a brand new topology and reset the run onto it. */
  regenerateTopology() {
    const { config } = get();
    if (!config) return;
    const topology = generateFullTopology(config);
    set({ topology });
    get().resetRun();
  },

  /** Merge new topology-generation settings (nodes, hops, ...) and regenerate. */
  updateTopologyConfig(partial) {
    set((s) => ({ config: { ...s.config, topology: { ...s.config.topology, ...partial } } }));
    get().regenerateTopology();
  },

  /** Switch protocol and restart the packet from the start router on the same topology. */
  setProtocol(protocol) {
    set({ protocol });
    get().resetRun();
  },

  setSpeedMultiplier(speedMultiplier) {
    set({ speedMultiplier });
  },

  setMapVisible(mapVisible) {
    set({ mapVisible });
  },

  setWallStyle(wallStyle) {
    set({ wallStyle });
  },

  setCameraMotion(cameraMotion) {
    set({ cameraMotion });
  },

  setExplainerVisible(explainerVisible) {
    set({ explainerVisible });
  },

  setPaused(paused) {
    set({ paused });
  },

  togglePause() {
    set((s) => ({ paused: !s.paused }));
  },

  setAutoPauseAtRouters(autoPauseAtRouters) {
    set({ autoPauseAtRouters });
  },

  /** Put the packet back at the start router, ready to make its first routing decision. */
  resetRun() {
    const { topology, autoPauseAtRouters } = get();
    if (!topology) return;
    set({
      phase: 'pausingAtRouter',
      currentNodeId: topology.startId,
      travel: null,
      edgeProgress: 0,
      pauseRemainingMs: 0,
      visitedPath: [topology.startId],
      elapsedMs: 0,
      hops: 0,
      log: [],
      lastDecision: null,
      paused: autoPauseAtRouters,
    });
    set((s) => pushLog(s, `Packet injected at ${findNode(topology, topology.startId).label} (${findNode(topology, topology.startId).ip})`));
  },

  /** Consult the current protocol's table and commit to the next corridor. */
  proceedFromRouter() {
    const { topology, protocol, currentNodeId } = get();
    if (!topology) return;

    if (currentNodeId === topology.destId) {
      set((s) => ({
        phase: 'arrived',
        ...pushLog(s, `Delivered to ${findNode(topology, topology.destId).label} — ${s.hops} hops, ${Math.round(s.elapsedMs)}ms simulated`),
      }));
      return;
    }

    const table = protocol === 'RIP' ? topology.ripTable : topology.ospfTable;
    const hop = table.nextHop.get(currentNodeId);
    if (!hop) {
      set((s) => ({ phase: 'arrived', ...pushLog(s, 'No route available — packet dropped') }));
      return;
    }

    const fromNode = findNode(topology, currentNodeId);
    const metric = protocol === 'RIP' ? `hop-count ${hop.dist}` : `cost ${hop.dist.toFixed(1)}`;
    const bottleneckNote = hop.edge.tier === 'bottleneck' ? ' — link is congested (5Gb/s)!' : '';

    set((s) => ({
      phase: 'traveling',
      travel: { from: currentNodeId, to: hop.neighbor, edge: hop.edge },
      edgeProgress: 0,
      lastDecision: { protocol, atNode: fromNode, metric, edge: hop.edge },
      ...pushLog(s, `${fromNode.label} (${protocol}): forward via ${hop.edge.gbps}Gb/s link, ${metric}${bottleneckNote}`),
    }));
  },

  /**
   * Advance the simulation by a real-time delta (ms). Called every frame.
   * @param {number} deltaRealMs real (unscaled) milliseconds since last frame
   */
  tick(deltaRealMs) {
    const state = get();
    const { phase, config, speedMultiplier, topology, paused } = state;
    if (!config || !topology || paused) return;
    const scaledDelta = deltaRealMs * speedMultiplier;

    if (phase === 'pausingAtRouter') {
      const remaining = state.pauseRemainingMs - scaledDelta;
      if (remaining <= 0) {
        get().proceedFromRouter();
      } else {
        set({ pauseRemainingMs: remaining });
      }
      return;
    }

    if (phase === 'traveling' && state.travel) {
      const durationMs = edgeTraversalMs(state.travel.edge, config.simulation.baseTraversalMs);
      const progress = state.edgeProgress + scaledDelta / durationMs;
      if (progress >= 1) {
        const arrivedNodeId = state.travel.to;
        const traveledEdgeMs = edgeTraversalMs(state.travel.edge, config.simulation.baseTraversalMs);
        set((s) => ({
          currentNodeId: arrivedNodeId,
          visitedPath: [...s.visitedPath, arrivedNodeId],
          hops: s.hops + 1,
          elapsedMs: s.elapsedMs + traveledEdgeMs,
          edgeProgress: 1,
          phase: 'pausingAtRouter',
          pauseRemainingMs: config.simulation.routerPauseMs,
          paused: s.autoPauseAtRouters,
        }));
      } else {
        set({ edgeProgress: progress });
      }
    }
  },
}));
