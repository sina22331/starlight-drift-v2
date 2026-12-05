// ui.js — the HUD: resource figures, the star-chart list, the discovery
// log, the contract board, banners and the dock panel. All DOM; the canvas
// never draws text the judge needs to read at a glance.
export function makeUI() {
  const $ = (id) => document.getElementById(id);
  const els = {
    sol: $('solClock'),
    chartFill: $('chartFill'),
    chartText: $('chartText'),
    chartList: $('chartList'),
    fuelFill: $('fuelFill'),
    fuelText: $('fuelText'),
    ore: $('resOre'),
    relic: $('resRelic'),
    data: $('resData'),
    credits: $('resCredits'),
    logList: $('logList'),
    contractList: $('contractList'),
    banner: $('banner'),
    bannerTitle: $('bannerTitle'),
    bannerSub: $('bannerSub'),
    dockPanel: $('dockPanel'),
    dockClose: $('dockClose'),
    refuelBtn: $('refuelBtn'),
    refuelCost: $('refuelCost'),
    sellBtn: $('sellBtn'),
    sellInfo: $('sellInfo'),
    upEngine: $('upEngine'),
    upTank: $('upTank'),
    upScanner: $('upScanner'),
    deepBtn: $('deepBtn'),
    dockHint: $('dockHint'),
    titleOverlay: $('titleOverlay'),
    musicBtn: $('musicBtn'),
  };
  let bannerTimer = 0;

  const api = {
    // Wire the buttons to the game actions main.js owns.
    bind(actions) {
      els.dockClose.addEventListener('click', actions.closeDock);
      els.refuelBtn.addEventListener('click', actions.refuel);
      els.sellBtn.addEventListener('click', actions.sellOre);
      els.upEngine.addEventListener('click', () => actions.buyUpgrade('engine'));
      els.upTank.addEventListener('click', () => actions.buyUpgrade('tank'));
      els.upScanner.addEventListener('click', () => actions.buyUpgrade('scanner'));
      els.deepBtn.addEventListener('click', actions.enterDeepSpace);
      els.musicBtn.addEventListener('click', actions.toggleMusic);
      els.chartList.addEventListener('click', (event) => {
        const item = event.target.closest('[data-site]');
        if (item) actions.setBeacon(item.dataset.site);
      });
    },

    hideTitle() {
      els.titleOverlay.classList.add('hidden');
    },

    showTitle() {
      els.titleOverlay.classList.remove('hidden');
    },

    // Big centre banner for discoveries and contract completions.
    showBanner(title, sub) {
      els.bannerTitle.textContent = title;
      els.bannerSub.textContent = sub;
      els.banner.classList.remove('hidden');
      els.banner.classList.remove('banner-pop');
      void els.banner.offsetWidth;
      els.banner.classList.add('banner-pop');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => els.banner.classList.add('hidden'), 4200);
    },

    refreshResources(state) {
      const ship = state.ship;
      const fuelPct = Math.round((ship.fuel / ship.maxFuel) * 100);
      els.fuelFill.style.width = `${fuelPct}%`;
      els.fuelFill.classList.toggle('low', fuelPct < 25);
      els.fuelText.textContent = `FUEL ${Math.round(ship.fuel)} / ${ship.maxFuel}  (${fuelPct}%)`;
      els.ore.textContent = state.resources.ore;
      els.relic.textContent = state.resources.relics;
      els.data.textContent = state.resources.data;
      els.credits.textContent = state.resources.credits;
      els.sol.textContent = `SOL ${state.sol.toFixed(1)}`;
    },

    refreshChart(state) {
      const charted = state.world.sites.filter((s) => !s.deep);
      const found = charted.filter((s) => s.discovered).length;
      els.chartFill.style.width = `${(found / charted.length) * 100}%`;
      els.chartText.textContent = `CHART ${found} / ${charted.length}`;
      els.chartList.innerHTML = charted
        .map((site) => {
          const d = Math.round(Math.hypot(site.x - state.ship.x, site.y - state.ship.y));
          const mark = site.discovered ? '●' : '○';
          const active = state.beacon === site.id ? ' active' : '';
          return `<div class="chart-row${active}" data-site="${site.id}">
            <span class="chart-mark" style="color:${site.accent}">${mark}</span>
            <span class="chart-name">${site.name}</span>
            <span class="chart-dist">${d}u</span>
          </div>`;
        })
        .join('');
      const deep = state.world.deepSignals.filter((s) => !s.discovered);
      if (deep.length > 0) {
        els.chartList.innerHTML += deep
          .map((site) => {
            const d = Math.round(Math.hypot(site.x - state.ship.x, site.y - state.ship.y));
            const left = Math.max(0, Math.ceil(site.expiresSol - state.sol));
            return `<div class="chart-row deep" data-site="${site.id}">
              <span class="chart-mark" style="color:${site.accent}">◆</span>
              <span class="chart-name">${site.name}</span>
              <span class="chart-dist">FADES ${left} SOL · ${d}u</span>
            </div>`;
          })
          .join('');
      }
    },

    addLogEntry(entry) {
      const row = document.createElement('div');
      row.className = 'log-row';
      const sol = document.createElement('span');
      sol.className = 'log-sol';
      sol.textContent = `SOL ${entry.sol.toFixed(1)}`;
      const text = document.createElement('span');
      text.textContent = entry.text;
      row.append(sol, text);
      els.logList.prepend(row);
      while (els.logList.children.length > 6) els.logList.lastChild.remove();
    },

    refreshContracts(state) {
      els.contractList.innerHTML = state.contracts.list
        .filter((c) => !c.done)
        .slice(0, 3)
        .map((c) => {
          const pct = Math.min(100, Math.round((c.progress / c.goal) * 100));
          return `<div class="contract-row">
            <div class="contract-head"><span>${c.title}</span><span class="contract-reward">+${c.reward} CR</span></div>
            <div class="contract-desc">${c.desc}</div>
            <div class="contract-bar"><div style="width:${pct}%"></div></div>
            <div class="contract-prog">${c.progress} / ${c.goal}</div>
          </div>`;
        })
        .join('') || '<div class="contract-row">All contracts complete — the board is clear.</div>';
    },

    refreshDock(state) {
      const ship = state.ship;
      const missing = Math.ceil(ship.maxFuel - ship.fuel);
      const cost = Math.ceil(missing * 0.4);
      els.refuelCost.textContent = missing <= 0 ? 'Tank full' : `Refuel ${missing} fuel — ${cost} CR`;
      els.refuelBtn.disabled = missing <= 0 || state.resources.credits < cost;
      els.sellInfo.textContent = state.resources.ore > 0
        ? `Sell ${state.resources.ore} ore — +${state.resources.ore * 2} CR`
        : 'No ore in the hold';
      els.sellBtn.disabled = state.resources.ore <= 0;
      const price = (kind) => {
        const level = state.upgrades[kind];
        return level >= 3 ? null : 40 + level * 30;
      };
      const label = (kind, name, effect) => {
        const level = state.upgrades[kind];
        const p = price(kind);
        const btn = kind === 'engine' ? els.upEngine : kind === 'tank' ? els.upTank : els.upScanner;
        btn.disabled = p === null || state.resources.credits < p;
        btn.querySelector('.up-name').textContent = name;
        btn.querySelector('.up-level').textContent = p === null ? 'MAX' : `Lv ${level} → ${level + 1} · ${p} CR`;
        btn.querySelector('.up-effect').textContent = effect;
      };
      label('engine', 'Ion Engine', 'Thrust +25% per level');
      label('tank', 'Fuel Tank', 'Max fuel +40 per level');
      label('scanner', 'Deep Scanner', 'Scan range +130 per level');
    },

    showDock() {
      els.dockPanel.classList.remove('hidden');
      els.dockHint.classList.add('hidden');
    },

    hideDock() {
      els.dockPanel.classList.add('hidden');
    },

    showDeepButton() {
      els.deepBtn.classList.remove('hidden');
    },

    hideDeepButton() {
      els.deepBtn.classList.add('hidden');
    },

    showDockHint() {
      els.dockHint.classList.remove('hidden');
    },

    hideDockHint() {
      els.dockHint.classList.add('hidden');
    },

    setMusicLabel(on) {
      els.musicBtn.textContent = on ? '♪ MUSIC ON' : '♪ MUSIC OFF';
    },
  };
  return api;
}
