/**
 * @file explainers.js
 * Generates the teacher-facing explanation text shown alongside the
 * simulation. Tied directly to the two learning objectives: how RIP and
 * OSPF differ in the decision they make, and how a router reads a
 * routing address.
 */

function findNode(topology, id) {
  return topology.nodes.find((n) => n.id === id);
}

/**
 * @param {object} state slice of the sim store needed to describe the current moment
 * @returns {{title: string, body: string} | null}
 */
export function getExplainer(state) {
  const { topology, protocol, phase, travel, currentNodeId, hops, elapsedMs, lastDecision } = state;
  if (!topology) return null;

  const pathsConverge = topology.ripPath.path.join() === topology.ospfPath.path.join();

  if (phase === 'traveling' && travel) {
    const fromNode = findNode(topology, travel.from);
    const toNode = findNode(topology, travel.to);

    if (travel.edge.tier === 'bottleneck') {
      return {
        title: 'Congestion Ahead',
        body: `This link only runs at ${travel.edge.gbps}Gb/s - far slower than the 100Gb/s backbone links elsewhere on this network. Watch the elapsed-time ticker jump while it crosses. ${
          protocol === 'RIP'
            ? 'RIP has no way to see this coming; it only ever counts hops, never speed.'
            : 'OSPF knew this link was expensive and only crosses it if every other path is worse.'
        }`,
      };
    }

    return {
      title: 'In Transit',
      body: `Crossing a ${travel.edge.gbps}Gb/s link from ${fromNode.label} to ${toNode.label}.`,
    };
  }

  if (phase === 'pausingAtRouter') {
    const routerNode = findNode(topology, currentNodeId);

    if (currentNodeId === topology.destId) {
      return {
        title: 'Arriving at the Destination',
        body: `${routerNode.label} reads the packet's address, recognises it as its own, and hands it off - this is the final stop.`,
      };
    }

    const destNode = findNode(topology, topology.destId);
    const addressLine = `${routerNode.label} reads the packet's destination address, ${destNode.ip}, and checks its routing table.`;
    const onlyOneWay = pathsConverge ? ' There is only one link out of here toward the destination, so there is nothing to choose between.' : '';

    if (protocol === 'RIP') {
      return {
        title: `${routerNode.label} — RIP Decision`,
        body: `${addressLine} RIP only knows the hop-count to the destination reported by each neighbour - it cannot see link speed at all. It forwards to whichever neighbour claims the fewest hops${
          lastDecision ? ` (chose ${lastDecision.metric})` : ''
        }.${onlyOneWay}`,
      };
    }

    return {
      title: `${routerNode.label} — OSPF Decision`,
      body: `${addressLine} OSPF has learned the whole network's layout and the cost of every link (cost rises as bandwidth falls). It calculates the cheapest total path with Dijkstra's algorithm${
        lastDecision ? ` (chose ${lastDecision.metric})` : ''
      }${onlyOneWay ? '.' : ' - see the forwarding table alongside.'}${onlyOneWay}`,
    };
  }

  if (phase === 'arrived') {
    if (pathsConverge) {
      return {
        title: 'Packet Delivered',
        body: `${protocol} took ${hops} hops and ${Math.round(elapsedMs)}ms simulated time. With only one possible route on this network, RIP and OSPF make exactly the same choice at every router - open Settings to add more nodes and hops and see them diverge.`,
      };
    }
    const other = protocol === 'RIP' ? 'OSPF' : 'RIP';
    return {
      title: 'Packet Delivered',
      body: `${protocol} took ${hops} hops and ${Math.round(elapsedMs)}ms simulated time on this network. Switch to ${other} to see it take a different route across the very same topology.`,
    };
  }

  return null;
}
