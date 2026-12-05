// shots.js — deterministic scenes for the screenshots, chosen with
// ?shot=cover|scan|dock|deep. Each one stages a real mid-game moment:
// the ship, the HUD, the log and the contracts are all live state, so
// the screenshot is a render of the game itself, never a mock-up.
import { spawnDeepSignal } from './world.js';

function siteById(state, id) {
  return state.world.sites.find((s) => s.id === id);
}

function discover(state, id) {
  const site = siteById(state, id);
  if (site) site.discovered = true;
}

function logAs(state, sol, text) {
  state.log.unshift({ sol, text });
}

// Start the camera on its settled target so the staged frame is the one
// the screenshot takes: otherwise the camera is still lerping in from
// (0, 0) when the driver shoots 900 ms after load.
function snapCamera(state) {
  state.camera.x = state.ship.x - window.innerWidth / 2 / state.camera.zoom;
  state.camera.y = state.ship.y - window.innerHeight / 2 / state.camera.zoom;
}

export function applyShotScene(state, name) {
  state.shot = name;
  state.mode = 'playing';
  state.ui.hideTitle();
  state.audio.start();

  if (name === 'cover') {
    // Busy mid-game: four worlds charted, the skiff burning toward
    // Emberfall with the station and Tideglass in the same frame.
    // Framing (1280x800, zoom 0.45): the ship sits ~300u from the
    // station, so Emberfall, Tideglass, Cinder Reef, the station and
    // the skiff all land in the gap between the panels (x 270-990,
    // y 20-600) — no world behind the chart, log or contract panels.
    discover(state, 'emberfall');
    discover(state, 'tideglass');
    discover(state, 'cinder-reef');
    discover(state, 'hollow-choir');
    // Centred between Emberfall, Tideglass, Cinder Reef and the station,
    // so the cover shows four worlds and the hub in one frame.
    // The skiff starts below-left of the station: its burn toward
    // Emberfall passes ~250u from the station, so the ship never enters
    // the 170u dock radius during the shot and no "DOCK AT HARBORLIGHT"
    // hint pops up over Tideglass.
    state.ship.x = -60;
    state.ship.y = 300;
    state.ship.fuel = 68;
    state.resources.ore = 14;
    state.resources.relics = 1;
    state.resources.data = 32;
    state.resources.credits = 86;
    state.elapsed = (3.2 - 1) * 90;
    state.sol = 3.2;
    const target = siteById(state, 'emberfall');
    state.ship.angle = Math.atan2(target.y - state.ship.y, target.x - state.ship.x);
    state.shotAutoThrust = state.ship.angle;
    state.camera.zoom = 0.45;
    snapCamera(state);
    state.beacon = 'emberfall';
    logAs(state, 3.2, '✦ Hollow Choir — Silent arches hum a single low note.');
    logAs(state, 3.1, '  Survey haul: +0 ore, +8 data, +10 CR, +1 relic');
    logAs(state, 2.6, '✦ Tideglass — A world of glass seas that ring like bells.');
    logAs(state, 2.5, '  Survey haul: +0 ore, +10 data, +8 CR');
    logAs(state, 1.8, '✦ Emberfall — Lava rivers run with copper ore.');
    logAs(state, 1.8, '  Survey haul: +12 ore, +6 data, +6 CR');
    logAs(state, 1.0, 'Firefly away from Harborlight. The Belt is open.');
    state.contracts.list[0].progress = 2;
    state.contracts.list[1].progress = 1;
    state.contracts.list[2].progress = 0;
    return;
  }

  if (name === 'scan') {
    // The scan answers: pulse rings halfway out from the Hollow Choir.
    discover(state, 'emberfall');
    discover(state, 'tideglass');
    const choir = siteById(state, 'hollow-choir');
    state.ship.x = choir.x - 150;
    state.ship.y = choir.y + 90;
    state.ship.angle = Math.atan2(choir.y - state.ship.y, choir.x - state.ship.x);
    state.ship.fuel = 54;
    state.resources.ore = 8;
    state.resources.relics = 0;
    state.resources.data = 18;
    state.resources.credits = 40;
    state.elapsed = (2.1 - 1) * 90;
    state.sol = 2.1;
    state.scan = { site: choir, t: 0.7, duration: 1.4, paused: true };
    state.beacon = 'hollow-choir';
    logAs(state, 2.1, 'Scanning Hollow Choir…');
    logAs(state, 1.6, '✦ Tideglass — A world of glass seas that ring like bells.');
    logAs(state, 1.2, '✦ Emberfall — Lava rivers run with copper ore.');
    logAs(state, 1.0, 'Firefly away from Harborlight. The Belt is open.');
    state.contracts.list[0].progress = 2;
    return;
  }

  if (name === 'dock') {
    // Berthed at Harborlight with a full hold and the upgrade panel open.
    // Framing (1280x800, zoom 0.5): the dock panel is staged off-centre
    // (left, slightly low) so the station ring and the skiff stay visible
    // in the empty space to its right, and Emberfall clears the resources
    // panel. Screenshot staging only; the CSS default is untouched.
    discover(state, 'emberfall');
    discover(state, 'tideglass');
    discover(state, 'cinder-reef');
    discover(state, 'hollow-choir');
    discover(state, 'pale-garden');
    discover(state, 'long-relay');
    state.ship.x = -40;
    state.ship.y = 120;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.fuel = 22;
    state.resources.ore = 26;
    state.resources.relics = 2;
    state.resources.data = 44;
    state.resources.credits = 120;
    state.elapsed = (4.6 - 1) * 90;
    state.sol = 4.6;
    state.camera.zoom = 0.5;
    snapCamera(state);
    state.docked = true;
    state.ui.showDock();
    const dockPanel = document.getElementById('dockPanel');
    dockPanel.style.left = '24px';
    dockPanel.style.top = '56%';
    dockPanel.style.transform = 'translateY(-50%)';
    state.ui.refreshDock(state);
    logAs(state, 4.6, 'Docked at Harborlight Station. The crew waves you in.');
    logAs(state, 4.4, '✦ Long Relay — A derelict relay, its beacon still blinking.');
    logAs(state, 4.0, 'Sold 12 ore at Harborlight — +24 CR.');
    logAs(state, 3.5, '✦ Pale Garden — Frost gardens bloom under a pale sun.');
    logAs(state, 3.1, 'Mined +4 ore from Cinder Reef (hold 18 total from this reef).');
    state.contracts.list[0].progress = 2;
    state.contracts.list[1].progress = 1;
    return;
  }

  if (name === 'deep') {
    // Endless mode: the chart complete, two deep signals answering far out.
    // The pair sits ~3000u apart on a diagonal, so at zoom 0.5 they would
    // be ~1500px apart — wider than the 1280x800 frame. Zoom 0.20 frames
    // both signals plus the ship and the beacon line, with the charted
    // ring (station, Tideglass, Hollow Choir, Far Lantern) filling what
    // was empty black. The ship sits left/below their midpoint so both
    // signals land in the gap between the panels.
    for (const site of state.world.sites) site.discovered = true;
    state.world.deep = true;
    state.elapsed = (12.4 - 1) * 90;
    state.sol = 12.4;
    const first = spawnDeepSignal(state.world, state.sol);
    const second = spawnDeepSignal(state.world, state.sol);
    // Short names: the full names truncate in the chart list
    // ("Quiet Ancho…", "Wreck of th…") — the panel is too narrow for them.
    first.name = 'Quiet Anchor';
    second.name = 'Meridian';
    state.ship.x = first.x - 1650;
    state.ship.y = first.y + 1400;
    state.ship.angle = Math.atan2(first.y - state.ship.y, first.x - state.ship.x);
    state.shotAutoThrust = state.ship.angle;
    state.ship.fuel = 71;
    state.resources.ore = 30;
    state.resources.relics = 3;
    state.resources.data = 96;
    state.resources.credits = 210;
    state.beacon = first.id;
    state.camera.zoom = 0.20;
    snapCamera(state);
    logAs(state, 12.4, `Deep signal: ${first.name} answers from beyond the chart.`);
    logAs(state, 12.1, `Deep signal: ${second.name} answers from beyond the chart.`);
    logAs(state, 11.8, '✦ The Far Lantern — The brightest beacon in the Belt.');
    logAs(state, 11.2, 'Chart complete — all nine sites of the Lantern Belt.');
    logAs(state, 10.6, 'Harborlight refuelled the Firefly for the long haul out.');
    state.contracts.list[0].progress = 2;
    state.contracts.list[1].progress = 1;
    state.contracts.list[2].progress = 0;
    return;
  }
}
