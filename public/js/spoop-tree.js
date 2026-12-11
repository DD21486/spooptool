// Skill tree modal for the spoop page. window.SpoopTree.open(state, name, onState)
// draws the tree for one spoop; onState gets the world back after each save.
// Points go into a draft first and only reach the server when Save is pressed.
(function () {
  const SVG = 'http://www.w3.org/2000/svg';
  const NODE_R = { core: 36, skill: 26, capstone: 32, keystone: 36, rare: 20 };
  const ICON_SIZE = { skill: 34, rare: 26 };
  const OPEN_MS = 950;
  const STAT_ROWS = [
    ['maxHit', 'Max hit', (v) => String(v)],
    ['accuracy', 'Accuracy', (v) => String(v)],
    ['defence', 'Defence', (v) => String(v)],
    ['hitpoints', 'Hitpoints', (v) => String(v)],
    ['attack', 'Attack speed', (v) => v.toFixed(1) + 's'],
    ['crit', 'Max-hit chance', (v) => v + '%'],
  ];

  let ctx = null;
  let view = null;

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attrs || {})) node.setAttribute(key, value);
    if (parent) parent.appendChild(node);
    return node;
  }

  function findSpoop(state, name) {
    const wanted = String(name || '').toLowerCase();
    return (state.spoops || []).find((s) =>
      String(s.name).toLowerCase() === wanted || String(s.owner || '').toLowerCase() === wanted
    ) || null;
  }

  function iconUrl(id) {
    if (typeof id === 'string' && id.charAt(0) === '/') return id;
    return '/api/spoops?icon=1&id=' + Number(id);
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function plural(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }

  // ---- Draft build ----

  function rankIn(ranks, id) {
    if (id === 'core') return 1;
    const node = ctx.byId[id];
    if (!node) return 0;
    return Math.max(0, Math.min(node.max, Math.floor(Number(ranks[id]) || 0)));
  }

  function spentIn(ranks) {
    let total = 0;
    for (const node of ctx.layout.nodes) if (node.branch) total += rankIn(ranks, node.id);
    return total;
  }

  function branchIn(ranks, branchId) {
    let total = 0;
    for (const node of ctx.layout.nodes) if (node.branch === branchId) total += rankIn(ranks, node.id);
    return total;
  }

  function joinedIn(ranks, node) {
    if (!node.branch) return true;
    if (!node.req.some((id) => rankIn(ranks, id) > 0)) return false;
    const gate = ctx.layout.gates[node.kind];
    return !gate || branchIn(ranks, node.branch) >= gate;
  }

  function bonusesFor(ranks) {
    const totals = {};
    for (const node of ctx.layout.nodes) {
      const rank = rankIn(ranks, node.id);
      if (!rank || !node.fx) continue;
      for (const [key, per] of Object.entries(node.fx)) totals[key] = (totals[key] || 0) + per * rank;
    }
    const groups = ctx.layout.branches.concat(ctx.layout.rare).map((b) => ({ id: b.id, name: b.name, color: b.color, lines: [] }));
    const byId = {};
    for (const group of groups) byId[group.id] = group;
    for (const [key, value] of Object.entries(totals)) {
      const meta = ctx.layout.effects[key];
      if (!meta || !value || !byId[meta.group]) continue;
      byId[meta.group].lines.push(meta.text.replace('{v}', String(round1(value))));
    }
    return groups.filter((group) => group.lines.length);
  }

  function buildView() {
    const saved = ctx.spoop.tree;
    const ranks = ctx.draft;
    const spent = spentIn(ranks);
    const open = [];
    for (const node of ctx.layout.nodes) {
      if (node.branch && rankIn(ranks, node.id) < node.max && joinedIn(ranks, node)) open.push(node.id);
    }
    const branchSpent = {};
    for (const branch of ctx.layout.branches) branchSpent[branch.id] = branchIn(ranks, branch.id);
    return Object.assign({}, saved, {
      ranks,
      saved: saved.ranks || {},
      spent,
      available: Math.max(0, saved.earned - spent),
      open,
      branchSpent,
      pending: spent - spentIn(saved.ranks || {}),
      bonuses: bonusesFor(ranks),
    });
  }

  function savedRank(id) {
    return rankIn(ctx.spoop.tree.ranks || {}, id);
  }

  function pendingOn(id) {
    return rankIn(ctx.draft, id) - savedRank(id);
  }

  // Dropping an unsaved point can strand other unsaved points past it.
  function prune(ranks) {
    let changed = true;
    while (changed) {
      changed = false;
      for (const node of ctx.layout.nodes) {
        if (!node.branch || !ranks[node.id] || savedRank(node.id) > 0) continue;
        if (!joinedIn(ranks, node)) {
          delete ranks[node.id];
          changed = true;
        }
      }
    }
  }

  function addPoint(node) {
    const tree = ctx.view;
    const rank = rankIn(tree.ranks, node.id);
    if (rank >= node.max) return flash(node.name + ' is maxed.', true);
    if (tree.open.indexOf(node.id) < 0) return flash(lockReason(node, tree), true);
    if (tree.available <= 0) return flash('No skill points left. Next one at combat ' + tree.nextPointAt + '.', true);
    ctx.draft[node.id] = rank + 1;
    redraw();
    flash(node.name + ' ' + (rank + 1) + '/' + node.max + ' · unsaved');
  }

  function undoPoint(node) {
    if (pendingOn(node.id) <= 0) return false;
    const rank = rankIn(ctx.draft, node.id) - 1;
    if (rank > 0) ctx.draft[node.id] = rank;
    else delete ctx.draft[node.id];
    prune(ctx.draft);
    redraw();
    flash('Took the point back from ' + node.name + '.');
    return true;
  }

  function discardDraft() {
    ctx.draft = Object.assign({}, ctx.spoop.tree.ranks || {});
    redraw();
  }

  // ---- Server ----

  async function post(body) {
    const res = await fetch('/api/spoops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ action: 'tree', name: ctx.name }, body)),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  function flash(text, isError) {
    const box = ctx && ctx.root.querySelector('.tree-flash');
    if (!box) return;
    box.textContent = text;
    box.className = 'tree-flash is-on' + (isError ? ' is-error' : '');
    window.clearTimeout(flash.timer);
    flash.timer = window.setTimeout(() => { box.className = 'tree-flash'; }, 2200);
  }

  async function act(body, okText) {
    if (ctx.busy) return;
    ctx.busy = true;
    ctx.root.classList.add('is-busy');
    drawSave();
    try {
      const data = await post(body);
      ctx.onState(data);
      refresh(data);
      if (okText) flash(okText(data));
    } catch (err) {
      flash(err.message, true);
    } finally {
      if (ctx) {
        ctx.busy = false;
        ctx.root.classList.remove('is-busy');
        drawSave();
      }
    }
  }

  function saveDraft() {
    const count = ctx.view.pending;
    if (count <= 0) return;
    act({ op: 'save', ranks: ctx.draft }, () => 'Saved ' + plural(count, 'point') + '.');
  }

  // ---- Drawing ----

  function branchOf(id) {
    return ctx.layout.branches.find((b) => b.id === id) || null;
  }

  function colorOf(node) {
    if (node.kind === 'rare') return ctx.layout.rare.color;
    const branch = branchOf(node.branch);
    return branch ? branch.color : '#f0c14a';
  }

  // Which two branches a rare node sits between, by the parents it opens from.
  function rareSides(node) {
    const names = [];
    for (const id of node.req) {
      const parent = ctx.byId[id];
      const branch = parent && branchOf(parent.branch);
      if (branch && names.indexOf(branch.name) < 0) names.push(branch.name);
    }
    return names.join(' and ');
  }

  function nodeState(node, tree) {
    if (node.kind === 'core') return 'core';
    const rank = rankIn(tree.ranks, node.id);
    if (rank >= node.max) return 'maxed';
    if (rank > 0) return 'learned';
    return tree.open.indexOf(node.id) >= 0 ? 'open' : 'locked';
  }

  function canBuy(node, tree) {
    return node.kind !== 'core' && tree.available > 0 && tree.open.indexOf(node.id) >= 0;
  }

  function drawBackdrop(g, layout) {
    const ring = layout.ring;
    for (let d = 1; d <= 6; d++) {
      el('circle', { cx: 0, cy: 0, r: d * ring, class: 'tree-ring' + (d === 5 ? ' is-cap' : d === 6 ? ' is-key' : '') }, g);
    }
    for (const branch of layout.branches) {
      const a0 = ((branch.angle - 30) * Math.PI) / 180;
      const a1 = ((branch.angle + 30) * Math.PI) / 180;
      const r = 6.6 * ring;
      el('path', {
        d: 'M0 0 L' + Math.sin(a0) * r + ' ' + -Math.cos(a0) * r + ' A' + r + ' ' + r + ' 0 0 1 ' + Math.sin(a1) * r + ' ' + -Math.cos(a1) * r + ' Z',
        fill: branch.color,
        class: 'tree-wedge',
      }, g);
      el('line', {
        x1: Math.sin(a0) * ring * 0.6, y1: -Math.cos(a0) * ring * 0.6,
        x2: Math.sin(a0) * r, y2: -Math.cos(a0) * r,
        class: 'tree-divider',
      }, g);
    }
  }

  function drawLabels(g, layout, tree) {
    const ring = layout.ring;
    for (const branch of layout.branches) {
      const a = (branch.angle * Math.PI) / 180;
      const r = 7.05 * ring;
      const x = Math.sin(a) * r;
      const y = -Math.cos(a) * r;
      const label = el('g', { class: 'tree-branch-label', transform: 'translate(' + x + ' ' + y + ')' }, g);
      el('image', { href: iconUrl(branch.icon), x: -15, y: -40, width: 30, height: 30, class: 'tree-px' }, label);
      const name = el('text', { y: 8, fill: branch.color, class: 'tree-branch-name' }, label);
      name.textContent = branch.name;
      const spent = el('text', { y: 26, class: 'tree-branch-spent' }, label);
      spent.textContent = plural(tree.branchSpent[branch.id] || 0, 'point');
    }
  }

  function drawEdges(g, layout, tree) {
    for (const node of layout.nodes) {
      for (const parentId of node.req) {
        const parent = ctx.byId[parentId];
        if (!parent) continue;
        const color = colorOf(node);
        const parentOn = rankIn(tree.ranks, parentId) > 0;
        const childOn = rankIn(tree.ranks, node.id) > 0;
        const cls = parentOn && childOn ? 'is-lit' : parentOn ? 'is-open' : 'is-locked';
        const pr = NODE_R[parent.kind] || NODE_R.skill;
        const cr = NODE_R[node.kind] || NODE_R.skill;
        const dx = node.x - parent.x;
        const dy = node.y - parent.y;
        const len = Math.hypot(dx, dy) || 1;
        const line = el('line', {
          x1: parent.x + (dx / len) * pr,
          y1: parent.y + (dy / len) * pr,
          x2: node.x - (dx / len) * cr,
          y2: node.y - (dy / len) * cr,
          class: 'tree-edge ' + cls + (node.kind === 'rare' ? ' to-rare' : ''),
        }, g);
        if (cls !== 'is-locked') {
          line.style.stroke = color;
          line.style.color = color;
        }
      }
    }
  }

  function keystonePath(r) {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i + Math.PI / 8;
      pts.push((Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1));
    }
    return pts.join(' ');
  }

  function diamondPath(r) {
    return '0,' + -r + ' ' + r + ',0 0,' + r + ' ' + -r + ',0';
  }

  function drawNodes(g, layout, tree) {
    for (const node of layout.nodes) {
      const st = nodeState(node, tree);
      const color = colorOf(node);
      const r = NODE_R[node.kind] || NODE_R.skill;
      const pending = node.kind !== 'core' && pendingOn(node.id) > 0;
      const wrap = el('g', {
        class: 'tree-node is-' + st + ' kind-' + node.kind +
          (canBuy(node, tree) ? ' can-buy' : '') +
          (pending ? ' is-pending' : '') +
          (ctx.pinned === node.id ? ' is-selected' : ''),
        transform: 'translate(' + node.x + ' ' + node.y + ')',
        'data-node': node.id,
        tabindex: node.kind === 'core' ? '-1' : '0',
        role: 'button',
        'aria-label': node.name,
      }, g);
      wrap.style.setProperty('--node', color);
      el('circle', { r: r + 14, class: 'tree-node-hit' }, wrap);
      if (st === 'open' && tree.available > 0) el('circle', { r: r + 7, class: 'tree-node-pulse' }, wrap);
      if (node.kind === 'keystone') {
        el('polygon', { points: keystonePath(r), class: 'tree-node-shell' }, wrap);
        el('polygon', { points: keystonePath(r - 5), class: 'tree-node-inner' }, wrap);
      } else if (node.kind === 'rare') {
        el('polygon', { points: diamondPath(r + 5), class: 'tree-node-shell' }, wrap);
        el('polygon', { points: diamondPath(r), class: 'tree-node-inner' }, wrap);
      } else {
        el('circle', { r, class: 'tree-node-shell' }, wrap);
        el('circle', { r: r - 4, class: 'tree-node-inner' }, wrap);
      }
      if (node.kind === 'core') {
        el('image', { href: '/assets/Skills_icon.png', x: -14, y: -22, width: 28, height: 28, class: 'tree-px' }, wrap);
        const t = el('text', { y: 20, class: 'tree-core-text' }, wrap);
        t.textContent = tree.available;
        continue;
      }
      const size = ICON_SIZE[node.kind] || 40;
      el('image', { href: iconUrl(node.icon), x: -size / 2, y: -size / 2, width: size, height: size, class: 'tree-px tree-node-icon' }, wrap);
      if (node.kind === 'rare') {
        if (pending) el('circle', { cx: r + 2, cy: -r - 2, r: 5, class: 'tree-pending-dot' }, wrap);
        continue;
      }
      const rank = rankIn(tree.ranks, node.id);
      const badge = el('g', { class: 'tree-rank', transform: 'translate(0 ' + (r + 2) + ')' }, wrap);
      el('rect', { x: -15, y: -8, width: 30, height: 15, rx: 3 }, badge);
      const t = el('text', { y: 3.5 }, badge);
      t.textContent = rank + '/' + node.max;
    }
  }

  function drawTree() {
    const svg = ctx.root.querySelector('.tree-svg');
    const g = svg.querySelector('.tree-viewport');
    g.textContent = '';
    const layout = ctx.layout;
    const tree = ctx.view;
    drawBackdrop(el('g', {}, g), layout);
    drawEdges(el('g', {}, g), layout, tree);
    drawLabels(el('g', {}, g), layout, tree);
    drawNodes(el('g', {}, g), layout, tree);
    applyView();
  }

  // ---- Pan and zoom ----

  function stageBox() {
    return ctx.root.querySelector('.tree-stage').getBoundingClientRect();
  }

  // Phones open on the inner rings so the nodes are big enough to tap; Fit shows it all.
  function fitTarget(close) {
    const box = stageBox();
    const extent = (close && box.width < 640 ? 4.4 : 7.4) * ctx.layout.ring;
    const s = Math.min(box.width, box.height) / (extent * 2);
    return { s: Math.max(0.15, Math.min(1.6, s)), x: box.width / 2, y: box.height / 2 };
  }

  function fitView() {
    stopIntro();
    view = fitTarget();
    applyView();
  }

  // Opens small and eases in on the core until the whole tree fills the stage.
  function playIntro() {
    const end = fitTarget(true);
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      view = end;
      applyView();
      return;
    }
    const startS = end.s * 0.55;
    view = { s: startS, x: end.x, y: end.y };
    applyView();
    const t0 = performance.now();
    const frame = { id: 0 };
    const step = (now) => {
      if (!ctx || ctx.intro !== frame) return;
      const t = Math.min(1, (now - t0) / OPEN_MS);
      const k = 1 - Math.pow(1 - t, 3);
      view = { s: startS + (end.s - startS) * k, x: end.x, y: end.y };
      applyView();
      if (t < 1) frame.id = requestAnimationFrame(step);
      else ctx.intro = null;
    };
    ctx.intro = frame;
    frame.id = requestAnimationFrame(step);
  }

  function stopIntro() {
    if (!ctx || !ctx.intro) return;
    cancelAnimationFrame(ctx.intro.id);
    ctx.intro = null;
  }

  function applyView() {
    const g = ctx && ctx.root.querySelector('.tree-viewport');
    if (!g || !view) return;
    g.setAttribute('transform', 'translate(' + view.x + ' ' + view.y + ') scale(' + view.s + ')');
    if (ctx.pinned) placeTip();
  }

  function zoomAt(factor, px, py) {
    const s = Math.max(0.15, Math.min(2.6, view.s * factor));
    const k = s / view.s;
    view.x = px - (px - view.x) * k;
    view.y = py - (py - view.y) * k;
    view.s = s;
    applyView();
  }

  function nodeFromEvent(ev) {
    const nodeEl = ev.target.closest && ev.target.closest('[data-node]');
    return nodeEl ? ctx.byId[nodeEl.getAttribute('data-node')] : null;
  }

  function bindStage() {
    const stage = ctx.root.querySelector('.tree-stage');
    const svg = stage.querySelector('.tree-svg');
    const points = new Map();
    let drag = null;
    let pinch = null;

    const pinchSpan = () => {
      const [a, b] = Array.from(points.values());
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };

    svg.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      stopIntro();
      points.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (points.size === 2) {
        pinch = pinchSpan();
        drag = null;
        stage.classList.add('is-dragging');
        return;
      }
      if (points.size === 1) drag = { x: ev.clientX, y: ev.clientY, vx: view.x, vy: view.y, moved: false, id: ev.pointerId };
    });

    svg.addEventListener('pointermove', (ev) => {
      if (points.has(ev.pointerId)) points.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pinch && points.size === 2) {
        const now = pinchSpan();
        const box = stageBox();
        zoomAt(now.d / pinch.d, now.x - box.left, now.y - box.top);
        view.x += now.x - pinch.x;
        view.y += now.y - pinch.y;
        applyView();
        pinch = now;
        return;
      }
      if (drag && drag.id === ev.pointerId) {
        const dx = ev.clientX - drag.x;
        const dy = ev.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > (ev.pointerType === 'mouse' ? 4 : 9)) {
          drag.moved = true;
          svg.setPointerCapture(ev.pointerId);
          stage.classList.add('is-dragging');
          if (!ctx.pinned) hideTip();
        }
        if (drag.moved) {
          view.x = drag.vx + dx;
          view.y = drag.vy + dy;
          applyView();
          return;
        }
      }
      if (ev.pointerType !== 'mouse' || ctx.pinned) return;
      const node = nodeFromEvent(ev);
      if (node) showTip(node.id, ev);
      else hideTip();
    });

    const end = (ev) => {
      points.delete(ev.pointerId);
      if (pinch) {
        if (points.size < 2) pinch = null;
        if (!points.size) stage.classList.remove('is-dragging');
        return;
      }
      if (!drag || drag.id !== ev.pointerId) return;
      const moved = drag.moved;
      drag = null;
      stage.classList.remove('is-dragging');
      if (moved) return;
      const node = nodeFromEvent(ev);
      // Touch has no hover, so the first tap opens the card and the card holds the buttons.
      if (ev.pointerType !== 'mouse') {
        if (node && node.kind !== 'core') pin(node.id);
        else unpin();
        return;
      }
      if (node && node.kind !== 'core') addPoint(node);
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', (ev) => {
      points.delete(ev.pointerId);
      if (points.size < 2) pinch = null;
      drag = null;
      stage.classList.remove('is-dragging');
    });
    svg.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse' && !drag && !ctx.pinned) hideTip(); });
    svg.addEventListener('contextmenu', (ev) => {
      const node = nodeFromEvent(ev);
      if (!node) return;
      ev.preventDefault();
      if (!undoPoint(node)) flash('Only unsaved points can be taken back.', true);
    });
    svg.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      stopIntro();
      const box = stageBox();
      zoomAt(Math.exp(-ev.deltaY * 0.0015), ev.clientX - box.left, ev.clientY - box.top);
    }, { passive: false });
    svg.addEventListener('keydown', (ev) => {
      const node = nodeFromEvent(ev);
      if (!node || node.kind === 'core') return;
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        addPoint(node);
      } else if (ev.key === 'Backspace' || ev.key === 'Delete') {
        ev.preventDefault();
        undoPoint(node);
      }
    });
    stage.querySelectorAll('[data-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const which = btn.getAttribute('data-zoom');
        if (which === 'fit') return fitView();
        stopIntro();
        const box = stageBox();
        zoomAt(which === 'in' ? 1.25 : 0.8, box.width / 2, box.height / 2);
      });
    });
    const tip = stage.querySelector('.tree-tip');
    tip.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button');
      if (!btn || !ctx.pinned) return;
      const node = ctx.byId[ctx.pinned];
      if (btn.hasAttribute('data-tip-close')) return unpin();
      if (btn.hasAttribute('data-tip-add')) return addPoint(node);
      if (btn.hasAttribute('data-tip-undo')) return undoPoint(node);
    });
  }

  function lockReason(node, tree) {
    const gate = ctx.layout.gates[node.kind];
    const parentsOn = node.req.some((id) => rankIn(tree.ranks, id) > 0);
    if (!parentsOn) {
      const names = node.req.map((id) => ctx.byId[id] && ctx.byId[id].name).filter(Boolean);
      return 'Needs a point in ' + (names.length > 1 ? names.slice(0, -1).join(', ') + ' or ' + names[names.length - 1] : names[0]) + '.';
    }
    if (gate) return 'Needs ' + gate + ' points in ' + branchOf(node.branch).name + ' (' + (tree.branchSpent[node.branch] || 0) + ' now).';
    return 'Locked.';
  }

  // ---- Node card (hover on desktop, pinned on touch) ----

  function pin(id) {
    ctx.pinned = id;
    renderTip(true);
    drawTree();
  }

  function unpin() {
    if (!ctx.pinned) return hideTip();
    ctx.pinned = null;
    hideTip();
    drawTree();
  }

  function renderTip(force) {
    const tip = ctx.root.querySelector('.tree-tip');
    const id = ctx.pinned;
    if (!tip || !id) return;
    const key = id + '|' + ctx.rev;
    if (force || tip.getAttribute('data-key') !== key) {
      tip.setAttribute('data-key', key);
      tip.innerHTML = tipHtml(ctx.byId[id], ctx.view, true);
    }
    tip.classList.add('is-on', 'is-pinned');
    placeTip();
  }

  function placeTip() {
    const tip = ctx.root.querySelector('.tree-tip');
    const node = ctx.byId[ctx.pinned];
    if (!tip || !node || !view) return;
    const box = stageBox();
    if (box.width < 640) {
      tip.style.transform = '';
      return;
    }
    const w = tip.offsetWidth || 280;
    const h = tip.offsetHeight || 160;
    const nx = view.x + node.x * view.s;
    const ny = view.y + node.y * view.s;
    let x = nx + 28;
    if (x + w > box.width - 8) x = nx - w - 28;
    const y = Math.min(box.height - h - 8, Math.max(8, ny - h / 2));
    tip.style.transform = 'translate(' + Math.max(8, x) + 'px,' + y + 'px)';
  }

  function showTip(id, ev) {
    const node = ctx.byId[id];
    const tip = ctx.root.querySelector('.tree-tip');
    if (!node || !tip) return;
    const key = id + '|' + ctx.rev;
    if (tip.getAttribute('data-key') !== key) {
      tip.setAttribute('data-key', key);
      tip.innerHTML = tipHtml(node, ctx.view, false);
    }
    tip.classList.remove('is-pinned');
    const box = stageBox();
    const w = tip.offsetWidth || 260;
    const h = tip.offsetHeight || 120;
    let x = ev.clientX - box.left + 18;
    let y = ev.clientY - box.top + 14;
    if (x + w > box.width - 8) x = ev.clientX - box.left - w - 18;
    if (y + h > box.height - 8) y = box.height - h - 8;
    tip.style.transform = 'translate(' + Math.max(8, x) + 'px,' + Math.max(8, y) + 'px)';
    tip.classList.add('is-on');
  }

  function hideTip() {
    const tip = ctx && ctx.root.querySelector('.tree-tip');
    if (tip) tip.classList.remove('is-on', 'is-pinned');
  }

  function tipHtml(node, tree, pinned) {
    if (node.kind === 'core') {
      return '<p class="tree-tip-name">' + escapeHtml(node.name) + '</p>' +
        '<p class="tree-tip-body">' + escapeHtml(node.text) + '</p>' +
        '<p class="tree-tip-foot">' + tree.available + ' unspent · next point at combat ' + tree.nextPointAt + '</p>';
    }
    const rank = rankIn(tree.ranks, node.id);
    const unsaved = pendingOn(node.id);
    const kicker = node.kind === 'rare'
      ? 'Rare · between ' + rareSides(node)
      : (node.kind === 'capstone' ? 'Capstone · ' : node.kind === 'keystone' ? 'Keystone · ' : '') + branchOf(node.branch).name;
    const per = node.perRank.map((line) => '<li>' + escapeHtml(line) + '</li>').join('');
    const now = rank > 1 && node.max > 1
      ? '<p class="tree-tip-now">At rank ' + rank + ': ' + escapeHtml(scaled(node, rank)) + '</p>'
      : '';
    const rareNote = node.kind === 'rare' ? '<p class="tree-tip-note">Opens from either side. Counts toward neither branch.</p>' : '';
    const unsavedNote = unsaved > 0 ? ' <em>+' + unsaved + ' unsaved</em>' : '';
    const buyable = rank < node.max && tree.open.indexOf(node.id) >= 0 && tree.available > 0;
    let status;
    if (rank >= node.max) status = '<p class="tree-tip-foot is-max">Maxed</p>';
    else if (tree.open.indexOf(node.id) < 0) status = '<p class="tree-tip-foot is-locked">' + escapeHtml(lockReason(node, tree)) + '</p>';
    else if (tree.available > 0) status = pinned ? '' : '<p class="tree-tip-foot is-buy">Click to add rank ' + (rank + 1) + (unsaved > 0 ? ' · right-click to take one back' : '') + '</p>';
    else status = '<p class="tree-tip-foot">No points left. Next at combat ' + tree.nextPointAt + '.</p>';
    if (!pinned && rank >= node.max && unsaved > 0) status = '<p class="tree-tip-foot is-max">Maxed · right-click to take one back</p>';
    const actions = pinned
      ? '<div class="tree-tip-actions">' +
          (unsaved > 0 ? '<button type="button" class="tree-tip-undo" data-tip-undo>Take back</button>' : '') +
          (buyable ? '<button type="button" class="tree-tip-add" data-tip-add>+ Add point <span>' + (rank + 1) + '/' + node.max + '</span></button>' : '') +
        '</div>'
      : '';
    const close = pinned ? '<button type="button" class="tree-tip-close" data-tip-close aria-label="Close">×</button>' : '';
    return close +
      '<p class="tree-tip-kicker" style="color:' + colorOf(node) + '">' + escapeHtml(kicker) + '</p>' +
      '<p class="tree-tip-name">' + escapeHtml(node.name) + ' <span>' + rank + '/' + node.max + unsavedNote + '</span></p>' +
      '<p class="tree-tip-label">' + (node.max > 1 ? 'Each rank' : 'Grants') + '</p>' +
      '<ul class="tree-tip-fx">' + per + '</ul>' + now + rareNote + status + actions;
  }

  // "+1% melee accuracy" at rank 3 reads "+3% melee accuracy".
  function scaled(node, rank) {
    return node.perRank.map((line) => line.replace(/(\d+(?:\.\d+)?)/, (n) => String(Math.round(Number(n) * rank * 10) / 10))).join(', ');
  }

  // ---- Side panel and save bar ----

  function sideHtml(spoop, tree) {
    const into = spoop.combat - (tree.earned * tree.every);
    const pct = Math.max(0, Math.min(100, (into / tree.every) * 100));
    const combat = tree.combat;
    const style = combat.tree.style === 'ranged' ? 'Ranged' : combat.tree.style === 'magic' ? 'Magic' : 'Melee';
    const rows = STAT_ROWS.map(([key, label, fmt]) => {
      const a = combat.base[key];
      const b = combat.tree[key];
      const diff = Math.round((b - a) * 10) / 10;
      const better = key === 'attack' ? diff < 0 : diff > 0;
      const cls = diff === 0 ? '' : better ? ' is-up' : ' is-down';
      const delta = diff === 0 ? '' : (diff > 0 ? '+' : '') + (key === 'attack' ? diff.toFixed(1) + 's' : key === 'crit' ? diff + '%' : diff);
      return '<tr><th>' + label + '</th><td>' + fmt(a) + '</td><td class="' + cls.trim() + '">' + fmt(b) + '</td><td class="tree-delta' + cls + '">' + delta + '</td></tr>';
    }).join('');
    const branches = ctx.layout.branches.map((b) => {
      const n = tree.branchSpent[b.id] || 0;
      const w = Math.min(100, (n / ctx.layout.gates.keystone) * 100);
      return '<li><span class="tree-dot" style="background:' + b.color + '"></span><span class="tree-bname">' + escapeHtml(b.name) + '</span>' +
        '<span class="tree-bbar"><i style="width:' + w + '%;background:' + b.color + '"></i><em style="left:' + (ctx.layout.gates.capstone / ctx.layout.gates.keystone) * 100 + '%"></em></span>' +
        '<strong>' + n + '</strong></li>';
    }).join('');
    const bonuses = tree.bonuses.length
      ? tree.bonuses.map((group) =>
        '<div class="tree-bonus-group"><p style="color:' + group.color + '">' + escapeHtml(group.name) + '</p><ul>' +
          group.lines.map((line) => '<li>' + escapeHtml(line) + '</li>').join('') + '</ul></div>'
      ).join('')
      : '<p class="tree-empty">No points spent yet. Tap or click a glowing skill next to the center to start.</p>';
    const soon = tree.live
      ? ''
      : '<section class="tree-card tree-soon">' +
          '<p class="tree-card-title">Not switched on yet</p>' +
          '<p class="tree-soon-body">Spend and save your points now. They start working in fights, XP, and gold when skill trees go live.</p>' +
        '</section>';
    const savedAny = spentIn(tree.saved) > 0;
    const resets = !tree.unlimitedResets && tree.live
      ? '<section class="tree-card">' +
          '<p class="tree-card-title">Resets <span>' + tree.resetsLeft + ' of ' + tree.resetLimit + ' left</span></p>' +
          '<button type="button" class="tree-reset" data-tree-reset' + (tree.canReset && savedAny ? '' : ' disabled') + '>' +
            (tree.resetsLeft > 0 ? 'Reset tree' : 'No resets left') +
          '</button>' +
          '<p class="tree-note">Refunds every saved point. Each spoop gets ' + tree.resetLimit + ' resets in total.</p>' +
        '</section>'
      : '';
    const local = tree.unlimitedResets
      ? '<section class="tree-card tree-local">' +
          '<p class="tree-card-title">Local testing</p>' +
          '<button type="button" class="tree-reset" data-tree-reset' + (savedAny ? '' : ' disabled') + '>Reset saved tree</button>' +
          '<p class="tree-note">Resets are unlimited here. Used ' + plural(tree.resets, 'time') + '.</p>' +
          '<div class="tree-every" role="group" aria-label="Tree effects">' +
            '<span>Effects in game</span>' +
            '<button type="button" data-tree-live="0" class="' + (tree.live ? '' : 'is-on') + '">Off</button>' +
            '<button type="button" data-tree-live="1" class="' + (tree.live ? 'is-on' : '') + '">On</button>' +
          '</div>' +
          '<p class="tree-note">Live site stays off until SPOOP_TREE_LIVE=1 is set.</p>' +
        '</section>'
      : '';
    const statNote = tree.pending > 0
      ? 'Save to see your new points here. '
      : '';
    return soon +
      '<section class="tree-card tree-points">' +
        '<p class="tree-points-big"><strong>' + tree.available + '</strong><span>skill point' + (tree.available === 1 ? '' : 's') + ' to spend</span></p>' +
        '<p class="tree-points-sub">' + tree.earned + ' earned · ' + tree.spent + ' spent · one every ' + tree.every + ' combat levels</p>' +
        '<div class="tree-next"><span style="width:' + pct + '%"></span></div>' +
        '<p class="tree-points-sub">Combat ' + spoop.combat + ' · next point at ' + tree.nextPointAt + '</p>' +
      '</section>' +
      local +
      resets +
      '<section class="tree-card">' +
        '<p class="tree-card-title">What the tree adds <span>' + style + ', saved build</span></p>' +
        '<table class="tree-stats"><thead><tr><th></th><th>Without</th><th>With</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<p class="tree-note">' + statNote + 'Melee, ranged, and magic points only count while that style is in hand.</p>' +
      '</section>' +
      '<section class="tree-card">' +
        '<p class="tree-card-title">Points by branch <span>capstone ' + ctx.layout.gates.capstone + ' · keystone ' + ctx.layout.gates.keystone + '</span></p>' +
        '<ul class="tree-branches">' + branches + '</ul>' +
      '</section>' +
      '<section class="tree-card">' +
        '<p class="tree-card-title">Bonuses <span>' + (tree.pending > 0 ? 'includes unsaved points' : tree.live ? '' : 'start when trees go live') + '</span></p>' + bonuses +
      '</section>';
  }

  function drawSide() {
    const side = ctx.root.querySelector('.tree-side');
    const scroll = side.scrollTop;
    side.innerHTML = sideHtml(ctx.spoop, ctx.view);
    side.scrollTop = scroll;
    const reset = side.querySelector('[data-tree-reset]');
    if (reset) {
      reset.addEventListener('click', () => {
        const tree = ctx.view;
        const cost = tree.unlimitedResets ? '' : ' This uses 1 of your ' + tree.resetsLeft + ' resets left.';
        if (!window.confirm('Reset ' + ctx.spoop.name + "'s saved skill tree and refund every point?" + cost)) return;
        act({ op: 'reset' }, () => 'Tree reset. Points refunded.');
      });
    }
    side.querySelectorAll('[data-tree-live]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const live = btn.getAttribute('data-tree-live') === '1';
        if (live === !!ctx.view.live) return;
        act({ op: 'live', live }, () => live ? 'Tree effects on for this preview.' : 'Tree effects off.');
      });
    });
  }

  function drawSave() {
    if (!ctx || !ctx.view) return;
    const bar = ctx.root.querySelector('.tree-save');
    const n = ctx.view.pending;
    bar.classList.toggle('has-pending', n > 0);
    bar.innerHTML =
      '<p class="tree-save-info">' + (n > 0
        ? '<strong>' + n + '</strong> unsaved point' + (n === 1 ? '' : 's')
        : 'All points saved') + '</p>' +
      '<div class="tree-save-actions">' +
        (n > 0 ? '<button type="button" class="tree-discard" data-tree-discard' + (ctx.busy ? ' disabled' : '') + '>Discard</button>' : '') +
        '<button type="button" class="tree-save-btn" data-tree-save' + (n > 0 && !ctx.busy ? '' : ' disabled') + '>' +
          (ctx.busy ? 'Saving…' : n > 0 ? 'Save ' + plural(n, 'point') : 'Saved') +
        '</button>' +
      '</div>';
    const save = bar.querySelector('[data-tree-save]');
    save.addEventListener('click', saveDraft);
    const discard = bar.querySelector('[data-tree-discard]');
    if (discard) discard.addEventListener('click', discardDraft);
  }

  function drawHead() {
    const spoop = ctx.spoop;
    const tree = ctx.view;
    const head = ctx.root.querySelector('.tree-head-title');
    head.innerHTML = '<h2>' + escapeHtml(spoop.name) + '’s skill tree</h2>' +
      '<p>Combat ' + spoop.combat + ' · ' + tree.spent + ' of ' + tree.earned + ' points spent' + (tree.live ? '' : ' · not live yet') + '</p>';
    const badge = ctx.root.querySelector('.tree-head-points');
    badge.innerHTML = '<strong>' + tree.available + '</strong><span>available</span>';
    badge.classList.toggle('has-points', tree.available > 0);
  }

  function redraw() {
    ctx.view = buildView();
    ctx.rev += 1;
    drawHead();
    drawSide();
    drawSave();
    drawTree();
    if (ctx.pinned) renderTip(true);
  }

  // ---- Open, refresh, close ----

  function onKey(ev) {
    if (ev.key !== 'Escape') return;
    if (ctx && ctx.pinned) return unpin();
    requestClose();
  }

  function onBeforeUnload(ev) {
    if (!ctx || !ctx.view || ctx.view.pending <= 0) return;
    ev.preventDefault();
    ev.returnValue = '';
  }

  function requestClose() {
    if (!ctx) return;
    const n = ctx.view ? ctx.view.pending : 0;
    if (n > 0 && !window.confirm('You have ' + plural(n, 'unsaved point') + '. Close without saving?')) return;
    close();
  }

  function close() {
    if (!ctx) return;
    stopIntro();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', ctx.onResize);
    window.removeEventListener('beforeunload', onBeforeUnload);
    ctx.overlay.remove();
    document.body.classList.remove('tree-lock');
    ctx = null;
  }

  function open(state, name, onState) {
    if (ctx) close();
    const spoop = findSpoop(state, name);
    if (!spoop || !spoop.tree || !state.skillTree) return;
    const overlay = document.createElement('div');
    overlay.className = 'roll-overlay tree-overlay';
    overlay.innerHTML =
      '<div class="tree-modal" role="dialog" aria-modal="true" aria-label="Skill tree">' +
        '<header class="tree-head">' +
          '<div class="tree-head-title"></div>' +
          '<div class="tree-head-points"></div>' +
          '<button type="button" class="tree-close" aria-label="Close skill tree">×</button>' +
        '</header>' +
        '<div class="tree-body">' +
          '<div class="tree-stage">' +
            '<svg class="tree-svg"><g class="tree-viewport"></g></svg>' +
            '<div class="tree-zoom">' +
              '<button type="button" data-zoom="in" aria-label="Zoom in">+</button>' +
              '<button type="button" data-zoom="out" aria-label="Zoom out">−</button>' +
              '<button type="button" data-zoom="fit">Fit</button>' +
            '</div>' +
            '<p class="tree-hint">Drag to pan · scroll to zoom · click to add a point · right-click to take back an unsaved one</p>' +
            '<p class="tree-hint-touch">Drag to pan · pinch to zoom · tap a skill to see it</p>' +
            '<div class="tree-tip" role="tooltip"></div>' +
            '<div class="tree-flash" aria-live="polite"></div>' +
          '</div>' +
          '<div class="tree-save"></div>' +
          '<aside class="tree-side"></aside>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    document.body.classList.add('tree-lock');
    const byId = {};
    for (const node of state.skillTree.nodes) byId[node.id] = node;
    ctx = {
      overlay,
      root: overlay.querySelector('.tree-modal'),
      name,
      spoop,
      layout: state.skillTree,
      byId,
      draft: Object.assign({}, spoop.tree.ranks || {}),
      view: null,
      pinned: null,
      onState: onState || function () {},
      busy: false,
      rev: 0,
      intro: null,
      onResize: () => { if (ctx) applyView(); },
    };
    overlay.addEventListener('pointerdown', (ev) => { if (ev.target === overlay) requestClose(); });
    overlay.querySelector('.tree-close').addEventListener('click', requestClose);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', ctx.onResize);
    window.addEventListener('beforeunload', onBeforeUnload);
    bindStage();
    ctx.view = buildView();
    drawHead();
    drawSide();
    drawSave();
    playIntro();
    drawTree();
  }

  // New world from the server. Unsaved points stay on top of whatever is saved now.
  function refresh(state) {
    if (!ctx || !state || !state.spoops) return;
    const spoop = findSpoop(state, ctx.name);
    if (!spoop || !spoop.tree) return;
    const wasSaved = spentIn(ctx.spoop.tree.ranks || {});
    ctx.spoop = spoop;
    ctx.layout = state.skillTree || ctx.layout;
    const saved = spoop.tree.ranks || {};
    const draft = Object.assign({}, ctx.draft);
    for (const id of Object.keys(draft)) if (!ctx.byId[id]) delete draft[id];
    for (const [id, rank] of Object.entries(saved)) if ((draft[id] || 0) < rank) draft[id] = rank;
    // A reset or an overspent draft starts over from the saved build.
    if (spentIn(saved) < wasSaved || spentIn(draft) > spoop.tree.earned) ctx.draft = Object.assign({}, saved);
    else ctx.draft = draft;
    prune(ctx.draft);
    redraw();
  }

  window.SpoopTree = {
    open,
    refresh,
    close,
    isOpen: () => !!ctx,
  };
})();
