// scan.js — scanning and mining. A scan answers: the site flashes, its
// story lands in the log, and its reward changes what the pilot can afford
// to do next. Reefs and derelicts can be mined again for a little more ore.
export const BASE_SCAN_RANGE = 280;
export const SCAN_SECONDS = 1.4;
export const MINE_YIELD = 4;

export function scanRangeFor(upgrades) {
  return BASE_SCAN_RANGE + upgrades.scanner * 130;
}

// Nearest site inside scanner range, if any.
export function nearestInRange(ship, world, upgrades) {
  const range = scanRangeFor(upgrades);
  let best = null;
  let bestDist = Infinity;
  for (const site of world.sites) {
    const d = Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius;
    if (d < range && d < bestDist) {
      best = site;
      bestDist = d;
    }
  }
  return best ? { site: best, distance: bestDist } : null;
}

// Begin a scan. Returns a message for the log when nothing answers.
export function beginScan(state) {
  if (state.scan) return;
  const found = nearestInRange(state.ship, state.world, state.upgrades);
  if (!found) {
    state.audio.ping();
    state.addLog('Scan ping — no signal answers in range. Fly closer.');
    return;
  }
  const site = found.site;
  if (site.discovered && site.mineable) {
    mineSite(state, site);
    return;
  }
  if (site.discovered) {
    state.addLog(`${site.name} is already charted. Nothing new to hear.`);
    state.audio.ping();
    return;
  }
  state.scan = { site, t: 0, duration: SCAN_SECONDS, paused: false };
  state.audio.scanStart();
  state.addLog(`Scanning ${site.name}…`);
}

// Finish a scan: the discovery lands — log, rewards, banner, contracts.
export function completeScan(state) {
  const { site } = state.scan;
  state.scan = null;
  site.discovered = true;
  state.stats.scans++;
  const reward = { ore: site.ore ?? 0, data: site.data ?? 0, credits: site.credits ?? 0, relic: site.relic ?? 0 };
  state.resources.ore += reward.ore;
  state.resources.data += reward.data;
  state.resources.credits += reward.credits;
  state.resources.relics += reward.relic;
  state.audio.discovery();
  state.addLog(`✦ ${site.name} — ${site.blurb}`);
  state.addLog(`  Survey haul: +${reward.ore} ore, +${reward.data} data, +${reward.credits} CR${reward.relic ? `, +${reward.relic} relic` : ''}`);
  state.banner(`DISCOVERED — ${site.name}`, site.blurb);
  state.contracts.checkAll(state);
  state.ui.refreshContracts(state);
  state.ui.refreshChart(state);
  if (state.world.deep) {
    // A scanned deep signal is spent; a fresh one answers further out.
    state.world.sites = state.world.sites.filter((s) => s !== site);
    state.world.deepSignals = state.world.deepSignals.filter((s) => s !== site);
  }
  const progress = state.world.sites.filter((s) => !s.deep && s.discovered).length;
  const total = state.world.sites.filter((s) => !s.deep).length;
  if (!state.world.deep && progress === total) {
    state.addLog('Chart complete — all nine sites of the Lantern Belt. Deep space is calling.');
    state.banner('CHART COMPLETE', 'All nine sites found. Press ENTER DEEP SPACE when ready.');
    state.audio.complete();
  }
}

function mineSite(state, site) {
  if (state.mineCooldown > 0) return;
  state.mineCooldown = 1.0;
  site.mined += MINE_YIELD;
  state.resources.ore += MINE_YIELD;
  state.stats.mined += MINE_YIELD;
  state.audio.mine();
  state.addLog(`Mined +${MINE_YIELD} ore from ${site.name} (hold ${site.mined} total from this reef).`);
  state.contracts.checkAll(state);
  state.ui.refreshContracts(state);
}
