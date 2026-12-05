// render.js — every pixel of Starlight Drift II is painted here on one
// canvas: the nebula sky, parallax stars, the glowing heart of Vella,
// nine hand-drawn worlds, the station, the skiff with its engine flame
// and drift trail, scan pulses and discovery bursts. No image assets.
const TAU = Math.PI * 2;

export function makeCamera() {
  return { x: 0, y: 0, zoom: 0.8 };
}

export function drawFrame(ctx, state, width, height, time) {
  const cam = state.camera;
  // Follow the ship, gently.
  const tx = state.ship.x - width / 2 / cam.zoom;
  const ty = state.ship.y - height / 2 / cam.zoom;
  cam.x += (tx - cam.x) * 0.06;
  cam.y += (ty - cam.y) * 0.06;

  drawSky(ctx, state, width, height, time);
  ctx.save();
  // World to screen: screen = (world - cam) * zoom, cam is the world
  // point at the screen's top-left corner.
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawNebulae(ctx, state);
  drawStarVella(ctx, state, time);
  drawRoutes(ctx, state);
  drawSites(ctx, state, time);
  drawStation(ctx, state, time);
  drawScanPulse(ctx, state, time);
  drawParticles(ctx, state);
  drawShipTrail(ctx, state);
  drawShip(ctx, state, time);
  drawBeaconLine(ctx, state);
  ctx.restore();
  drawOffscreenBeacon(ctx, state, width, height);
  drawVignette(ctx, width, height);
}

function drawSky(ctx, state, width, height, time) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#0a1024');
  g.addColorStop(1, '#120a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Parallax starfield: farther layers drift less with the camera.
  // Stars tile across the screen, so none ever pops at an edge.
  const cam = state.camera;
  const wrap = (v, n) => ((v % n) + n) % n;
  for (const star of state.world.stars) {
    const f = 0.2 + star.layer * 0.25;
    const px = wrap(star.x - cam.x * f, width + 200) - 100;
    const py = wrap(star.y - cam.y * f, height + 200) - 100;
    const tw = 0.55 + 0.45 * Math.sin(time * 0.9 + star.twinkle);
    ctx.globalAlpha = tw * (0.5 + star.layer * 0.25);
    ctx.fillStyle = star.warm ? '#ffd9a0' : '#dfe9ff';
    ctx.beginPath();
    ctx.arc(px, py, star.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, state) {
  for (const n of state.world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `rgba(${n.color}, 0.20)`);
    g.addColorStop(0.6, `rgba(${n.color}, 0.08)`);
    g.addColorStop(1, `rgba(${n.color}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, TAU);
    ctx.fill();
  }
}

// Vella, the system's star: a warm glow at the heart of the chart.
function drawStarVella(ctx, state, time) {
  const pulse = 1 + 0.03 * Math.sin(time * 0.7);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 420 * pulse);
  g.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
  g.addColorStop(0.25, 'rgba(255, 170, 80, 0.20)');
  g.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 420 * pulse, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, TAU);
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
}

// Faint dotted routes join the sites of each ring, so the chart reads as
// a map of journeys, not a scatter of dots.
function drawRoutes(ctx, state) {
  ctx.save();
  ctx.strokeStyle = 'rgba(160, 200, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 9]);
  for (let ring = 0; ring < 3; ring++) {
    const sites = state.world.sites.filter((s) => s.ring === ring && !s.deep);
    for (let i = 0; i < sites.length; i++) {
      const a = sites[i];
      const b = sites[(i + 1) % sites.length];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSites(ctx, state, time) {
  for (const site of state.world.sites) {
    drawSite(ctx, site, time, state);
  }
}

function drawSite(ctx, site, time, state) {
  const { x, y, radius: r } = site;
  // Halo for undiscovered sites: a slow breathing ring that says "come here".
  if (!site.discovered) {
    const breathe = 1 + 0.08 * Math.sin(time * 1.6 + site.angle * 3);
    ctx.save();
    ctx.strokeStyle = site.accent;
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 1.6 + site.angle * 3);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(x, y, (r + 16) * breathe, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  // Soft glow behind the world.
  const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.1);
  glow.addColorStop(0, hexA(site.color, 0.35));
  glow.addColorStop(1, hexA(site.color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.1, 0, TAU);
  ctx.fill();

  switch (site.kind) {
    case 'ember': paintEmber(ctx, site, r, time); break;
    case 'glass': paintGlass(ctx, site, r, time); break;
    case 'reef': paintReef(ctx, site, r, time); break;
    case 'ruin': paintRuin(ctx, site, r, time); break;
    case 'frost': paintFrost(ctx, site, r, time); break;
    case 'derelict': paintDerelict(ctx, site, r, time); break;
    case 'lantern': paintLantern(ctx, site, r, time); break;
    case 'dark': paintDark(ctx, site, r, time); break;
    case 'giant': paintGiant(ctx, site, r, time); break;
    default: paintPlanet(ctx, site, r, time); break;
  }
  ctx.restore();

  // Name label under every world, and a small mark once it is charted.
  ctx.save();
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = site.discovered ? '#e8f2ff' : 'rgba(232, 242, 255, 0.75)';
  ctx.fillText(site.discovered ? `✓ ${site.name}` : site.name, x, y + r + 26);
  if (site.deep && site.expiresSol !== null) {
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = '#fda4af';
    ctx.fillText(`FADES IN ${Math.max(0, Math.ceil(site.expiresSol - state.sol))} SOL`, x, y + r + 44);
  }
  ctx.restore();
}

function paintEmber(ctx, site, r, time) {
  disc(ctx, r, '#7a2d12', '#ff7a3c');
  // Lava cracks that slowly crawl.
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 190, 90, 0.9)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    const a = site.angle + i * 1.7 + time * 0.05;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.35 + i * 0.14), a, a + 1.1);
    ctx.stroke();
  }
  ctx.restore();
  crater(ctx, -r * 0.3, r * 0.2, r * 0.22, 'rgba(60, 16, 4, 0.5)');
  crater(ctx, r * 0.35, -r * 0.3, r * 0.16, 'rgba(60, 16, 4, 0.45)');
}

function paintGlass(ctx, site, r, time) {
  disc(ctx, r, '#0e7490', '#39c6d6');
  // Glass-sea glints that sweep across the disc.
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 3;
  const sweep = ((time * 0.25 + site.angle) % 1) * r * 1.6 - r * 0.8;
  ctx.beginPath();
  ctx.arc(sweep, -r * 0.2, r * 0.5, -0.6, 0.9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(165, 243, 255, 0.6)';
  ctx.beginPath();
  ctx.arc(-r * 0.2, r * 0.3, r * 0.62, 2.4, 3.6);
  ctx.stroke();
  ctx.restore();
}

function paintReef(ctx, site, r, time) {
  // A reef is a cluster of rocks, not one disc.
  const rocks = [
    [0, 0, 0.55], [-0.55, 0.25, 0.4], [0.5, -0.35, 0.42],
    [0.25, 0.5, 0.34], [-0.3, -0.5, 0.3], [0.65, 0.35, 0.26],
  ];
  for (const [dx, dy, k] of rocks) {
    ctx.save();
    ctx.translate(dx * r, dy * r);
    disc(ctx, r * k, '#57534e', '#b08954');
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = '#ffd28a';
  ctx.beginPath();
  ctx.arc(-r * 0.55, r * 0.25, 3, 0, TAU);
  ctx.arc(r * 0.5, -r * 0.35, 2.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paintRuin(ctx, site, r, time) {
  disc(ctx, r, '#4c1d95', '#a78bfa');
  // The Hollow Choir's arches, standing silent over a violet world.
  ctx.save();
  ctx.strokeStyle = '#ddd0ff';
  ctx.lineWidth = 4;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(i * r * 0.42, r * 0.1, r * 0.34, Math.PI, 0);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(221, 208, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(0, -r * 0.25, 4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paintFrost(ctx, site, r, time) {
  disc(ctx, r, '#93c5fd', '#eaf6ff');
  // Crystal spikes of the frost gardens.
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  for (let i = 0; i < 5; i++) {
    const a = site.angle + i * 1.35;
    const bx = Math.cos(a) * r * 0.55;
    const by = Math.sin(a) * r * 0.55;
    ctx.beginPath();
    ctx.moveTo(bx - 5, by + 8);
    ctx.lineTo(bx, by - 16);
    ctx.lineTo(bx + 5, by + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  crater(ctx, r * 0.3, r * 0.35, r * 0.2, 'rgba(147, 197, 253, 0.5)');
}

function paintDerelict(ctx, site, r, time) {
  disc(ctx, r, '#78350f', '#f5b942');
  // The Long Relay: an angular hull, panels and a blinking beacon.
  ctx.save();
  ctx.fillStyle = '#92400e';
  ctx.fillRect(-r * 0.55, -r * 0.18, r * 1.1, r * 0.36);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(-r * 0.3, -r * 0.5, r * 0.6, r * 0.2);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  ctx.strokeRect(-r * 0.55, -r * 0.18, r * 1.1, r * 0.36);
  const blink = 0.4 + 0.6 * (Math.sin(time * 3 + site.angle) > 0 ? 1 : 0.15);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(r * 0.55, -r * 0.18, 5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paintLantern(ctx, site, r, time) {
  disc(ctx, r, '#b45309', '#ffd76a');
  // The Far Lantern shines: long rays that turn slowly.
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 243, 196, 0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = time * 0.15 + (i * TAU) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
    ctx.lineTo(Math.cos(a) * r * 1.45, Math.sin(a) * r * 1.45);
    ctx.stroke();
  }
  ctx.restore();
  crater(ctx, -r * 0.25, r * 0.3, r * 0.18, 'rgba(180, 83, 9, 0.4)');
}

function paintDark(ctx, site, r, time) {
  disc(ctx, r, '#1e1b4b', '#7c5cff');
  // Marrow Deep's warm heart shows through the cracks.
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const a = site.angle + i * 2.1;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.3 + i * 0.18), a, a + 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(251, 191, 36, 0.75)';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paintGiant(ctx, site, r, time) {
  // Sable Drift: a banded ice giant with a thin bright ring.
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.clip();
  const bands = ['#0f766e', '#2dd4bf', '#134e4a', '#5eead4', '#0d9488'];
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(-r, -r + (i * 2 * r) / bands.length, 2 * r, (2 * r) / bands.length);
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(153, 246, 228, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.5, r * 0.34, -0.35, 0, TAU);
  ctx.stroke();
  ctx.restore();
  discRim(ctx, r);
}

function paintPlanet(ctx, site, r) {
  disc(ctx, r, '#334155', site.color);
}

// A shaded disc: base colour, darker limb, light from the upper left.
function disc(ctx, r, dark, light) {
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, light);
  g.addColorStop(0.7, mixHex(dark, light, 0.45));
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  discRim(ctx, r);
}

function discRim(ctx, r) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
}

function crater(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// Harborlight Station: a ringed hub at the heart of the chart.
function drawStation(ctx, state, time) {
  const s = state.world.station;
  ctx.save();
  ctx.translate(s.x, s.y);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, s.radius * 2.4);
  glow.addColorStop(0, 'rgba(125, 211, 252, 0.30)');
  glow.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius * 2.4, 0, TAU);
  ctx.fill();

  // Slow-turning ring.
  ctx.save();
  ctx.rotate(time * 0.12);
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#0ea5e9';
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * s.radius, Math.sin(a) * s.radius, 6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(0, 0, s.radius * 0.45, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#0369a1';
  ctx.beginPath();
  ctx.arc(0, 0, s.radius * 0.28, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('⌂ HARBORLIGHT STATION', s.x, s.y + s.radius + 26);
  ctx.restore();
}

// The scan answers: expanding rings from the site, and a beam from the ship.
function drawScanPulse(ctx, state, time) {
  const scan = state.scan;
  if (!scan) return;
  const p = Math.min(1, scan.t / scan.duration);
  const site = scan.site;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const pr = ((p * 3 + i) % 3) / 3;
    ctx.globalAlpha = (1 - pr) * 0.8;
    ctx.strokeStyle = site.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + pr * 260, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  ctx.lineTo(site.x, site.y);
  ctx.stroke();
  ctx.restore();

  // Progress arc around the site while the scan runs.
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 10, -Math.PI / 2, -Math.PI / 2 + p * TAU);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life + 0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawShipTrail(ctx, state) {
  const trail = state.ship.trail;
  if (trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    ctx.globalAlpha = b.life * 0.45;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1 + b.life * 2.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

// The skiff Firefly: a dart with swept wings, a lit cockpit and a flame
// you can see when she burns — the flame flickers, the drift shows.
function drawShip(ctx, state, time) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  if (ship.thrusting) {
    const flick = 0.8 + 0.25 * Math.sin(time * 40) + 0.12 * Math.sin(time * 97);
    const flame = ctx.createLinearGradient(-14, 0, -14 - 34 * flick, 0);
    flame.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
    flame.addColorStop(0.4, 'rgba(255, 150, 60, 0.85)');
    flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - 34 * flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Hull.
  const hull = ctx.createLinearGradient(-16, 0, 22, 0);
  hull.addColorStop(0, '#475569');
  hull.addColorStop(0.6, '#cbd5e1');
  hull.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-10, -7);
  ctx.lineTo(-16, -16);
  ctx.lineTo(-12, -4);
  ctx.lineTo(-16, 0);
  ctx.lineTo(-12, 4);
  ctx.lineTo(-16, 16);
  ctx.lineTo(-10, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Cockpit and engine glow.
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(8, 0, 3.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = ship.thrusting ? '#fde68a' : '#64748b';
  ctx.beginPath();
  ctx.arc(-14, 0, 2.5, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Rescue tug: a soft ring closing in while the tow runs.
  if (ship.rescuing) {
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 46 + 8 * Math.sin(time * 4), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

// A line from the ship to its navigation beacon, with the distance.
function drawBeaconLine(ctx, state) {
  if (!state.beacon) return;
  const site = state.world.sites.find((s) => s.id === state.beacon);
  if (!site) return;
  const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 7]);
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  ctx.lineTo(site.x, site.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.fillText(`${site.name} — ${Math.round(d)}u`, (state.ship.x + site.x) / 2, (state.ship.y + site.y) / 2 - 10);
  ctx.restore();
}

// When the beacon target is off-screen, an arrow at the edge points to it.
function drawOffscreenBeacon(ctx, state, width, height) {
  if (!state.beacon) return;
  const site = state.world.sites.find((s) => s.id === state.beacon);
  if (!site) return;
  const cam = state.camera;
  const sx = (site.x - cam.x) * cam.zoom;
  const sy = (site.y - cam.y) * cam.zoom;
  if (sx > 40 && sx < width - 40 && sy > 40 && sy < height - 40) return;
  const cx = Math.max(30, Math.min(width - 30, sx));
  const cy = Math.max(30, Math.min(height - 30, sy));
  const angle = Math.atan2(sy - cy, sx - cx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.fillText(site.name, cx, cy + 26);
  ctx.restore();
}

function drawVignette(ctx, width, height) {
  const g = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.45, width / 2, height / 2, Math.max(width, height) * 0.75);
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, 'rgba(2, 4, 12, 0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

// --- small colour helpers -------------------------------------------------

function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const m = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${m[0]}, ${m[1]}, ${m[2]})`;
}
