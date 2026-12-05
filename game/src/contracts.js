// contracts.js — expedition contracts from the Harborlight board. Each one
// is a second goal beside the chart itself: a reason to fly somewhere
// specific, with a payout that changes the next decision.
const CONTRACT_DEFS = [
  {
    id: 'near-ring', title: 'Chart the Near Ring', desc: 'Scan all 3 Near Ring sites.',
    reward: 40, test: (s) => ringScanned(s, 0), goal: 3,
  },
  {
    id: 'choir-recovery', title: 'Choir Recovery', desc: 'Recover 2 relics from the Belt.',
    reward: 60, test: (s) => Math.min(2, s.resources.relics), goal: 2,
  },
  {
    id: 'far-lantern', title: 'Reach the Far Lantern', desc: 'Scan The Far Lantern.',
    reward: 50, test: (s) => siteScanned(s, 'far-lantern') ? 1 : 0, goal: 1,
  },
  {
    id: 'ore-haul', title: 'Ore Haul', desc: 'Hold 30 ore at once.',
    reward: 45, test: (s) => Math.min(30, s.resources.ore), goal: 30,
  },
  {
    id: 'deep-listener', title: 'Deep Listener', desc: 'Scan 2 deep-space signals.',
    reward: 70, test: (s) => Math.min(2, s.stats.deepScans), goal: 2,
  },
  {
    id: 'full-chart', title: 'Full Chart', desc: 'Scan all 9 charted sites.',
    reward: 120, test: (s) => chartedCount(s), goal: 9,
  },
  {
    id: 'garden-catalog', title: 'Garden Catalog', desc: 'Scan Pale Garden and Tideglass.',
    reward: 35, test: (s) => (siteScanned(s, 'pale-garden') ? 1 : 0) + (siteScanned(s, 'tideglass') ? 1 : 0), goal: 2,
  },
  {
    id: 'relay-runner', title: 'Relay Runner', desc: 'Scan Long Relay, then fly 2000+ out.',
    reward: 40, test: (s) => siteScanned(s, 'long-relay') && farthestDistance(s) >= 2000 ? 1 : 0, goal: 1,
  },
];

function siteScanned(state, id) {
  const site = state.world.sites.find((s) => s.id === id);
  return Boolean(site && site.discovered);
}

function ringScanned(state, ring) {
  return state.world.sites.filter((s) => s.ring === ring && !s.deep && s.discovered).length;
}

function chartedCount(state) {
  return state.world.sites.filter((s) => !s.deep && s.discovered).length;
}

function farthestDistance(state) {
  return Math.max(state.stats.farthest, Math.hypot(state.ship.x, state.ship.y));
}

// The board always shows three contracts: the first three uncompleted
// definitions, so finishing one deals the next.
export function makeContracts() {
  const board = {
    list: CONTRACT_DEFS.slice(0, 3).map((def) => ({ ...def, progress: 0, done: false })),
    nextIndex: 3,
    checkAll(state) {
      for (const contract of this.list) {
        if (contract.done) continue;
        contract.progress = contract.test(state);
        if (contract.progress >= contract.goal) {
          contract.done = true;
          state.resources.credits += contract.reward;
          state.audio.contract();
          state.addLog(`✔ Contract complete: ${contract.title} — +${contract.reward} CR.`);
          state.banner('CONTRACT COMPLETE', `${contract.title} — +${contract.reward} CR`);
          this.dealNext(state);
        }
      }
    },
    dealNext(state) {
      if (this.nextIndex >= CONTRACT_DEFS.length) return;
      const def = CONTRACT_DEFS[this.nextIndex++];
      const contract = { ...def, progress: def.test(state), done: false };
      this.list.push(contract);
      state.addLog(`New contract on the board: ${contract.title} (+${contract.reward} CR).`);
    },
  };
  return board;
}
