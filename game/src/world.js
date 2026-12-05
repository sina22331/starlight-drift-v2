// world.js — the Lantern Belt: the star chart, its nine sites, the nebulae
// and starfield, and the deep-space signals that appear once the chart is
// complete. Sites are hand-placed, so the map reads the same every flight.
import { mulberry32, pick, range } from './rng.js';

// The world is 5200 by 3600 units; Harborlight Station sits at its heart.
export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3600;
export const STATION = { x: 0, y: 0 };

// Rings of the chart, near to far. Distance from the station is the fuel
// decision: near sites are cheap hops, far sites are expeditions.
export const RINGS = [
  { name: 'Near Ring', radius: 720 },
  { name: 'Mid Ring', radius: 1450 },
  { name: 'Far Ring', radius: 2250 },
];

const SITE_DEFS = [
  // Near Ring
  { id: 'emberfall', name: 'Emberfall', kind: 'ember', ring: 0, angle: -0.5, radius: 64, color: '#ff7a3c', accent: '#ffb347', ore: 12, data: 6, credits: 6, blurb: 'Lava rivers run with copper ore beneath a rust-red sky.' },
  { id: 'tideglass', name: 'Tideglass', kind: 'glass', ring: 0, angle: 1.9, radius: 58, color: '#39c6d6', accent: '#a5f3ff', ore: 0, data: 10, credits: 8, blurb: 'A world of glass seas that ring like bells when the tide turns.' },
  { id: 'cinder-reef', name: 'Cinder Reef', kind: 'reef', ring: 0, angle: 3.6, radius: 52, color: '#b08954', accent: '#ffd28a', ore: 8, data: 4, credits: 4, mineable: true, blurb: 'A drifting reef of broken hulls and raw ore, open for mining.' },
  // Mid Ring
  { id: 'hollow-choir', name: 'Hollow Choir', kind: 'ruin', ring: 1, angle: 0.4, radius: 60, color: '#a78bfa', accent: '#ddd0ff', ore: 0, data: 8, credits: 10, relic: 1, blurb: 'Silent arches hum a single low note. Something old sang here.' },
  { id: 'pale-garden', name: 'Pale Garden', kind: 'frost', ring: 1, angle: 2.4, radius: 62, color: '#cfe8ff', accent: '#ffffff', ore: 0, data: 12, credits: 10, blurb: 'Frost gardens bloom under a pale sun; every petal holds a record.' },
  { id: 'long-relay', name: 'Long Relay', kind: 'derelict', ring: 1, angle: 4.4, radius: 48, color: '#f5b942', accent: '#ffe9a8', ore: 4, data: 8, credits: 14, relic: 1, blurb: 'A derelict relay, its beacon still blinking its last message.' },
  // Far Ring
  { id: 'far-lantern', name: 'The Far Lantern', kind: 'lantern', ring: 2, angle: 1.1, radius: 70, color: '#ffd76a', accent: '#fff3c4', ore: 0, data: 16, credits: 20, blurb: 'The brightest beacon in the Belt, lit for ships that never came home.' },
  { id: 'marrow-deep', name: 'Marrow Deep', kind: 'dark', ring: 2, angle: 2.9, radius: 66, color: '#7c5cff', accent: '#c4b5fd', ore: 0, data: 14, credits: 12, relic: 1, blurb: 'A dark world with a warm heart; its core glows through the cracks.' },
  { id: 'sable-drift', name: 'Sable Drift', kind: 'giant', ring: 2, angle: 5.0, radius: 74, color: '#2dd4bf', accent: '#99f6e4', ore: 10, data: 10, credits: 10, blurb: 'An ice giant striped teal and black, shepherding a thin bright ring.' },
];

// Names for deep-space signals, dealt in order so the endless map keeps
// feeling named rather than numbered.
const DEEP_NAMES = [
  'Quiet Anchorage', 'Wreck of the Meridian', 'The Pale Signal', 'Choir of Dust',
  'Lantern Nine', 'The Cold Garden', 'Hollow Star', 'Drift Chapel',
  'The Long Silence', 'Ember Shrine', 'Glasshouse Reef', 'The Last Beacon',
];
const DEEP_KINDS = ['planet', 'ruin', 'reef', 'giant'];

export function buildWorld() {
  const sites = SITE_DEFS.map((def) => {
    const ring = RINGS[def.ring];
    const x = Math.cos(def.angle) * ring.radius;
    const y = Math.sin(def.angle) * ring.radius;
    return {
      ...def,
      x, y,
      discovered: false,
      mined: 0,
      deep: false,
      expiresSol: null,
    };
  });

  // Soft nebula clouds that tint whole regions of the map.
  const nebulae = [
    { x: -1400, y: -900, r: 1300, color: '45, 120, 160' },
    { x: 1500, y: 1100, r: 1500, color: '110, 70, 160' },
    { x: 400, y: -1400, r: 1100, color: '170, 100, 40' },
    { x: -300, y: 1500, r: 1200, color: '40, 140, 120' },
  ];

  // Three parallax star layers, denser near the middle of the map.
  const rng = mulberry32(20261204);
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 260 - layer * 70;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: range(rng, -WORLD_WIDTH / 2, WORLD_WIDTH / 2),
        y: range(rng, -WORLD_HEIGHT / 2, WORLD_HEIGHT / 2),
        layer,
        size: range(rng, 0.6, 1.4 + (2 - layer) * 0.5),
        twinkle: range(rng, 0, Math.PI * 2),
        warm: rng() < 0.25,
      });
    }
  }

  return {
    sites,
    nebulae,
    stars,
    deep: false,
    deepSignals: [],
    deepIndex: 0,
    station: { ...STATION, radius: 54 },
  };
}

export function chartProgress(world) {
  const charted = world.sites.filter((s) => !s.deep);
  const found = charted.filter((s) => s.discovered).length;
  return { found, total: charted.length, done: found === charted.length };
}

// Spawn one deep-space signal far from the station. It fades after six SOL,
// so the pilot must choose: chase it now, or let it go.
export function spawnDeepSignal(world, nowSol) {
  const rng = mulberry32(9000 + world.deepIndex * 7919);
  const name = DEEP_NAMES[world.deepIndex % DEEP_NAMES.length];
  const angle = rng() * Math.PI * 2;
  const dist = range(rng, 2600, 3400);
  const kind = pick(rng, DEEP_KINDS);
  const palette = pick(rng, [
    ['#f472b6', '#fbcfe8'], ['#60a5fa', '#bfdbfe'], ['#fbbf24', '#fde68a'],
    ['#34d399', '#a7f3d0'], ['#c084fc', '#e9d5ff'], ['#fb7185', '#fecdd3'],
  ]);
  const signal = {
    id: `deep-${world.deepIndex}`,
    name,
    kind,
    ring: 3,
    angle,
    radius: range(rng, 46, 72),
    color: palette[0],
    accent: palette[1],
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    discovered: false,
    mined: 0,
    deep: true,
    expiresSol: nowSol + 6,
    ore: kind === 'reef' ? 10 : 4,
    data: 20,
    credits: 25,
    relic: kind === 'ruin' ? 1 : 0,
    mineable: kind === 'reef',
    blurb: `A deep signal, ${name.toLowerCase()}, answering from beyond the chart.`,
  };
  world.deepIndex++;
  world.deepSignals.push(signal);
  world.sites.push(signal);
  return signal;
}

// Remove signals whose SOL has passed; returns the ones that faded.
export function pruneDeepSignals(world, nowSol) {
  const faded = [];
  world.sites = world.sites.filter((site) => {
    if (site.deep && !site.discovered && site.expiresSol !== null && nowSol >= site.expiresSol) {
      faded.push(site);
      return false;
    }
    return true;
  });
  world.deepSignals = world.deepSignals.filter((s) => world.sites.includes(s));
  return faded;
}
