/**
 * @file RoutingTableOverlay.jsx
 * OSPF-only overlay shown while a router is "thinking": lists every
 * neighbour link, its cost, and the resulting total cost to the
 * destination, with the shortest route highlighted - this is the
 * link-state visibility RIP deliberately does not get.
 */
import { useSimStore } from '../store/simStore.js';

export default function RoutingTableOverlay() {
  const topology = useSimStore((s) => s.topology);
  const protocol = useSimStore((s) => s.protocol);
  const phase = useSimStore((s) => s.phase);
  const currentNodeId = useSimStore((s) => s.currentNodeId);

  if (!topology || protocol !== 'OSPF' || phase !== 'pausingAtRouter') return null;
  if (currentNodeId === topology.destId) return null;

  const node = topology.nodes.find((n) => n.id === currentNodeId);
  const hop = topology.ospfTable.nextHop.get(currentNodeId);
  const chosenNeighbor = hop?.neighbor;

  const rows = topology.edges
    .filter((e) => e.a === currentNodeId || e.b === currentNodeId)
    .map((e) => {
      const neighborId = e.a === currentNodeId ? e.b : e.a;
      const neighborNode = topology.nodes.find((n) => n.id === neighborId);
      const downstream = topology.ospfTable.dist.get(neighborId);
      const total = downstream === Infinity ? Infinity : downstream + e.cost;
      return { neighborId, neighborNode, edge: e, total };
    })
    .sort((a, b) => a.total - b.total);

  return (
    <div className="routing-table-overlay">
      <div className="routing-table-title">
        OSPF Forwarding Table — {node.label} ({node.ip})
      </div>
      <table className="routing-table">
        <thead>
          <tr>
            <th>Next Hop</th>
            <th>Link</th>
            <th>Cost</th>
            <th>Total Cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.neighborId} className={r.neighborId === chosenNeighbor ? 'routing-table-chosen' : ''}>
              <td>
                {r.neighborNode.label} · {r.neighborNode.ip}
              </td>
              <td>{r.edge.gbps} Gb/s</td>
              <td>{r.edge.cost.toFixed(1)}</td>
              <td>{r.total === Infinity ? '∞' : r.total.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
