# Corridors — a RIP vs OSPF Routing Simulation

Corridors is a browser-based teaching simulation that puts the viewer inside a network packet as it travels down first-person "corridors" between routers, in the style of a 90s tunnel screensaver with a modern high-tech HUD overlaid on top. It's built to make two routing protocols visible and comparable in real time, for classroom use.

## Learning objectives

- **Understand the RIP and OSPF routing protocols** — watch each protocol make a different routing decision on the *same* network, and see the consequence (RIP's blind hop-counting walks straight into a bandwidth bottleneck; OSPF's link-state cost model routes around it).
- **Understand how a router reads a routing address** — every router pauses, reads the packet's destination address, and consults its routing table before forwarding, with that decision narrated on screen.

## Features

- **Two protocols, one network.** Switch between RIP (distance-vector, hop-count only) and OSPF (link-state, Dijkstra cost-based) and re-run the *identical* generated topology to compare the routes chosen, hop counts, and simulated transit time side by side.
- **Guaranteed teaching moment.** The network generator always ensures RIP's fewest-hop path crosses a bandwidth bottleneck while a genuine, faster-overall OSPF alternative exists — so the two protocols visibly disagree, not just theoretically.
- **First-person 3D corridors** (react-three-fiber / Three.js), colour-coded by link speed (100Gb/s, 40Gb/s, 5Gb/s bottleneck), with a toggle between solid opaque walls (calmer, less visually busy) and open wireframe (see the whole structure at once).
- **Live HUD** — routing address, elapsed simulated time, hop counter, current link speed with a congestion warning, and a rolling log of every routing decision made.
- **Teacher-facing explainer panel** — plain-language narration of what each router is doing and why, tailored to the active protocol, that glows and tags itself "paused for explanation" whenever playback is stopped.
- **OSPF forwarding-table overlay** — shows the actual cost comparison between every neighbour at the router the packet is sitting at, with the cheapest option highlighted. (RIP deliberately does *not* get this view, to reinforce that it can't see the whole network.)
- **Overhead network map** — hold `M` to see the full topology from above, with the active protocol's path highlighted and the packet's live position marked.
- **Playback control for classroom pacing** — pause/resume (also `Space`), a simulation speed slider, and an "auto-pause at every router" mode so the sim naturally stops for you to talk before it moves again.
- **Configurable network size** — a settings modal (⚙) lets you slide the number of routers and the minimum hop count live. Push both to their minimum (2 nodes / 1 hop) and there's only one possible route — RIP and OSPF necessarily agree, which is itself a useful edge case to demonstrate.
- **Camera motion toggle** — steady (no camera bob, easier on a shared projector for a full class) or dynamic (a bit of movement, nicer solo).

## Getting started

Requires [Node.js](https://nodejs.org/) 18+.

```bash
npm install
npm run dev
```

Open the printed local URL (Vite's default is `http://localhost:5173`).

Other scripts:

```bash
npm run build    # production build to dist/
npm run preview  # preview the production build locally
npm run lint      # oxlint
```

## Controls

| Input | Action |
|---|---|
| `M` (hold) | Show the overhead network map |
| `Space` | Pause / resume playback |
| Cog icon | Open network settings (node count, minimum hops) |

Everything else (protocol, corridor wall style, camera motion, auto-pause, teacher notes, simulation speed, restart, regenerate network) is available in the on-screen control panel at the bottom of the screen.

## Teaching materials

This section is aimed at the person running the session, not the code. It's written for a Further Education networking class (e.g. NCFE Level 2, BTEC Level 3, or T-Level Level 3 units covering network protocols), but the content stands alone for any introductory networking course.

### Prerequisite knowledge

Students should already be comfortable with:

- What a router is and that a network is made up of routers connected by links
- Basic IP addressing (they don't need subnetting, just "an address identifies a destination")
- The idea that data travels as packets, hop by hop, rather than instantaneously

### Glossary

| Term | Definition as used in this simulation |
|---|---|
| **Hop** | One packet transfer across a single link, from one router to the next. |
| **Routing address** | The destination IP address carried by the packet — what every router reads before deciding where to forward it. |
| **Routing table** | The list a router consults to decide the next hop for a given destination. |
| **RIP** (Routing Information Protocol) | A *distance-vector* protocol. Routers only know the hop-count to a destination, as reported by their neighbours — never the actual speed of a link. |
| **OSPF** (Open Shortest Path First) | A *link-state* protocol. Routers build a full map of the network and its link costs, then calculate the cheapest end-to-end path using Dijkstra's algorithm. |
| **Cost** | OSPF's routing metric. In this simulation it's calculated the way real OSPF does it: a reference bandwidth divided by the link's actual bandwidth, so slower links cost more. |
| **Bottleneck** | A link with much lower bandwidth than its neighbours (5Gb/s here, versus 100Gb/s "backbone" links) — the deliberate trap that exposes the difference between the two protocols. |
| **Convergence** | When every router agrees on the best routes. Briefly touched on here by the fact that RIP and OSPF *converge on the same route* whenever there's genuinely only one path to choose from. |

### Suggested lesson flow (approx. 45–60 minutes)

| Time | Activity | On-screen feature |
|---|---|---|
| 5 min | Recap: what is a router, what is a routing table? Ask students to predict how a router picks a path when there's more than one. | — |
| 10 min | Run a **default network (10 nodes / 4 hops) on RIP**, with Auto-pause on. Read the Explainer panel aloud at each stop; ask "why did it just choose that link?" before revealing the text. | Explainer panel, HUD |
| 5 min | Let it hit the bottleneck. Pause. Ask: *did RIP know that was coming?* Why not? | Congestion warning, Explainer panel |
| 10 min | **Switch to OSPF, restart the same network.** Predict the route before running it. Compare hop count and elapsed time side by side once both have run. | Protocol toggle, HUD elapsed/hops |
| 5 min | Hold `M` to show the overhead map for both protocols in turn — a clean visual of *why* each path was chosen. | Map overlay |
| 5 min | Open the OSPF forwarding table at a router with more than one option. Have students identify the cheapest link manually before the highlight confirms it. | Routing table overlay |
| 5–10 min | Open **Settings** and drag Nodes down to 2 (Min Hops auto-clamps to 1). Run both protocols. Ask: *why are they identical now?* This is the key insight — protocol choice only matters when there's a real choice to make. | Settings modal |
| 5 min | Discussion questions (below) / exit ticket. | — |

### Facilitator talking points

- The simulation *guarantees* a genuine disagreement between the two protocols on any network of reasonable size — this isn't cherry-picked, the generator checks it mathematically before showing you the network. You can trust "New Network" to keep producing a valid teaching example.
- RIP's decision is deliberately made to look "blind" — no forwarding-table overlay is shown for it, matching the real-world limitation that distance-vector protocols only know what their immediate neighbours tell them.
- OSPF's forwarding table is the moment to slow down: point out that a *higher* hop-count route was chosen because its *total cost* was lower. This is the single biggest misconception to correct — "fewer hops" and "faster" are not the same thing.
- The 2-nodes/1-hop case in Settings is worth treating as a proper demonstration, not a throwaway edge case: it isolates the variable. With only one possible path, there is nothing for either protocol's logic to differ over, which is exactly what proves the difference seen earlier *was* down to the algorithm and not some other factor.

### Discussion / comprehension questions

1. Why does RIP choose a path that turns out to be slower overall?
2. What extra information does OSPF have that RIP doesn't?
3. Every router shows a "cost" figure to each neighbour, not just to the destination. What is that cost actually measuring?
4. If a network administrator added a *second* bottleneck link on OSPF's preferred route, what would you expect OSPF to do next time the network is recalculated?
5. Why did RIP and OSPF pick the exact same route when the network was set to 2 nodes?
6. In real life, a hop-count-only protocol like RIP is limited to a maximum of 15 hops before it considers a destination unreachable. Given what you've seen here about how RIP makes decisions, why might that limit exist?

### Extension / stretch tasks

- Sketch (on paper) a five-router network with two possible paths of your own design, one with a bottleneck. Trade with a partner and have them predict the RIP and OSPF routes before checking in the simulator by manually approximating your layout with the node/hop sliders.
- Research one real-world scenario where a network engineer would deliberately prefer OSPF over RIP (or vice versa), and one where the extra complexity of OSPF wouldn't be worth it.
- Investigate what "convergence time" means for RIP versus OSPF in real networks, and why OSPF generally converges faster after a link failure.

### Suggested exit ticket

*In your own words, explain why "fewest hops" and "fastest route" are not always the same thing. Use one example from today's simulation.*

## How the simulation works

### Topology generation ([`src/lib/topology.js`](src/lib/topology.js))

Each network is generated with a deliberate structure: a short "shortcut" path from start to destination that always contains one deliberately slow (bottleneck) link, and a longer "backbone" path made entirely of fast/medium links. The generator retries random layouts until it confirms — by actually running both routing algorithms against the candidate graph — that RIP's fewest-hop route crosses the bottleneck while OSPF's cheapest-cost route avoids it and is faster overall. If the configured node/hop budget is too small to fit two distinct paths (e.g. 2 nodes), it gracefully falls back to a single direct link, where RIP and OSPF are expected to agree.

### Routing logic ([`src/lib/routing.js`](src/lib/routing.js))

- **RIP** is modelled as genuine distance-vector routing: a breadth-first search computes each router's hop-count to the destination, and every router forwards to whichever neighbour reports the fewest hops. It has no concept of link speed.
- **OSPF** is modelled as genuine link-state routing: link cost is calculated the same way real OSPF does it (`reference-bandwidth ÷ link-bandwidth`), and Dijkstra's algorithm finds the cheapest end-to-end path. Every router forwards along that computed shortest path.

### Simulation state ([`src/store/simStore.js`](src/store/simStore.js))

A [Zustand](https://github.com/pmndrs/zustand) store drives the whole simulation as a small state machine (`pausingAtRouter` → `traveling` → `pausingAtRouter` → … → `arrived`), advanced every animation frame from [`PacketCamera.jsx`](src/components/PacketCamera.jsx). Switching protocol resets the run on the same topology so the same network can be compared fairly under both.

## Project structure

```
public/
  .config.json          simulation defaults (timing, node/hop ranges, link speeds, colours)
src/
  lib/
    topology.js          network graph generator
    routing.js            RIP / OSPF algorithms
    explainers.js          teacher-facing narration text
  store/
    simStore.js            zustand store: simulation state machine
  components/
    Scene.jsx                 3D canvas root
    CorridorTube.jsx           one network link, rendered as a corridor
    RouterChamber.jsx          one router, rendered as a junction marker
    PacketCamera.jsx            drives the simulation clock + first-person camera
    HUD.jsx                       stats, ticker, event log
    ExplainerPanel.jsx             teacher narration panel
    RoutingTableOverlay.jsx        OSPF forwarding-table popup
    MapOverlay.jsx                  overhead network map (M key)
    ControlPanel.jsx                 all on-screen controls
    SettingsModal.jsx                  node count / min hops sliders
```

## Configuration

Runtime defaults live in [`public/.config.json`](public/.config.json) — simulation timing, default network size and minimum hops, link-speed tiers and their colours, and the HUD colour palette. The in-app Settings modal overrides `topology.minNodes` / `maxNodes` / `minHops` for the current session; edit the file directly to change the defaults a fresh page load starts with.

## Tech stack

React 19 + Vite, [react-three-fiber](https://github.com/pmndrs/react-three-fiber) / [drei](https://github.com/pmndrs/drei) (Three.js) for the 3D scene, [Zustand](https://github.com/pmndrs/zustand) for state, plain JavaScript throughout.

## License

Released under [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](LICENSE) (CC BY-NC-SA 4.0) — free to share and adapt for non-commercial use, with attribution, under the same license. See [LICENSE](LICENSE) for the summary and a link to the full legal text on the Creative Commons website.
