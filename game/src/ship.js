// ship.js — the survey skiff Firefly: thrust, drift, braking, fuel and the
// gentle rescue tow. Thrust burns fuel; coasting is free, so every burn is
// a choice about where the fuel is worth spending.
export const FUEL_BURN_PER_SECOND = 6;
export const BASE_MAX_FUEL = 100;
export const BASE_THRUST = 150;
export const BASE_TOP_SPEED = 430;

export function makeShip() {
  return {
    x: 190,
    y: 120,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: 100,
    maxFuel: BASE_MAX_FUEL,
    thrusting: false,
    braking: false,
    trail: [],
    rescuing: false,
    rescueT: 0,
    rescueFrom: null,
  };
}

export function maxFuelFor(upgrades) {
  return BASE_MAX_FUEL + upgrades.tank * 40;
}

export function thrustFor(upgrades) {
  return BASE_THRUST * (1 + upgrades.engine * 0.25);
}

// One physics step. `keys` holds the held keys; `dt` is seconds.
export function stepShip(ship, keys, upgrades, dt) {
  if (ship.rescuing) {
    stepRescue(ship, dt);
    return;
  }
  const thrust = thrustFor(upgrades);
  ship.thrusting = false;
  ship.braking = false;

  if (keys.has('KeyA') || keys.has('ArrowLeft')) ship.angle -= 2.7 * dt;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ship.angle += 2.7 * dt;

  if ((keys.has('KeyW') || keys.has('ArrowUp')) && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * thrust * dt;
    ship.vy += Math.sin(ship.angle) * thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_PER_SECOND * dt);
  }
  if (keys.has('KeyS') || keys.has('ArrowDown')) {
    ship.braking = true;
    const damp = Math.exp(-2.4 * dt);
    ship.vx *= damp;
    ship.vy *= damp;
  }

  // Gentle drag, so the ship drifts instead of stopping dead.
  const drag = Math.exp(-0.10 * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  // Soft top speed: the ship can push past it, but it costs more.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > BASE_TOP_SPEED) {
    const k = BASE_TOP_SPEED / speed;
    ship.vx *= 0.5 + 0.5 * k;
    ship.vy *= 0.5 + 0.5 * k;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Keep the skiff inside the charted sky.
  const halfW = 2600;
  const halfH = 1800;
  if (ship.x < -halfW) { ship.x = -halfW; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > halfW) { ship.x = halfW; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < -halfH) { ship.y = -halfH; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > halfH) { ship.y = halfH; ship.vy = -Math.abs(ship.vy) * 0.4; }

  // Engine trail: a fading ribbon that makes drift visible.
  if (ship.thrusting) {
    ship.trail.push({ x: ship.x, y: ship.y, life: 1 });
  }
  for (const p of ship.trail) p.life -= dt * 1.4;
  ship.trail = ship.trail.filter((p) => p.life > 0).slice(-90);
}

// Out of fuel, drifting slow: Harborlight sends a tug. No fail screen,
// no lost run — the tug tows the skiff home and takes its fee.
export function maybeStartRescue(ship, resources, log) {
  if (ship.rescuing || ship.fuel > 0) return false;
  ship.rescuing = true;
  ship.rescueT = 0;
  ship.rescueFrom = { x: ship.x, y: ship.y };
  log(`Fuel dry — Harborlight sends the tug. Hold on, Firefly.`);
  return true;
}

function stepRescue(ship, dt) {
  ship.rescueT += dt;
  const t = Math.min(1, ship.rescueT / 4);
  const ease = t * t * (3 - 2 * t);
  ship.x = ship.rescueFrom.x * (1 - ease);
  ship.y = ship.rescueFrom.y * (1 - ease);
  ship.vx = 0;
  ship.vy = 0;
  ship.thrusting = false;
}

// Called when the tow arrives: the fee is 15 credits, or half the ore
// when the pilot is broke. Returns what the tug took, for the log.
export function settleRescueFee(resources) {
  if (resources.credits >= 15) {
    resources.credits -= 15;
    return { credits: 15, ore: 0 };
  }
  const oreTaken = Math.floor(resources.ore / 2);
  resources.ore -= oreTaken;
  return { credits: 0, ore: oreTaken };
}

export function distanceTo(ship, site) {
  return Math.hypot(site.x - ship.x, site.y - ship.y);
}
