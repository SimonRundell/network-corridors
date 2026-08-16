/**
 * @file topology.js
 * Builds a semi-random router graph for one simulation run. The generator
 * always guarantees that the RIP (hop-count) shortest path from the start
 * router to the destination crosses at least one bottleneck link, while an
 * OSPF (cost-weighted) path exists that is slower in hop-count but faster
 * overall - the core teaching contrast between the two protocols.
 */
import { computeRipTable, computeOspfTable, tracePath, pathTraversalMs, buildAdjacency } from './routing.js';

let idCounter = 0;
function freshId() {
  idCounter += 1;
  return `r${idCounter}`;
}

function randomOctet() {
  return Math.floor(Math.random() * 254) + 1;
}

function randomIp() {
  return `10.${randomOctet()}.${randomOctet()}.${randomOctet()}`;
}

function weightedTier(speedCfg) {
  const bag = [];
  Object.entries(speedCfg).forEach(([tier, def]) => {
    for (let i = 0; i < def.weight; i++) bag.push(tier);
  });
  return bag[Math.floor(Math.random() * bag.length)];
}

function makeNode(label) {
  return { id: freshId(), label, ip: randomIp() };
}

function makeEdge(a, b, tier, speedCfg) {
  const def = speedCfg[tier];
  return { id: `${a}->${b}`, a, b, tier, gbps: def.gbps, cost: def.costMultiplier };
}

/**
 * One candidate graph: a multi-hop "backbone" of fast/medium links plus a
 * shorter "shortcut" that is forced to contain one bottleneck link, with a
 * handful of random decoy links thrown in for visual and routing variety.
 * Node count and the shortcut's minimum length (hence RIP's minimum hop
 * count) are both driven by config so the network can be scaled up.
 */
function buildCandidate(topoCfg, speedCfg) {
  idCounter = 0;
  const nodes = [];
  const edges = [];

  const start = makeNode('S');
  const dest = makeNode('D');
  nodes.push(start, dest);

  const nodeRange = Math.max(0, topoCfg.maxNodes - topoCfg.minNodes);
  const totalNodes = topoCfg.minNodes + Math.floor(Math.random() * (nodeRange + 1));
  const totalIntermediate = Math.max(2, totalNodes - 2);

  // RIP's path (the shortcut) must have at least minHops edges, i.e. minHops-1
  // intermediate nodes. Leave enough of the node budget left over so the
  // backbone (OSPF's detour) can still come out longer than the shortcut.
  const minShortcut = Math.max(0, topoCfg.minHops - 1);
  const maxShortcut = Math.max(minShortcut, Math.floor((totalIntermediate - 2) / 2));
  const shortcutLen = minShortcut + Math.floor(Math.random() * (maxShortcut - minShortcut + 1));
  const backboneLen = Math.max(shortcutLen + 2, totalIntermediate - shortcutLen);

  let prev = start;
  for (let i = 0; i < backboneLen; i++) {
    const node = makeNode(`R${nodes.length - 1}`);
    nodes.push(node);
    const tier = Math.random() < 0.7 ? 'fast' : 'medium';
    edges.push(makeEdge(prev.id, node.id, tier, speedCfg));
    prev = node;
  }
  edges.push(makeEdge(prev.id, dest.id, 'fast', speedCfg));

  const bottleneckIndex = Math.floor(Math.random() * (shortcutLen + 1));
  prev = start;
  for (let i = 0; i < shortcutLen; i++) {
    const node = makeNode(`R${nodes.length - 1}`);
    nodes.push(node);
    const tier = i === bottleneckIndex ? 'bottleneck' : 'fast';
    edges.push(makeEdge(prev.id, node.id, tier, speedCfg));
    prev = node;
  }
  const lastTier = bottleneckIndex === shortcutLen ? 'bottleneck' : 'fast';
  edges.push(makeEdge(prev.id, dest.id, lastTier, speedCfg));

  const extraLinkCount = Math.floor(Math.random() * 3);
  for (let i = 0; i < extraLinkCount; i++) {
    if (Math.random() > topoCfg.extraLinkChance) continue;
    const a = nodes[Math.floor(Math.random() * nodes.length)];
    const b = nodes[Math.floor(Math.random() * nodes.length)];
    if (a.id === b.id) continue;
    if (edges.some((e) => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id))) continue;
    edges.push(makeEdge(a.id, b.id, weightedTier(speedCfg), speedCfg));
  }

  return { nodes, edges, startId: start.id, destId: dest.id };
}

/**
 * A dual-path graph only "teaches the lesson" if RIP and OSPF genuinely
 * disagree: RIP's fewest-hops path must cross a bottleneck, and OSPF's
 * cost-cheapest path must be a different, ultimately faster route. When
 * requireDivergence is false (trivial single-path networks), any valid
 * path of at least minHops edges is accepted - RIP and OSPF are expected
 * to agree because there's nothing else to choose between.
 */
function validate(candidate, cfg, { requireDivergence = true } = {}) {
  const { nodes, edges, startId, destId } = candidate;
  const rip = computeRipTable(nodes, edges, destId);
  const ospf = computeOspfTable(nodes, edges, destId);
  const ripPath = tracePath(rip.nextHop, startId, destId);
  const ospfPath = tracePath(ospf.nextHop, startId, destId);
  if (!ripPath || !ospfPath) return null;

  const minHops = cfg.topology.minHops ?? 1;
  if (ripPath.edges.length < minHops) return null;

  const ripTime = pathTraversalMs(ripPath.edges, cfg.simulation.baseTraversalMs);
  const ospfTime = pathTraversalMs(ospfPath.edges, cfg.simulation.baseTraversalMs);

  if (!requireDivergence) {
    return { ripPath, ospfPath, ripTime, ospfTime, ripTable: rip, ospfTable: ospf };
  }

  const ripHitsBottleneck = ripPath.edges.some((e) => e.tier === 'bottleneck');
  const differentPaths = ripPath.path.join() !== ospfPath.path.join();

  if (ripHitsBottleneck && differentPaths && ospfTime < ripTime) {
    return { ripPath, ospfPath, ripTime, ospfTime, ripTable: rip, ospfTable: ospf };
  }
  return null;
}

/** Deterministic backbone + bottleneck-shortcut structure, no decoys - always validates. */
function buildFallback(topoCfg, speedCfg) {
  idCounter = 0;
  const nodes = [];
  const edges = [];
  const start = makeNode('S');
  const dest = makeNode('D');
  nodes.push(start, dest);

  const minShortcut = Math.max(1, topoCfg.minHops - 1);
  const backboneLen = minShortcut + 2;

  let prev = start;
  for (let i = 0; i < backboneLen; i++) {
    const node = makeNode(`R${nodes.length - 1}`);
    nodes.push(node);
    edges.push(makeEdge(prev.id, node.id, 'fast', speedCfg));
    prev = node;
  }
  edges.push(makeEdge(prev.id, dest.id, 'fast', speedCfg));

  prev = start;
  for (let i = 0; i < minShortcut; i++) {
    const node = makeNode(`R${nodes.length - 1}`);
    nodes.push(node);
    const tier = i === 0 ? 'bottleneck' : 'fast';
    edges.push(makeEdge(prev.id, node.id, tier, speedCfg));
    prev = node;
  }
  edges.push(makeEdge(prev.id, dest.id, 'fast', speedCfg));

  return { nodes, edges, startId: start.id, destId: dest.id };
}

/**
 * A single direct chain from S to D with exactly minHops edges - no
 * branch, no bottleneck. Used when the node/hop budget is too tight to
 * fit a genuine shortcut-plus-detour (e.g. 2 nodes / 1 hop). With only
 * one possible route, RIP and OSPF necessarily compute the same path -
 * a useful teaching moment about when protocol choice stops mattering.
 */
function buildSinglePath(topoCfg, speedCfg) {
  idCounter = 0;
  const nodes = [];
  const edges = [];
  const start = makeNode('S');
  const dest = makeNode('D');
  nodes.push(start, dest);

  const hops = Math.max(1, topoCfg.minHops);
  let prev = start;
  for (let i = 0; i < hops - 1; i++) {
    const node = makeNode(`R${nodes.length - 1}`);
    nodes.push(node);
    edges.push(makeEdge(prev.id, node.id, 'fast', speedCfg));
    prev = node;
  }
  edges.push(makeEdge(prev.id, dest.id, 'fast', speedCfg));

  return { nodes, edges, startId: start.id, destId: dest.id };
}

/**
 * There's only room for a genuine RIP-bottleneck-vs-OSPF-detour design if
 * the node budget can fit a shortcut of the required minimum length AND
 * a strictly longer backbone alongside it.
 */
function isDualPathFeasible(topoCfg) {
  const totalIntermediate = Math.max(0, topoCfg.minNodes - 2);
  const minShortcut = Math.max(0, topoCfg.minHops - 1);
  return totalIntermediate >= 2 * minShortcut + 1;
}

/**
 * Generate a validated topology, retrying random candidates before
 * falling back to the guaranteed deterministic structure. Degrades to a
 * single shared path when the node/hop budget can't support two distinct
 * routes at all.
 * @param {object} cfg full app config (simulation, topology, linkSpeeds)
 */
export function generateTopology(cfg) {
  const topoCfg = cfg.topology;
  const speedCfg = cfg.linkSpeeds;

  if (!isDualPathFeasible(topoCfg)) {
    const candidate = buildSinglePath(topoCfg, speedCfg);
    const result = validate(candidate, cfg, { requireDivergence: false });
    if (result) return { ...candidate, ...result };
    throw new Error('Unable to generate a valid single-path topology');
  }

  for (let attempt = 0; attempt < topoCfg.maxGenerationAttempts; attempt++) {
    const candidate = buildCandidate(topoCfg, speedCfg);
    const result = validate(candidate, cfg);
    if (result) return { ...candidate, ...result };
  }

  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = buildFallback(topoCfg, speedCfg);
    const result = validate(candidate, cfg);
    if (result) return { ...candidate, ...result };
  }

  throw new Error('Unable to generate a valid topology after all attempts');
}

/**
 * Assign 3D corridor positions and 2D map positions to every node, based
 * on its shortest-hop "layer" (distance) from the start router.
 */
export function layoutTopology(topology) {
  const { nodes, edges, startId } = topology;
  const adj = buildAdjacency(nodes, edges);
  const layer = new Map(nodes.map((n) => [n.id, null]));
  layer.set(startId, 0);
  const queue = [startId];
  while (queue.length) {
    const current = queue.shift();
    const d = layer.get(current);
    for (const { neighbor } of adj.get(current)) {
      if (layer.get(neighbor) === null) {
        layer.set(neighbor, d + 1);
        queue.push(neighbor);
      }
    }
  }

  const byLayer = new Map();
  nodes.forEach((n) => {
    const l = layer.get(n.id) ?? 0;
    if (!byLayer.has(l)) byLayer.set(l, []);
    byLayer.get(l).push(n.id);
  });

  const SPACING_X = 26;
  const SPACING_Z = 13;
  const positions = new Map();
  byLayer.forEach((ids, l) => {
    const count = ids.length;
    ids.forEach((id, idx) => {
      const z = (idx - (count - 1) / 2) * SPACING_Z;
      const y = (idx % 2 === 0 ? 1 : -1) * (Math.random() * 1.5);
      positions.set(id, { x: l * SPACING_X, y, z, layer: l });
    });
  });

  const laidOutNodes = nodes.map((n) => ({ ...n, pos: positions.get(n.id) }));
  return { ...topology, nodes: laidOutNodes };
}

/** Generate and lay out a topology in one call. */
export function generateFullTopology(cfg) {
  return layoutTopology(generateTopology(cfg));
}
