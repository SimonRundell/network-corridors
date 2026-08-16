/**
 * @file routing.js
 * Pure graph algorithms for the corridor simulation: RIP-style
 * distance-vector (hop-count) tables and OSPF-style link-state
 * (Dijkstra cost) tables, both computed relative to a single
 * destination router.
 */

/**
 * Build a bidirectional adjacency list from a node/edge list.
 * @param {Array<{id:string}>} nodes
 * @param {Array<{id:string,a:string,b:string}>} edges
 * @returns {Map<string, Array<{neighbor:string, edge:object}>>}
 */
export function buildAdjacency(nodes, edges) {
  const adj = new Map();
  nodes.forEach((n) => adj.set(n.id, []));
  edges.forEach((e) => {
    adj.get(e.a).push({ neighbor: e.b, edge: e });
    adj.get(e.b).push({ neighbor: e.a, edge: e });
  });
  return adj;
}

/**
 * RIP-style distance-vector table. Every router only knows the hop-count
 * to the destination reported by its neighbours and forwards to whichever
 * neighbour reports the lowest hop-count - it has no idea about link speed.
 * @param {Array<object>} nodes
 * @param {Array<object>} edges
 * @param {string} destId
 * @returns {{dist: Map<string,number>, nextHop: Map<string,{neighbor:string,dist:number,edge:object}>}}
 */
export function computeRipTable(nodes, edges, destId) {
  const adj = buildAdjacency(nodes, edges);
  const dist = new Map(nodes.map((n) => [n.id, Infinity]));
  dist.set(destId, 0);
  const queue = [destId];
  while (queue.length) {
    const current = queue.shift();
    const d = dist.get(current);
    for (const { neighbor } of adj.get(current)) {
      if (dist.get(neighbor) > d + 1) {
        dist.set(neighbor, d + 1);
        queue.push(neighbor);
      }
    }
  }

  const nextHop = new Map();
  nodes.forEach((n) => {
    if (n.id === destId) return;
    let best = null;
    for (const { neighbor, edge } of adj.get(n.id)) {
      const nd = dist.get(neighbor);
      if (nd === Infinity) continue;
      if (!best || nd < best.dist || (nd === best.dist && neighbor < best.neighbor)) {
        best = { neighbor, dist: nd, edge };
      }
    }
    if (best) nextHop.set(n.id, best);
  });
  return { dist, nextHop };
}

/**
 * OSPF-style link-state table. Cost accumulates per link (inversely
 * proportional to bandwidth) and every router forwards along the
 * cheapest end-to-end path, discovered via Dijkstra over the full
 * topology it has learned.
 * @param {Array<object>} nodes
 * @param {Array<object>} edges
 * @param {string} destId
 * @returns {{dist: Map<string,number>, nextHop: Map<string,{neighbor:string,dist:number,edge:object}>}}
 */
export function computeOspfTable(nodes, edges, destId) {
  const adj = buildAdjacency(nodes, edges);
  const dist = new Map(nodes.map((n) => [n.id, Infinity]));
  dist.set(destId, 0);
  const visited = new Set();

  while (visited.size < nodes.length) {
    let current = null;
    let currentDist = Infinity;
    for (const n of nodes) {
      if (!visited.has(n.id) && dist.get(n.id) < currentDist) {
        current = n.id;
        currentDist = dist.get(n.id);
      }
    }
    if (current === null) break;
    visited.add(current);
    for (const { neighbor, edge } of adj.get(current)) {
      const alt = currentDist + edge.cost;
      if (alt < dist.get(neighbor)) dist.set(neighbor, alt);
    }
  }

  const nextHop = new Map();
  nodes.forEach((n) => {
    if (n.id === destId) return;
    let best = null;
    for (const { neighbor, edge } of adj.get(n.id)) {
      const nd = dist.get(neighbor);
      if (nd === Infinity) continue;
      const total = nd + edge.cost;
      if (!best || total < best.total || (total === best.total && neighbor < best.neighbor)) {
        best = { neighbor, total, edge };
      }
    }
    if (best) nextHop.set(n.id, { neighbor: best.neighbor, dist: dist.get(n.id), edge: best.edge });
  });
  return { dist, nextHop };
}

/**
 * Walk a next-hop table from startId to destId.
 * @returns {{path: string[], edges: object[]} | null} null if unreachable or looping.
 */
export function tracePath(nextHopTable, startId, destId) {
  const path = [startId];
  const edges = [];
  let current = startId;
  const guard = new Set();
  while (current !== destId) {
    if (guard.has(current)) return null;
    guard.add(current);
    const hop = nextHopTable.get(current);
    if (!hop) return null;
    edges.push(hop.edge);
    current = hop.neighbor;
    path.push(current);
  }
  return { path, edges };
}

/**
 * Simulated crossing time, in ms, for a single link. Uses a dampened
 * power curve against the 100Gb/s baseline rather than a linear one, so
 * a 20x bandwidth drop still reads as an unmistakable slowdown without
 * literally taking 20x as long to watch.
 * @param {object} edge
 * @param {number} baseTraversalMs time to cross one 100Gb/s-equivalent link
 */
export function edgeTraversalMs(edge, baseTraversalMs) {
  return baseTraversalMs * (100 / edge.gbps) ** 0.7;
}

/**
 * Total simulated traversal time, in ms, for a sequence of edges.
 * @param {object[]} edges
 * @param {number} baseTraversalMs time to cross one 100Gb/s-equivalent link
 */
export function pathTraversalMs(edges, baseTraversalMs) {
  return edges.reduce((sum, e) => sum + edgeTraversalMs(e, baseTraversalMs), 0);
}
