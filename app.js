/* Recall – a small read-only reference app. No build step, no dependencies. */
(function () {
  'use strict';

  const ICONS = {
    crown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18M4 18 3 8l5 4 4-7 4 7 5-4-1 10"/></svg>',
    parliament: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V9h14v12M9 21v-6h6v6M12 3l7 6H5l7-6zM12 9v3"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1L3.2 9.4l6.1-.8L12 3z"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    planet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M4.5 9.5c-2.4 2.6-2.4 4.6-1.4 5.6 1.8 1.8 8.1-.6 14-6.5S25 1.3 23.2 3.1c-1 1-3.2 1-5.7-.4"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/></svg>',
    castle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M4 21V8h3v2h2V8h2v2h2V8h2v2h2V8h3v13M10 21v-4a2 2 0 0 1 4 0v4M4 8V4h3v4M17 8V4h3v4"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6v3H9z"/></svg>',
    atom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="1.6" fill="currentColor"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
    hourglass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12M6 22h12M7 2c0 6 5 6 5 10s-5 4-5 10M17 2c0 6-5 6-5 10s5 4 5 10"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 10 4 4 4-4"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>'
  };

  const app = document.getElementById('app');
  const cache = {};
  let collections = null;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function loadJSON(path) {
    if (cache[path]) return cache[path];
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error('Could not load ' + path);
    const data = await res.json();
    cache[path] = data;
    return data;
  }

  function tone(c) { return 'tone-' + (c || 'grey'); }

  /* ---------------- Home ---------------- */
  function renderHome() {
    document.title = 'Recall';
    const tiles = collections.map(c => `
      <a class="tile ${tone(c.colour)}" href="#/${c.type}/${c.id}" aria-label="${esc(c.title)}">
        <div class="icon">${ICONS[c.icon] || ICONS.star}</div>
        <div class="label">${esc(c.title)}</div>
      </a>`).join('');
    app.innerHTML = `
      <div class="page">
        <div class="home-head">
          <div>
            <h1>Recall</h1>
            <div class="sub">${collections.length} collections</div>
          </div>
        </div>
        <div class="grid">${tiles}</div>
        <div class="home-foot">Tap a collection to open it.</div>
      </div>`;
    window.scrollTo(0, 0);
  }

  /* ---------------- Lists ---------------- */
  function openKey(id) { return 'recall-open-' + id; }
  function getOpen(id) {
    try { return new Set(JSON.parse(sessionStorage.getItem(openKey(id)) || '[]')); } catch (e) { return new Set(); }
  }
  function saveOpen(id, set) {
    try { sessionStorage.setItem(openKey(id), JSON.stringify([...set])); } catch (e) { /* ignore */ }
  }

  // Party colours for the tag pills (and the bullet markers of that entry).
  const PARTY = [
    ['conservative', 'blue'], ['tory', 'blue'], ['labour', 'red'], ['liberal', 'amber'], ['whig', 'orange'],
    ['peelite', 'teal'], ['democratic-republican', 'green'], ['democratic', 'blue'], ['republican', 'red'],
    ['federalist', 'brown'], ['national union', 'purple'], ['independent', 'grey']
  ];
  function partyTone(tag) {
    const t = (tag || '').toLowerCase();
    const hit = PARTY.find(([k]) => t.startsWith(k));
    return hit ? hit[1] : null;
  }

  function renderList(col, data) {
    document.title = col.title + ' · Recall';
    const open = getOpen(col.id);
    const fold = !!data.collapsible; // Top 10s: each group is a card that opens and closes
    let n = 0;
    let lastCat = null;

    const groups = data.groups.map((g, gi) => {
      const items = g.items.map(it => {
        const key = col.id + ':' + n++;
        const isOpen = open.has(key);
        const facts = (it.facts || []).map(f => `<li>${esc(f)}</li>`).join('');
        const pt = partyTone(it.tag);
        return `
          <div class="item ${isOpen ? 'open' : ''} ${pt ? tone(pt) : ''}" data-key="${key}">
            <button class="row" aria-expanded="${isOpen}">
              ${it.rank !== undefined ? `<span class="rank">${esc(it.rank)}</span>` : ''}
              <span class="name">${esc(it.name)}</span>
              ${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}
              <span class="dates">${esc(it.dates || it.value || '')}</span>
              <span class="chev">${ICONS.chevron}</span>
            </button>
            <ul class="facts">${facts || '<li class="note">No notes yet.</li>'}</ul>
          </div>`;
      }).join('');

      if (fold) {
        const gkey = 'g:' + gi;
        const gOpen = open.has(gkey);
        let catHead = '';
        if (g.category && g.category !== lastCat) {
          lastCat = g.category;
          catHead = `<div class="group-head cat ${tone(g.colour)}"><div class="name"><span class="dot"></span>${esc(g.category)}</div></div>`;
        }
        return `${catHead}
        <section class="fold ${tone(g.colour)} ${gOpen ? 'open' : ''}" data-gkey="${gkey}">
          <button class="fold-head" aria-expanded="${gOpen}">
            <span class="fold-text">
              <span class="fold-name">${esc(g.name)}</span>
              ${g.measure ? `<span class="fold-measure">${esc(g.measure)}</span>` : ''}
            </span>
            <span class="chev">${ICONS.chevron}</span>
          </button>
          <div class="fold-body">
            ${items}
            ${g.note ? `<div class="fold-note">${esc(g.note)}</div>` : ''}
          </div>
        </section>`;
      }

      return `
        <section class="group ${tone(g.colour)}">
          <div class="group-head">
            <div class="name"><span class="dot"></span>${esc(g.name)}</div>
            <div class="dates">${esc(g.dates || '')}</div>
          </div>
          <div class="card">${items}</div>
        </section>`;
    }).join('');

    app.innerHTML = `
      <div class="page ${tone(col.colour)}">
        <div class="topbar">
          <a class="back" href="#/" aria-label="Home">${ICONS.back}</a>
          <span class="topbar-title">${esc(col.title)}</span>
        </div>
        <a class="back" href="#/">${ICONS.back}Home</a>
        <div class="head">
          <div>
            <h1>${esc(col.title)}</h1>
            <div class="sub">${esc(col.subtitle || '')}</div>
          </div>
          <div class="badge">${ICONS[col.icon] || ''}</div>
        </div>
        ${groups}
      </div>`;

    const page = app.firstElementChild;

    function closeAll(sel) {
      page.querySelectorAll(sel + '.open').forEach(o => {
        o.classList.remove('open');
        o.querySelector('[aria-expanded]').setAttribute('aria-expanded', 'false');
      });
    }
    function saveState() {
      const keys = [...page.querySelectorAll('.fold.open, .item.open')].map(el => el.dataset.gkey || el.dataset.key);
      saveOpen(col.id, new Set(keys));
    }
    // keep a just-opened block comfortably in view below the sticky bar
    function bringIntoView(el) {
      const top = el.getBoundingClientRect().top;
      if (top < 64) window.scrollBy({ top: top - 64, behavior: 'smooth' });
    }

    // One entry open at a time: opening an entry closes the previous one.
    // On Top 10s, one list open at a time too.
    page.addEventListener('click', e => {
      const head = e.target.closest('.fold-head');
      if (head) {
        const fold = head.parentElement;
        const nowOpen = !fold.classList.contains('open');
        closeAll('.item');
        closeAll('.fold');
        fold.classList.toggle('open', nowOpen);
        head.setAttribute('aria-expanded', nowOpen);
        saveState();
        if (nowOpen) bringIntoView(fold);
        return;
      }
      const row = e.target.closest('.row');
      if (!row) return;
      const item = row.parentElement;
      const nowOpen = !item.classList.contains('open');
      closeAll('.item');
      item.classList.toggle('open', nowOpen);
      row.setAttribute('aria-expanded', nowOpen);
      saveState();
      if (nowOpen) bringIntoView(item);
    });

    // Slim sticky bar with the back button appears once the big heading has scrolled away.
    const topbar = page.querySelector('.topbar');
    let ticking = false;
    function syncBar() { topbar.classList.toggle('show', window.scrollY > 120); }
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(() => { syncBar(); ticking = false; }); }
    }, { passive: true });
    syncBar();
    window.scrollTo(0, 0);
  }

  /* ---------------- Periodic table ---------------- */
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  function sup(config) {
    return String(config || '').replace(/([spdf])(\d+)/g, (m, l, d) => l + d.split('').map(c => SUP[c]).join(''));
  }

  let table = null; // { col, data, page, openEl(n) } while the table page is showing

  function renderTable(col, data, elNum) {
    document.title = col.title + ' · Recall';
    const cats = data.categories;
    const catOf = Object.fromEntries(cats.map(c => [c.key, c]));
    const els = data.elements;

    // Size the cells to the screen: never below a comfortable touch target.
    const avail = Math.min(window.innerWidth, 1240) - 40 - 22;
    const cell = Math.max(48, Math.min(74, Math.floor((avail - 17 * 3) / 18)));
    const wide = cell >= 62;

    const cells = els.map(e => {
      const c = catOf[e.cat] || catOf.unknown;
      const row = e.y + 1; // row 1 = group numbers, rows 2–8 = periods, row 9 = gap, rows 10–11 = f-block
      return `<button class="el c-${e.cat} ${tone(c.colour)}" data-n="${e.n}" style="grid-column:${e.x + 1};grid-row:${row}" aria-label="${esc(e.name)}, ${e.n}">
        <span class="el-n">${e.n}</span><span class="el-sym">${esc(e.sym)}</span>${wide ? `<span class="el-name">${esc(e.name)}</span>` : ''}
      </button>`;
    }).join('');
    const groupNums = Array.from({ length: 18 }, (_, i) => `<span class="pt-gnum" style="grid-column:${i + 2};grid-row:1">${i + 1}</span>`).join('');
    const periodNums = Array.from({ length: 7 }, (_, i) => `<span class="pt-pnum" style="grid-column:1;grid-row:${i + 2}">${i + 1}</span>`).join('');
    const lan = catOf.lanthanide, act = catOf.actinide;
    const holders = `
      <span class="el holder c-lanthanide ${tone(lan.colour)}" style="grid-column:4;grid-row:7"><span class="el-sym">57–71</span></span>
      <span class="el holder c-actinide ${tone(act.colour)}" style="grid-column:4;grid-row:8"><span class="el-sym">89–103</span></span>`;
    const legend = cats.map(c => `<button class="chip ${tone(c.colour)}" data-cat="${c.key}"><span class="dot"></span>${esc(c.label)}</button>`).join('');

    app.innerHTML = `
      <div class="page pt-page ${tone(col.colour)}" data-table="${col.id}">
        <a class="back" href="#/">${ICONS.back}Home</a>
        <div class="head">
          <div>
            <h1>${esc(col.title)}</h1>
            <div class="sub">${esc(col.subtitle || '')}</div>
          </div>
          <div class="badge">${ICONS[col.icon] || ''}</div>
        </div>
        <div class="pt-hint">Tap an element to see its details.<span class="pt-swipe"> Swipe sideways to see the whole table.</span></div>
      </div>
      <div class="pt-scroll">
        <div class="pt-grid ${wide ? 'wide' : ''}" style="--cell:${cell}px">${groupNums}${periodNums}${holders}${cells}</div>
      </div>
      <div class="page pt-legend-wrap">
        <div class="pt-legend-title">Tap a colour to highlight that family</div>
        <div class="pt-legend">${legend}</div>
        <div class="credit pt-credit">Element data from Periodic-Table-JSON by Bowserinator, based on Wikipedia (CC BY-SA 3.0), checked and extended for Recall.</div>
      </div>
      <div class="sheet-back" hidden></div>
      <div class="sheet" role="dialog" aria-modal="true" hidden></div>`;

    const grid = app.querySelector('.pt-grid');
    const scroller = app.querySelector('.pt-scroll');
    const sheet = app.querySelector('.sheet');
    const back = app.querySelector('.sheet-back');
    app.querySelector('.pt-swipe').hidden = scroller.scrollWidth <= scroller.clientWidth + 2;

    // Legend: highlight one family at a time.
    app.querySelector('.pt-legend').addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      const on = grid.dataset.focus !== chip.dataset.cat;
      app.querySelectorAll('.chip.on').forEach(x => x.classList.remove('on'));
      if (on) { grid.dataset.focus = chip.dataset.cat; chip.classList.add('on'); }
      else delete grid.dataset.focus;
    });

    // The open element lives in the address (#/table/elements/6), so the phone's Back button closes it.
    let pushed = false; // did we add the history entry that the sheet sits on?
    function closeSheet() {
      if (pushed) { pushed = false; history.back(); } else location.replace('#/table/' + col.id);
    }
    grid.addEventListener('click', e => {
      const b = e.target.closest('button.el');
      if (!b) return;
      if (location.hash.split('/').length > 3) location.replace('#/table/' + col.id + '/' + b.dataset.n);
      else { pushed = true; location.hash = '#/table/' + col.id + '/' + b.dataset.n; }
    });
    back.addEventListener('click', closeSheet);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.isConnected && !sheet.hidden) closeSheet(); });
    sheet.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) closeSheet();
      const go = e.target.closest('[data-go]');
      if (go) location.replace('#/table/' + col.id + '/' + go.dataset.go);
    });

    // Pairs of small boxes, then full-width ones. If a value is missing, the last small box
    // stretches so the grid never leaves a gap.
    function stats(e, iso) {
      const half = [
        ['Atomic number', e.n + '<small>protons</small>'],
        ['Mass number', e.massNumber + `<small>${iso}: ${esc(e.name.toLowerCase())}\u2011${e.massNumber}</small>`],
        ['Atomic mass', esc(e.mass) + `<small>${e.mass[0] === '[' ? 'no stable form' : 'average of all forms'}</small>`],
        ['State at room temperature', esc(e.state)],
        ['Group', e.group ? e.group : '–'],
        ['Period', e.period],
        ['Melting point', e.melt && esc(e.melt)],
        ['Boiling point', e.boil && esc(e.boil)],
        ['Density', e.density && esc(e.density)],
        ['Block', e.block + '-block']
      ].filter(([, v]) => v !== null && v !== undefined && v !== '');
      const full = [
        ['Electron arrangement', esc(sup(e.config))],
        ['Discovered', e.discovered && esc(e.discovered)],
        ['Where the name comes from', e.origin && esc(e.origin)]
      ].filter(([, v]) => v);
      const box = ([l, v], wide) => `<div class="stat ${wide ? 'full' : ''}"><div class="stat-l">${l}</div><div class="stat-v">${v}</div></div>`;
      return half.map((x, i) => box(x, half.length % 2 === 1 && i === half.length - 1)).join('') + full.map(x => box(x, true)).join('');
    }

    function openEl(n) {
      grid.querySelectorAll('.el.sel').forEach(x => x.classList.remove('sel'));
      const e = els.find(x => x.n === n);
      if (!e) { pushed = false; sheet.hidden = true; back.hidden = true; document.body.classList.remove('sheet-open'); return; }
      const c = catOf[e.cat] || catOf.unknown;
      const prev = els.find(x => x.n === n - 1), next = els.find(x => x.n === n + 1);
      const iso = e.isotope === 'common' ? 'most common form' : 'longest-lasting form';
      sheet.className = 'sheet ' + tone(c.colour);
      sheet.innerHTML = `
        <div class="sheet-grip"></div>
        <button class="sheet-x" data-close aria-label="Close">${ICONS.close}</button>
        <div class="sheet-head">
          <div class="big-tile"><span class="el-n">${e.n}</span><span class="el-sym">${esc(e.sym)}</span><span class="big-mass">${esc(e.mass)}</span></div>
          <div>
            <h2>${esc(e.name)}</h2>
            <span class="tag">${esc(c.one || c.label)}</span>
          </div>
        </div>
        <div class="stats">${stats(e, iso)}</div>
        ${(e.facts || []).length ? `<ul class="facts sheet-facts">${e.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        <div class="sheet-nav">
          ${prev ? `<button data-go="${prev.n}" class="nav-prev">${ICONS.back}<span><b>${esc(prev.sym)}</b> ${esc(prev.name)}</span></button>` : '<span></span>'}
          ${next ? `<button data-go="${next.n}" class="nav-next"><span><b>${esc(next.sym)}</b> ${esc(next.name)}</span>${ICONS.next}</button>` : '<span></span>'}
        </div>`;
      sheet.hidden = false; back.hidden = false;
      document.body.classList.add('sheet-open');
      sheet.scrollTop = 0;
      const btn = grid.querySelector(`.el[data-n="${n}"]`);
      if (btn) btn.classList.add('sel');
    }

    table = { id: col.id, openEl, cell };
    window.scrollTo(0, 0);
    openEl(elNum);
  }

  /* ---------------- Maps ---------------- */
  function renderMap(col) {
    document.title = col.title + ' · Recall';
    const LAYERS = {
      uk: [['places', 'Towns & cities'], ['rivers', 'Rivers']],
      us: [['capitals', 'State capitals'], ['cities', 'Major cities'], ['rivers', 'Rivers & lakes']],
      world: [['capitals', 'Capitals'], ['water', 'Seas & oceans'], ['lakes', 'Lakes']]
    };
    const CREDITS = {
      uk: 'Boundaries: ONS (OGL v3), Natural Earth. Rivers: © OpenStreetMap contributors (ODbL), Natural Earth.',
      us: 'Map data: Natural Earth (public domain). Alaska and Hawaii are shown as insets, not to scale.',
      world: 'Map data: Natural Earth (public domain).'
    };
    const layers = LAYERS[col.id] || [];
    const checks = layers.map(([k, label]) => `
      <label class="check"><input type="checkbox" data-layer="${k}">${label}</label>`).join('');

    app.innerHTML = `
      <div class="map-page ${tone(col.colour)}">
        <div class="map-top">
          <a class="back" href="#/" aria-label="Home">${ICONS.back}</a>
          <h1>${esc(col.title)}</h1>
          <button type="button" class="reset" data-reset>Reset view</button>
        </div>
        <div class="map-wrap"><div class="map-loading">Loading map…</div></div>
        <div class="map-foot">${checks}<div class="credit">${esc(CREDITS[col.id] || '')}</div></div>
      </div>`;

    const wrap = app.querySelector('.map-wrap');
    loadJSON('data/maps/' + col.id + '.json').then(data => {
      wrap.innerHTML = '';
      const map = window.RecallMaps.mount(wrap, col.id, data);
      app.querySelectorAll('[data-layer]').forEach(input => {
        input.addEventListener('change', () => {
          input.parentElement.classList.toggle('on', input.checked);
          map.setLayer(input.dataset.layer, input.checked);
        });
      });
      app.querySelector('[data-reset]').addEventListener('click', () => map.reset());
    }).catch(err => {
      wrap.innerHTML = `<div class="map-loading">Sorry, the map could not be loaded.<br>${esc(err.message)}</div>`;
    });
  }

  /* ---------------- Router ---------------- */
  async function route() {
    document.body.classList.remove('sheet-open');
    const hash = location.hash.replace(/^#/, '') || '/';
    const parts = hash.split('/').filter(Boolean); // e.g. ['list', 'monarchs']
    try {
      if (!collections) collections = await loadJSON('data/collections.json');
      if (parts.length === 0) return renderHome();
      const col = collections.find(c => c.id === parts[1]);
      if (!col) return renderHome();
      if (col.type === 'map') return renderMap(col);
      if (col.type === 'table') {
        const n = parts[2] ? Number(parts[2]) : null;
        // Opening or closing an element only changes the sheet, not the whole page.
        if (table && table.id === col.id && app.querySelector('[data-table="' + col.id + '"]')) return table.openEl(n);
        return renderTable(col, await loadJSON('data/' + col.id + '.json'), n);
      }
      const data = await loadJSON('data/' + col.id + '.json');
      return renderList(col, data);
    } catch (err) {
      app.innerHTML = `<div class="page"><a class="back" href="#/">${ICONS.back}Home</a><div class="empty">Something went wrong.<br>${esc(err.message)}</div></div>`;
    }
  }

  window.addEventListener('hashchange', route);
  route();

  // Maps are sized to the screen when built, so rebuild them if the screen changes shape.
  let resizeTimer = null, lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    // Phones fire resize when the address bar slides; only rebuild if the width really changed.
    if (window.innerWidth === lastWidth && !app.querySelector('.map-page')) return;
    lastWidth = window.innerWidth;
    if (!app.querySelector('.map-page, .pt-page')) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { table = null; route(); }, 250);
  });

  /* ---------------- Offline support ---------------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline support unavailable */ });
    });
  }
})();
