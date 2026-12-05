// main.js — Starlight Drift II: bootstrap, game state and the loop.
// The skiff Firefly surveys the Lantern Belt: nine worlds in three rings,
// contracts from the Harborlight board, upgrades at the station, and,
// once the chart is complete, endless deep space where new signals keep
// answering. Fuel is a decision, never a punishment.
import { buildWorld, spawnDeepSignal, pruneDeepSignals } from './world.js';
import { makeShip, stepShip, maybeStartRescue, settleRescueFee, maxFuelFor } from './ship.js';
import { beginScan, completeScan } from './scan.js';
import { makeContracts } from './contracts.js';
import { makeAudio } from './audio.js';
import { makeCamera, drawFrame } from './render.js';
import { makeUI } from './ui.js';
import { makeInput } from './input.js';
import { applyShotScene } from './shots.js';

const SOL_SECONDS = 90;
const DOCK_RANGE = 170;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  canvas.width = Math.max(800, window.innerWidth);
  canvas.height = Math.max(500, window.innerHeight);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const state = {
  mode: 'title',
  elapsed: 0,
  sol: 1,
  ship: makeShip(),
  world: buildWorld(),
  resources: { ore: 0, relics: 0, data: 0, credits: 30 },
  log: [],
  contracts: null,
  upgrades: { engine: 0, tank: 0, scanner: 0 },
  scan: null,
  mineCooldown: 0,
  beacon: null,
  docked: false,
  particles: [],
  camera: makeCamera(),
  audio: makeAudio(),
  ui: null,
  stats: { scans: 0, mined: 0, deepScans: 0, farthest: 0 },
  shot: null,
  shotAutoThrust: null,
  lastPruneSol: 1,
};
state.contracts = makeContracts();
state.ui = makeUI();

state.addLog = (text) => {
  const entry = { sol: state.sol, text };
  state.log.unshift(entry);
  if (state.log.length > 30) state.log.pop();
  state.ui.addLogEntry(entry);
};

state.banner = (title, sub) => {
  state.ui.showBanner(title, sub);
};

function spawnBurst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 90;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 1,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

function nearStation() {
  return Math.hypot(state.ship.x, state.ship.y) < DOCK_RANGE;
}

function enterDeepSpace() {
  if (state.world.deep) return;
  const charted = state.world.sites.filter((s) => !s.deep);
  if (charted.some((s) => !s.discovered)) return;
  state.world.deep = true;
  const first = spawnDeepSignal(state.world, state.sol);
  const second = spawnDeepSignal(state.world, state.sol);
  state.addLog(`Deep space opens. ${first.name} and ${second.name} answer — each fades in 6 SOL.`);
  state.banner('DEEP SPACE', 'New signals keep answering, further and further out.');
  state.audio.complete();
  state.ui.hideDeepButton();
  state.ui.refreshChart(state);
}

function dock() {
  if (!nearStation() || state.docked) return;
  state.docked = true;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.thrusting = false;
  state.audio.dock();
  state.addLog('Docked at Harborlight Station. The crew waves you in.');
  state.ui.showDock();
  state.ui.refreshDock(state);
}

function undock() {
  if (!state.docked) return;
  state.docked = false;
  state.ui.hideDock();
  state.addLog('Undocked. Firefly is away.');
}

function refuel() {
  const missing = Math.ceil(state.ship.maxFuel - state.ship.fuel);
  if (missing <= 0) return;
  const cost = Math.ceil(missing * 0.4);
  if (state.resources.credits < cost) return;
  state.resources.credits -= cost;
  state.ship.fuel = state.ship.maxFuel;
  state.audio.buy();
  state.addLog(`Refuelled to full — ${cost} CR.`);
  state.ui.refreshDock(state);
  state.ui.refreshResources(state);
}

function sellOre() {
  if (state.resources.ore <= 0) return;
  const gain = state.resources.ore * 2;
  state.resources.credits += gain;
  state.addLog(`Sold ${state.resources.ore} ore at Harborlight — +${gain} CR.`);
  state.resources.ore = 0;
  state.audio.buy();
  state.ui.refreshDock(state);
  state.ui.refreshResources(state);
}

function buyUpgrade(kind) {
  const level = state.upgrades[kind];
  if (level >= 3) return;
  const price = 40 + level * 30;
  if (state.resources.credits < price) return;
  state.resources.credits -= price;
  state.upgrades[kind] = level + 1;
  if (kind === 'tank') {
    state.ship.maxFuel = maxFuelFor(state.upgrades);
  }
  state.audio.buy();
  const names = { engine: 'Ion Engine', tank: 'Fuel Tank', scanner: 'Deep Scanner' };
  state.addLog(`${names[kind]} upgraded to Lv ${level + 1} — ${price} CR.`);
  state.ui.refreshDock(state);
  state.ui.refreshResources(state);
}

function setBeacon(siteId) {
  state.beacon = state.beacon === siteId ? null : siteId;
  const site = state.world.sites.find((s) => s.id === siteId);
  if (site && state.beacon) state.addLog(`Beacon set: ${site.name}. Follow the gold line.`);
  state.ui.refreshChart(state);
}

function startGame() {
  if (state.mode !== 'title') return;
  state.mode = 'playing';
  state.audio.start();
  state.ui.hideTitle();
  state.addLog('Firefly away from Harborlight. The Belt is open.');
  state.ui.refreshChart(state);
  state.ui.refreshContracts(state);
}

const input = makeInput(canvas, {
  onKeyDown(code) {
    state.audio.start();
    if (state.mode === 'title') {
      startGame();
      return;
    }
    if (code === 'KeyE') beginScan(state);
    if (code === 'KeyF') {
      if (state.docked) undock();
      else dock();
    }
    if (code === 'KeyM') {
      const on = state.audio.toggle();
      state.ui.setMusicLabel(on);
    }
    if (code === 'Enter') enterDeepSpace();
    if (code === 'Escape') undock();
  },
  onCanvasClick(event) {
    state.audio.start();
    if (state.mode === 'title') {
      startGame();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((event.clientY - rect.top) / rect.height) * canvas.height;
    const wx = px / state.camera.zoom + state.camera.x;
    const wy = py / state.camera.zoom + state.camera.y;
    let best = null;
    let bestD = Infinity;
    for (const site of state.world.sites) {
      const d = Math.hypot(site.x - wx, site.y - wy);
      if (d < site.radius + 30 && d < bestD) {
        best = site;
        bestD = d;
      }
    }
    if (best) setBeacon(best.id);
  },
});

state.ui.bind({
  closeDock: undock,
  refuel,
  sellOre,
  buyUpgrade,
  enterDeepSpace,
  toggleMusic: () => {
    const on = state.audio.toggle();
    state.ui.setMusicLabel(on);
  },
  setBeacon,
});
document.getElementById('beginButton').addEventListener('click', () => {
  state.audio.start();
  startGame();
});
document.getElementById('dockHint').addEventListener('click', dock);

// ---- the loop -----------------------------------------------------------

let lastTime = performance.now();
let hudTimer = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;

  if (state.mode === 'playing' && !state.docked) {
    state.elapsed += dt;
    state.sol = 1 + state.elapsed / SOL_SECONDS;
    state.mineCooldown = Math.max(0, state.mineCooldown - dt);

    // Screenshot scenes may hold the throttle open for the flame.
    const keys = new Set(input.keys);
    if (state.shotAutoThrust !== null) {
      state.ship.angle = state.shotAutoThrust;
      keys.add('KeyW');
    }
    stepShip(state.ship, keys, state.upgrades, dt);
    state.stats.farthest = Math.max(state.stats.farthest, Math.hypot(state.ship.x, state.ship.y));

    // Scan in progress.
    if (state.scan && !state.scan.paused) {
      state.scan.t += dt;
      if (state.scan.t >= state.scan.duration) {
        const site = state.scan.site;
        if (site.deep) state.stats.deepScans++;
        spawnBurst(site.x, site.y, site.accent, 26);
        completeScan(state);
      }
    }

    // Deep signals fade with the SOL clock.
    if (Math.floor(state.sol) !== Math.floor(state.lastPruneSol)) {
      state.lastPruneSol = state.sol;
      const faded = pruneDeepSignals(state.world, state.sol);
      for (const site of faded) {
        state.addLog(`Signal faded: ${site.name} is gone. Something else will answer.`);
      }
      if (state.world.deep) {
        while (state.world.deepSignals.filter((s) => !s.discovered).length < 2) {
          const signal = spawnDeepSignal(state.world, state.sol);
          state.addLog(`Deep signal: ${signal.name} answers from beyond the chart.`);
        }
        state.ui.refreshChart(state);
      }
    }

    // Out of fuel and drifting slow: the tug comes, gently.
    if (maybeStartRescue(state.ship, state.resources, (t) => state.addLog(t))) {
      state.audio.dock();
    }
    if (state.ship.rescuing && state.ship.rescueT >= 4 && state.ship.fuel === 0) {
      const fee = settleRescueFee(state.resources);
      state.ship.rescuing = false;
      state.ship.fuel = 30;
      state.ship.x = 120;
      state.ship.y = 80;
      if (fee.credits > 0) {
        state.addLog(`Tug towed you home — ${fee.credits} credits for the tow. Fuel topped to 30.`);
      } else if (fee.ore > 0) {
        state.addLog(`Tug towed you home — takes ${fee.ore} ore instead, you were short on credits. Fuel topped to 30.`);
      } else {
        state.addLog('Tug towed you home, no charge — Harborlight looks after its own. Fuel topped to 30.');
      }
      state.banner('TOWED HOME', 'Harborlight looks after its own. Fuel topped to 30.');
      state.ui.refreshResources(state);
    }

    // Dock prompt when close to the station.
    if (nearStation()) state.ui.showDockHint();
    else state.ui.hideDockHint();

    // Chart complete: offer deep space.
    const charted = state.world.sites.filter((s) => !s.deep);
    if (!state.world.deep && charted.every((s) => s.discovered)) {
      state.ui.showDeepButton();
    }

    // Particles drift and fade.
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 0.7;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    state.audio.update(dt);
  }

  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    if (state.mode === 'playing') {
      // Distance contracts (e.g. Relay Runner: fly 2000u out) complete
      // by flying alone, not only on the next scan: re-test the board
      // every HUD tick. Staged ?shot= scenes keep their frozen board
      // for the screenshot, so this runs in live play only.
      if (state.shot === null) {
        state.contracts.checkAll(state);
        state.ui.refreshContracts(state);
      }
      state.ui.refreshResources(state);
      state.ui.refreshChart(state);
    }
  }

  drawFrame(ctx, state, canvas.width, canvas.height, time);
  requestAnimationFrame(frame);
}

// A ?shot= scene stages the game for a screenshot, then the loop runs it.
const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  state.ui.refreshContracts(state);
  applyShotScene(state, shotParam);
  state.ui.refreshResources(state);
  state.ui.refreshChart(state);
  state.ui.refreshContracts(state);
  // The scene staged its log in state; render it into the panel, oldest
  // first so the newest entry sits on top.
  for (let i = state.log.length - 1; i >= 0; i--) state.ui.addLogEntry(state.log[i]);
} else {
  state.addLog('Welcome aboard the Firefly. Chart the Lantern Belt, sell ore, take contracts.');
}
requestAnimationFrame(frame);

// Test hooks for the play-test driver: move the ship, scan, dock, go deep.
window.__drift = {
  state,
  doScan: () => beginScan(state),
  dockAtStation: () => { state.ship.x = 0; state.ship.y = 0; dock(); },
  enterDeepSpace: () => enterDeepSpace(),
  startGame: () => startGame(),
};
