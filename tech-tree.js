/* tech-tree.js —— 科技树 UI + 效果落地 + 一键开包 + 老太太/老爷爷自动化 */
(function () {
  'use strict';
  const M = window.TechModel, HA = window.HA;
  if (!M || !HA) { console.warn('[科技树] 桥或模型未就绪'); return; }

  // ?reset=1：清掉存档回到 1 级
  try {
    if (new URLSearchParams(location.search).has('reset')) {
      localStorage.removeItem('human-archive-pixel-2');
      localStorage.removeItem('human-archive-tech-1');
      location.replace(location.pathname);
    }
  } catch { }

  const $ = (id) => document.getElementById(id);
  const level = () => (HA.save.level && HA.save.level.lv) | 0;
  const BASE_CHARGE = HA.LEVEL_CHARGE.slice();
  const BASE_CD = 300000, BASE_SHELF = 900000;
  const SSR = 3, UR = 4;

  let state = M.sanitize(read());
  function read() { try { return JSON.parse(localStorage.getItem(M.SAVE_KEY) || 'null'); } catch { return null; } }
  function save() { try { localStorage.setItem(M.SAVE_KEY, JSON.stringify(state)); } catch { } }

  /* ---------------- 效果 → 本体 ---------------- */
  const eff = () => M.effects(state, { baseCd: BASE_CD, shelfMs: BASE_SHELF });
  function applyEffects() {
    const e = eff();
    for (let i = 0; i < BASE_CHARGE.length; i++) HA.LEVEL_CHARGE[i] = BASE_CHARGE[i] + e.exp;
    return e;
  }
  HA.baseCd = () => eff().baseCd * BASE_CD;
  HA.giftBonus = () => eff().gift;
  HA.shelfMs = () => eff().shelf * BASE_SHELF;
  HA.openDelay = () => eff().openDelay;
  HA.fastOpen = () => eff().openDelay === 0;
  HA.chestExtra = () => (Math.random() < eff().chestChance ? 1 : 0);
  HA.chestSpeed = () => eff().chestSpeed;
  HA.chestQuiet = () => state.levels.chestOpt >= 4; // 4 级以上宝箱不开音效
  HA.skipFx = (tier) => tier <= eff().skipTier;
  // 卡片展示：低稀有度直接按 N 展示（无特效），SSR/UR 按等级加速
  HA.ceremonyTier = (tier) => (tier <= eff().skipTier ? 0 : tier);
  HA.ceremonySpeed = (tier) => {
    const e = eff();
    if (tier === SSR && e.animLevel >= 4) return 0.5;
    if (tier === UR && e.animLevel >= 5) return 0.5;
    return 1;
  };
  HA.presentPack = (people, key) => {
    if (!eff().direct || !people || !people.length) return false;
    const best = Math.max(...people.map((p) => p.tier));
    if (best >= SSR) return false;               // SSR / UR 仍走本体演出
    try { showCards(people, key, 1, 'grid'); } catch (e) { return false; }
    return true;
  };
  HA.onTrophy = () => { state.trophy++; save(); updateBadge(); if (!section.hidden) render(); toast('成就达成 · 技能点 +1'); };
  applyEffects();

  /* ---------------- 图标 ---------------- */
  const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ART = {
    exp: S('<path d="M12 20V7"/><path d="m7.5 11.5 4.5-4.5 4.5 4.5"/><path d="M6 20h12"/>'),
    market: S('<path d="M4 9h16l-1.2 9.5a2 2 0 0 1-2 1.5H7.2a2 2 0 0 1-2-1.5z"/><path d="M8 9V7a4 4 0 0 1 8 0v2"/>'),
    speed: S('<path d="M13 3 5 13h5l-1 8 8-10h-5z"/>'),
    speed2: S('<path d="M12 3 6 12h4l-1 9 8-11h-4z"/><path d="M18 4h3M19 8h2"/>'),
    auto: S('<circle cx="12" cy="7" r="3"/><path d="M5 20c0-3.3 3.1-6 7-6s7 2.7 7 6"/><path d="M9.5 6.2h.01M14.5 6.2h.01"/>'),
    grandpa: S('<circle cx="12" cy="7" r="3"/><path d="M5 20c0-3.3 3.1-6 7-6s7 2.7 7 6"/><path d="M9 9.5c1 1 5 1 6 0"/><path d="M8.5 5h7"/>'),
    pack: S('<rect x="4" y="6" width="11" height="14" rx="2"/><path d="M18 4v9M15 7h6"/>'),
    multi: S('<rect x="3" y="9" width="12" height="12" rx="2"/><path d="M7 5h10a2 2 0 0 1 2 2v10"/>'),
    fast: S('<path d="M11 2 8 12h4l-1 10"/><path d="M19 4l-3 8h4l-2 8"/>'),
    fast2: S('<path d="M10 3 7 12h4l-1 9"/><path d="M18 5l-2 7h3l-2 7"/><path d="M21 4h-2"/>'),
    chest: S('<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 13h18"/><path d="M12 9v4"/><path d="M6 9V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/>'),
    chest2: S('<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 13h18"/><path d="M12 9v4"/><path d="M9 4h6"/><path d="M17 4l2-2M19 6l2-1"/>'),
    shelf: S('<path d="M3 8h18M3 15h18"/><path d="M6 8v7M18 8v7"/><path d="M5 22h14"/>'),
    show: S('<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    rage: S('<path d="M12 3c3 4 6 6.5 6 10a6 6 0 0 1-12 0c0-2 1-3.5 2.5-5"/><path d="M9.5 15.5h.01M14.5 15.5h.01"/><path d="M9 18.6c1 1 5 1 6 0"/>'),
    rage2: S('<path d="M12 3c3 4 6 6.5 6 10a6 6 0 0 1-12 0c0-2 1-3.5 2.5-5"/><path d="M9 15.5h.01M14 15.5h.01"/><path d="M8 18.2c1.2 1.4 6.8 1.4 8 0"/>'),
    cart: S('<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.2 10.2A2 2 0 0 0 9.2 16h8.2a2 2 0 0 0 2-1.6L21 8H6"/><path d="M9 12h9"/>'),
    blank: S('<path d="M9.5 9a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1 1-1.1 1.8v.4"/><circle cx="12" cy="17.4" r="1.1" fill="currentColor"/>'),
  };
  const sizeOf = (node) => (node.big ? 84 : M.LAYOUT.node);

  /* ---------------- 视图 ---------------- */
  const main = document.querySelector('#frame>main');
  const nav = document.querySelector('.home-entries');

  const section = document.createElement('section');
  section.className = 'tech';
  section.id = 'techView';
  section.hidden = true;
  section.innerHTML = `
    <h2 id="techTitle">科技树</h2>
    <div class="tw-head">
      <div class="tw-points"><b id="twAvail">0</b><span>技能点</span></div>
      <div class="tw-meta">
        <p id="twTotal">总 0 点 · 已用 0 点 · 等级 1</p>
        <p id="twEffect">当前：卡牌 exp +0</p>
      </div>
    </div>
    <div class="tw-board" id="twBoard">
      <div class="tw-canvas" id="twCanvas"><svg class="tw-wires" id="twWires" aria-hidden="true"></svg></div>
    </div>
    <div class="tw-auto" id="twAuto" hidden></div>
    <div class="tw-actions" id="twActions" hidden><button type="button" class="tw-batch-btn" id="twBatch">一键开包</button></div>
    <p class="tw-foot">每升 1 级 +1 技能点，每达成一个成就 +1。下面一行要上面那格 ≥3 级；第一行右边的要左边那格 ≥2 级。</p>
    <button type="button" class="tw-reset" id="twReset">重置测试存档（回到 1 级）</button>`;
  main.appendChild(section);
  const board = $('twBoard'), canvasDom = $('twCanvas'), wires = $('twWires');

  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'entry'; btn.id = 'techButton';
  btn.innerHTML = `<span class="entry-icon" data-entry="tech">${S('<path d="M12 4v5M12 9 7 13M12 9l5 4"/><circle cx="12" cy="3.4" r="1.6"/><circle cx="6.4" cy="15" r="1.6"/><circle cx="17.6" cy="15" r="1.6"/><path d="M12 9v9"/><circle cx="12" cy="19.6" r="1.6"/>')}<i class="entry-badge" id="twBadge" hidden></i></span><span>科技</span>`;
  nav.insertBefore(btn, $('marketButton') || null);
  const fitNav = () => {
    const n = [...nav.children].filter((el) => !el.hidden).length;
    const want = `repeat(${n},1fr)`;
    if (nav.style.gridTemplateColumns !== want) nav.style.gridTemplateColumns = want;
  };
  new MutationObserver(fitNav).observe(nav, { attributes: true, subtree: true, childList: true });
  fitNav();
  HA.views.tech = section; HA.tabIds.tech = 'techButton'; HA.tabScroll.tech = 0;

  /* ---------------- 坐标 ---------------- */
  const GX = M.LAYOUT.gapX, GY = M.LAYOUT.gapY, PAD_TOP = 52, PAD_BOTTOM = 100, padX = 40;
  const centerOf = (node) => ({ x: padX + node.col * GX, y: PAD_TOP + node.row * GY });
  const contentSize = () => ({ w: 3 * GX + 84, h: 5 * GY + 84 });
  const STATE_TXT = { maxed: '已满级', ready: '可升级', poor: '技能点不足', locked: '前置未达成' };
  const ARROW = (id, color) => `<marker id="${id}" markerWidth="11" markerHeight="11" refX="10" refY="5.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L11 5.5 L0 11 Z" fill="${color}"/></marker>`;

  /* ---------------- 渲染 ---------------- */
  function render() {
    const lv = level(), total = M.totalPoints(lv, state.trophy), avail = M.available(state, lv), e = eff();
    $('twAvail').textContent = avail;
    $('twTotal').textContent = `总 ${total} 点（成就 ${state.trophy}）· 已用 ${state.spent} 点 · 等级 ${lv}`;
    $('twEffect').textContent = `当前：卡牌 exp +${e.exp}`;

    const c = contentSize();
    const w = Math.max(c.w + padX + 18, board.clientWidth || 0);
    const h = Math.max(c.h + PAD_TOP + PAD_BOTTOM, board.clientHeight || 0) + 60;
    canvasDom.style.width = w + 'px'; canvasDom.style.height = h + 'px';
    wires.style.width = w + 'px'; wires.style.height = h + 'px';

    let html = `<defs>${ARROW('twAOff', '#8d879c')}${ARROW('twAOn', '#d9b167')}</defs>`;
    for (const node of M.NODES) {
      const req = M.reqOf(node)[0];
      if (!req) continue;
      const a = centerOf(M.byId[req.id]), b = centerOf(node);
      const an = sizeOf(M.byId[req.id]) / 2, bn = sizeOf(node) / 2;
      const on = M.levelOf(state, req.id) >= req.need;
      let d;
      if (a.y === b.y) { const dir = Math.sign(b.x - a.x) || 1; d = `M${a.x + dir * an} ${a.y} H${b.x - dir * bn}`; }
      else { const dir = Math.sign(b.y - a.y) || 1; d = `M${a.x} ${a.y + dir * an} V${b.y - dir * bn}`; }
      html += `<path class="wire${on ? ' on' : ''}" d="${d}" marker-end="url(#${on ? 'twAOn' : 'twAOff'})"/>`;
    }
    wires.setAttribute('viewBox', `0 0 ${w} ${h}`);
    wires.innerHTML = html;

    canvasDom.querySelectorAll('.tnode').forEach((el) => el.remove());
    for (const node of M.NODES) {
      const st = M.nodeState(state, node, avail);
      const lvNow = M.levelOf(state, node.id), max = M.maxLevel(node);
      const p = centerOf(node), size = sizeOf(node);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'tnode' + (node.big ? ' is-big' : '');
      el.dataset.id = node.id; el.dataset.state = st;
      el.style.cssText = `left:${p.x - size / 2}px;top:${p.y - size / 2}px;width:${size}px;height:${size}px`;
      el.innerHTML = `
        <span class="tnode-art">${ART[node.icon] || ART.blank}</span>
        ${max > 1 ? `<b class="tnode-badge" data-lv="${lvNow}">${lvNow || ''}</b>` : ''}
        <span class="tnode-name">${node.name}</span>
        ${max > 1 ? `<span class="tnode-pips">${Array.from({ length: max }, (_, i) => `<i class="${i < lvNow ? 'on' : ''}"></i>`).join('')}</span>` : ''}`;
      canvasDom.appendChild(el);
    }
    renderAuto(); renderSpawn(); syncQuick(); updateBadge();
  }

  function renderAuto() {
    const e = eff(), box = $('twAuto');
    const lines = [];
    if (e.grannies) lines.push(`老太太 <b>${e.grannies}</b> 个 · 每 <b>${Math.round(e.grannyMs / 1000)}</b>s 开 1 包 · 已开 <b>${state.auto.opened}</b>${state.pause.granny ? ' · <b>已暂停</b>' : ''}${e.rage ? ` · 暴走 ${Math.round(e.rage * 100)}%` : ''}`);
    if (e.autoclaim) lines.push('市场：货架刷新后自动领取');
    if (e.grandpas) lines.push(`老爷爷 <b>${e.grandpas}</b> 个 · 每 <b>${Math.round(e.grandpaMs / 1000)}</b>s 生成 1 包 · 已生成 <b>${state.auto.made}</b>${state.pause.grandpa ? ' · <b>已暂停</b>' : ''}${e.genRage ? ` · 暴走 ${Math.round(e.genRage * 100)}%` : ''}`);
    box.hidden = !lines.length;
    if (lines.length) box.innerHTML = lines.join('<br>');
    const act = $('twActions');
    if (!e.multi) { act.hidden = true; return; }
    act.hidden = false;
    const owned = HA.save.packs[HA.save.currentPack] || 0;
    $('twBatch').textContent = `一键开包（最多 ${Math.min(e.multi, owned)} 包）`;
    $('twBatch').disabled = owned < 1;
  }

  function renderSpawn() {
    const e = eff();
    layoutSprites(grannyLayer, e.grannies, 'left', 96, state.pause.granny);
    layoutSprites(grandpaLayer, e.grandpas, 'right', 96, state.pause.grandpa);
    updateTimers();
  }

  function updateBadge() {
    const badge = $('twBadge');
    if (!badge) return;
    const pts = M.available(state, level());
    const n = M.NODES.filter((node) => M.nodeState(state, node, pts) === 'ready').length;
    badge.textContent = n; badge.hidden = !n;
    btn.classList.toggle('nudge', n > 0);
  }

  /* ---------------- 弹窗 ---------------- */
  const modal = document.createElement('div');
  modal.className = 'tw-modal'; modal.id = 'twModal'; modal.hidden = true;
  modal.innerHTML = `
    <div class="tw-sheet" role="dialog" aria-modal="true">
      <div class="tw-sheet-head">
        <span class="tw-sheet-icon" id="twMIcon"></span>
        <span class="tw-sheet-titles"><b id="twMName"></b><small id="twMLevel"></small></span>
        <button type="button" class="tw-sheet-x" data-act="cancel" aria-label="关闭">✕</button>
      </div>
      <div class="tw-sheet-body">
        <div class="tw-row"><span>当前效果</span><b id="twMNow"></b></div>
        <div class="tw-row"><span>升级后</span><b id="twMNext" class="next"></b></div>
        <div class="tw-row"><span>消耗</span><b id="twMCost"></b></div>
      </div>
      <div class="tw-sheet-actions">
        <button type="button" class="tw-btn ghost" data-act="cancel">取消</button>
        <button type="button" class="tw-btn primary" data-act="upgrade" id="twMUp">升级</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  let modalId = null;
  const openModal = (id) => { modalId = id; renderModal(); modal.hidden = false; requestAnimationFrame(() => modal.classList.add('in')); };
  const closeModal = () => { modal.classList.remove('in'); modal.hidden = true; modalId = null; };

  function renderModal() {
    const node = M.byId[modalId]; if (!node) return;
    const lv = M.levelOf(state, node.id), max = M.maxLevel(node), pts = M.available(state, level());
    const st = M.nodeState(state, node, pts), cost = M.costAt(node, lv), ctx = eff();
    $('twMIcon').innerHTML = ART[node.icon] || ART.blank;
    $('twMName').textContent = node.name;
    $('twMLevel').textContent = `Lv.${lv} / ${max}`;
    $('twMNow').textContent = M.effectOf(node, lv, ctx);
    $('twMNext').textContent = lv >= max ? '已满级' : M.effectOf(node, lv + 1, ctx);
    $('twMCost').textContent = lv < max ? `${cost} 点（你有 ${pts} 点）` : '—';
    const up = $('twMUp');
    up.disabled = st !== 'ready';
    if (st === 'ready') up.textContent = '升级';
    else if (st === 'maxed') up.textContent = '已满级';
    else if (st === 'poor') up.textContent = `还差 ${cost - pts} 点`;
    else { const r = M.reqBlocked(state, node); up.textContent = r ? `需「${M.byId[r.id].name}」${r.need} 级` : '未达成'; }
  }

  modal.addEventListener('click', (ev) => {
    const act = ev.target.closest('[data-act]');
    if (!act) { if (ev.target === modal) closeModal(); return; }
    if (act.dataset.act === 'cancel') { closeModal(); return; }
    const node = M.byId[modalId]; if (!node) return;
    const r = M.unlock(state, node.id, M.available(state, level()));
    if (!r.ok) { renderModal(); return; }
    try { HA.sfx('claim'); } catch { }
    save(); applyEffects(); render(); renderModal();
    toast(`${node.name} Lv.${r.level}`);
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !modal.hidden) closeModal(); });

  /* ---------------- 开包结果展示 ---------------- */
  const view = document.createElement('section');
  view.className = 'tech tw-batch'; view.id = 'batchView'; view.hidden = true;
  view.innerHTML = `
    <h2 id="batchTitle">整包总览</h2>
    <p class="tw-batch-sub" id="batchSub"></p>
    <div class="tw-batch-grid" id="batchGrid"></div>
    <button class="tw-batch-next" id="batchNext">下一包<span>→</span></button>`;
  main.appendChild(view);
  HA.views.batch = view;

  const isNamePack = (key) => key.startsWith('past:') || key.startsWith('namesake:');
  const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

  function drawPackInto(key, out, progress) {
    const total = HA.packCards(key);
    const pend = HA.save.pending;
    let who;
    if (pend && pend.cards && pend.cards.length && out.length === 0) {
      who = HA.availableWish(HA.applyWish(HA.loadPerson(pend.cards[0]), pend.wishId), new Set(HA.save.wishHistory));
    } else {
      who = HA.availableWish(HA.drawFromPack(key, HA.save.drama, progress.lv).person, new Set(HA.save.wishHistory));
    }
    HA.collectCard(who, HA.save.drama.queue);
    HA.advancePackPity(progress, who.tier);
    out.push(who);
    for (let n = 1; n < total; n++) {
      const nx = HA.drawFromPack(key, HA.save.drama, progress.lv);
      const w2 = HA.availableWish(nx.person, new Set(HA.save.wishHistory));
      HA.collectCard(w2, nx.queue);
      HA.advancePackPity(progress, w2.tier);
      out.push(w2);
    }
    HA.save.draws = (HA.save.draws || 0) + 1;
  }

  function consume(key, k) {
    const packs = HA.save.packs;
    packs[key] = (packs[key] || 0) - k;
    if (packs[key] <= 0) {
      delete packs[key];
      const rest = Object.keys(packs).filter((x) => packs[x] > 0);
      HA.save.currentPack = rest[0] || 'base:1';
    }
  }

  // 静默结算：直接用 gainExp，不走充能动画队列，避免等级/经验延迟
  function settle(tiers) {
    for (const t of tiers) HA.gainExp(t);
    try { HA.applyLevel(); HA.counters(); HA.shownFromSave && HA.shownFromSave(); HA.renderLevel && HA.renderLevel(); } catch { }
    if (!section.hidden) render();
  }

  function autoOpen(key) {
    const out = [], progress = HA.packPityProgress();
    drawPackInto(key, out, progress);
    consume(key, 1);
    HA.save.pending = null;
    HA.pityAfterPack(out);
    settle(out.map((p) => p.tier));
    HA.storeSave();
    return out;
  }

  function openBatch() {
    const e = eff();
    if (!e.multi) { toast('先点亮「一键开包」'); return; }
    const key = pickPack();
    if (!key) { toast('现在没有可开的包'); return; }
    const k = Math.min(e.multi, HA.save.packs[key] || 0);
    const all = [], progress = HA.packPityProgress();
    for (let i = 0; i < k; i++) drawPackInto(key, all, progress);
    consume(key, k);
    HA.save.pending = null;
    HA.pityAfterPack(all);
    settle(all.map((p) => p.tier));
    HA.storeSave();
    try { HA.counters(); HA.renderTray(); HA.renderPile(); HA.renderBinder(); } catch { }
    showCards(all, key, k, e.direct ? 'grid' : 'one');
  }

  function pickPack() {
    const packs = HA.save.packs || {};
    const key = HA.save.currentPack;
    if (key && packs[key] > 0 && !isNamePack(key)) return key;
    return Object.keys(packs).find((x) => packs[x] > 0 && !isNamePack(x)) || null;
  }

  let cardQueue = [], cardHead = '', afterFn = null;

  function renderGrid(cards, key, packs) {
    const grid = $('batchGrid');
    $('batchTitle').textContent = '整包总览';
    $('batchSub').textContent = cardHead = `${HA.packKind(key).name} × ${packs} 包 · ${cards.length} 张卡`;
    grid.className = 'tw-batch-grid';
    grid.innerHTML = cards.map((p) => `
      <article class="tw-cell${p.tier >= SSR ? ' is-rare' : ''}">
        <canvas width="336" height="176" aria-hidden="true"></canvas>
        <b>${esc(HA.nameOf(p))}</b>
        <span class="tw-tier r${p.tier}">${HA.RARITIES[p.tier].key}</span>
      </article>`).join('');
    // 画布必须在可见之后再画，否则尺寸是 0，出来就是白卡
    requestAnimationFrame(() => grid.querySelectorAll('canvas').forEach((cv, i) => { try { HA.portrait(cv, cards[i]); } catch { } }));
    $('batchNext').firstChild.textContent = '下一包';
  }

  // mode: 'one' 逐张 | 'grid' 一次铺开；稀有卡永远逐张亮相
  function showCards(cards, key, packs, mode) {
    cardHead = `${HA.packKind(key).name} × ${packs} 包 · ${cards.length} 张卡`;
    const rares = cards.filter((c) => c.tier >= SSR);
    if (mode === 'grid' && rares.length) {
      cardQueue = rares.slice();
      afterFn = () => renderGrid(cards, key, packs);
      mode = 'one';
    } else if (mode === 'one') {
      cardQueue = cards.slice();
      afterFn = null;
    } else {
      cardQueue = [];
      afterFn = null;
    }

    // 先切页，再渲染，保证画布能拿到真实尺寸
    HA.show('batch');
    try { HA.sfx('claim'); } catch { }
    $('batchSub').textContent = cardHead;

    if (mode === 'one') showNextCard();
    else renderGrid(cards, key, packs);
  }

  function showNextCard() {
    const grid = $('batchGrid');
    if (!cardQueue.length) {
      const fn = afterFn; afterFn = null;
      if (fn) { fn(); return; }
      try { HA.renderTray(); HA.renderPile(); } catch { }
      HA.show('home');
      return;
    }
    const p = cardQueue.shift();
    $('batchTitle').textContent = '开到的卡';
    grid.className = 'tw-batch-grid one';
    grid.innerHTML = `<article class="tw-cell big${p.tier >= SSR ? ' is-rare' : ''}">
        <canvas width="336" height="176" aria-hidden="true"></canvas>
        <b>${esc(HA.nameOf(p))}</b>
        <span class="tw-tier r${p.tier}">${HA.RARITIES[p.tier].key}</span>
      </article>`;
    $('batchSub').textContent = cardHead + (cardQueue.length ? ` · 还剩 ${cardQueue.length} 张` : '');
    const cv = grid.querySelector('canvas');
    requestAnimationFrame(() => { try { HA.portrait(cv, p); } catch { } });
    if (p.tier >= SSR) {
      try { HA.sfx('reveal', p.tier + 1); } catch { }
      grid.firstElementChild.classList.add('tw-flash');
    }
  }

  $('batchNext').addEventListener('click', () => {
    try { HA.sfx('nav'); } catch { }
    if (cardQueue.length || afterFn) { showNextCard(); return; }
    try { HA.renderTray(); HA.renderPile(); } catch { }
    HA.show('home');
  });

  /* ---------------- 首页小人 ---------------- */
  const stageHost = document.querySelector('#stage');
  const grannyLayer = document.createElement('div'); grannyLayer.className = 'tw-grannies'; grannyLayer.id = 'twGrannies';
  const grandpaLayer = document.createElement('div'); grandpaLayer.className = 'tw-grannies'; grandpaLayer.id = 'twGrandpas';
  if (stageHost) { stageHost.appendChild(grannyLayer); stageHost.appendChild(grandpaLayer); }

  const PIX = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  function grannySVG() {
    return `<svg viewBox="0 0 12 14" width="42" height="49" shape-rendering="crispEdges" aria-hidden="true">
      ${PIX(4, 0, 4, 2, '#b9aed6')}${PIX(3, 2, 6, 4, '#e8dcc4')}${PIX(3, 2, 6, 1, '#cfc6e0')}
      ${PIX(4, 4, 1, 1, '#2a2018')}${PIX(7, 4, 1, 1, '#2a2018')}${PIX(4, 6, 4, 1, '#d8b48a')}
      ${PIX(3, 7, 6, 5, '#6f5fa0')}${PIX(4, 8, 4, 3, '#f2eadb')}${PIX(5, 8, 2, 1, '#d9c9a8')}
      ${PIX(2, 8, 1, 3, '#e8dcc4')}${PIX(9, 8, 1, 3, '#e8dcc4')}
      ${PIX(3, 12, 2, 2, '#4a3a25')}${PIX(7, 12, 2, 2, '#4a3a25')}</svg>`;
  }
  function grandpaSVG() {
    return `<svg viewBox="0 0 12 14" width="42" height="49" shape-rendering="crispEdges" aria-hidden="true">
      ${PIX(3, 0, 6, 2, '#4a5a86')}${PIX(2, 2, 8, 1, '#3d4a70')}
      ${PIX(3, 3, 6, 4, '#e8dcc4')}${PIX(4, 4, 1, 1, '#2a2018')}${PIX(7, 4, 1, 1, '#2a2018')}
      ${PIX(3, 6, 6, 2, '#d8d2c6')}${PIX(4, 7, 4, 1, '#bfb7a8')}
      ${PIX(3, 8, 6, 4, '#4a6a8a')}${PIX(4, 9, 4, 2, '#c8d4e2')}
      ${PIX(2, 9, 1, 3, '#e8dcc4')}${PIX(9, 9, 1, 3, '#e8dcc4')}
      ${PIX(3, 12, 2, 2, '#3a3020')}${PIX(7, 12, 2, 2, '#3a3020')}</svg>`;
  }

  function layoutSprites(layer, n, side, baseBottom, paused) {
    while (layer.children.length < n) {
      const g = document.createElement('div');
      g.className = 'tw-granny' + (side === 'right' ? ' is-grandpa' : '');
      g.innerHTML = (side === 'right' ? grandpaSVG() : grannySVG()) + '<b class="tw-granny-timer" hidden></b>';
      g.addEventListener('click', () => togglePause(side));
      layer.appendChild(g);
    }
    while (layer.children.length > n) layer.lastChild.remove();
    [...layer.children].forEach((el, i) => {
      el.style.left = side === 'left' ? '6px' : '';
      el.style.right = side === 'right' ? '6px' : '';
      el.style.bottom = (baseBottom + (n - 1 - i) * 54) + 'px';
      el.classList.toggle('is-first', i === 0);
      el.classList.toggle('is-paused', paused);
      el.style.zIndex = i === 0 ? 3 : 2;
    });
  }

  function togglePause(side) {
    if (side === 'left') { if (!eff().grannies) return; state.pause.granny = !state.pause.granny; }
    else { if (!eff().grandpas) return; state.pause.grandpa = !state.pause.grandpa; }
    save(); renderSpawn(); renderAuto();
    toast(side === 'left'
      ? (state.pause.granny ? '老太太已暂停' : '老太太继续开包')
      : (state.pause.grandpa ? '老爷爷已暂停' : '老爷爷继续生成'));
  }

  function updateTimers() {
    const e = eff(), now = Date.now();
    const put = (layer, due, on) => {
      const first = layer.firstElementChild;
      if (!first) return;
      const tag = first.querySelector('.tw-granny-timer');
      if (!on || !due) { tag.hidden = true; return; }
      const left = Math.max(0, due - now);
      tag.hidden = false;
      tag.textContent = left <= 900 ? (layer === grannyLayer ? '开包' : '生成') : `${Math.ceil(left / 1000)}s`;
    };
    put(grannyLayer, state.auto.due[0], e.grannies);
    put(grandpaLayer, state.auto.genDue[0], e.grandpas);
  }

  /* ---------------- 自动化 ---------------- */
  const packKeys = () => Object.keys(HA.save.packs || {}).filter((k) => HA.save.packs[k] > 0);

  function grannyTick() {
    const e = eff();
    if (!e.grannies) return;
    const due = state.auto.due;
    if (due.length !== e.grannies) {
      due.length = Math.min(due.length, e.grannies);
      while (due.length < e.grannies) due.push(Date.now() + e.grannyMs);
    }
    if (state.pause.granny) return;
    const now = Date.now();
    let opened = 0, notable = null;
    for (let i = 0; i < due.length; i++) {
      if (now < due[i]) continue;
      let key = HA.save.packs['base:1'] > 0 ? 'base:1' : null;
      if (!key && e.rage) key = packKeys().find((k) => !isNamePack(k)) || null; // 名人包也能开，需要输入名字的包跳过
      due[i] = now + e.grannyMs;
      if (!key) continue;
      try {
        const cards = autoOpen(key);
        opened++;
        if (e.rage > 0 && Math.random() < e.rage) {
          const k2 = HA.save.packs['base:1'] > 0 ? 'base:1' : null;
          if (k2) { autoOpen(k2); opened++; }
        }
        const best = Math.max(...cards.map((c) => c.tier));
        if (best >= SSR) notable = { cards, key };
      } catch (err) { console.warn('[科技树] 老太太开包失败', err); }
    }
    if (opened) { state.auto.opened += opened; save(); if (!section.hidden) renderAuto(); }
    if (notable) { try { showCards(notable.cards, notable.key, 1, 'grid'); } catch { } }
  }

  function grandpaTick() {
    const e = eff();
    if (!e.grandpas) return;
    const due = state.auto.genDue;
    if (due.length !== e.grandpas) {
      due.length = Math.min(due.length, e.grandpas);
      while (due.length < e.grandpas) due.push(Date.now() + e.grandpaMs);
    }
    if (state.pause.grandpa) return;
    const now = Date.now();
    let made = 0;
    for (let i = 0; i < due.length; i++) {
      if (now < due[i]) continue;
      due[i] = now + e.grandpaMs;
      const pick = () => {
        if (e.genRage > 0 && Math.random() < e.genRage) {
          const pool = Object.keys(HA.PACK_KINDS).filter((k) => !HA.packKind(k + ':1').famous && k !== 'past' && k !== 'namesake');
          const kind = pool[Math.floor(Math.random() * pool.length)];
          return `${kind}:1`;
        }
        return 'base:1';
      };
      const k1 = pick();
      HA.save.packs[k1] = (HA.save.packs[k1] ?? 0) + 1;
      if (e.genRage > 0 && Math.random() < e.genRage) {
        const k2 = pick();
        HA.save.packs[k2] = (HA.save.packs[k2] ?? 0) + 1;
        made++;
      }
      made++;
    }
    if (made) {
      state.auto.made += made; save();
      try { HA.storeSave(); HA.renderTray(); HA.renderPile(); } catch { }
      if (!section.hidden) renderAuto();
    }
  }

  /* ---------------- 市场自动领取 ---------------- */
  function autoClaimTick() {
    if (!eff().autoclaim) return;
    const m = HA.save.market;
    if (!m) return;
    let got = 0;

    // 1) 货架 6 个 offer
    if (Array.isArray(m.offers) && m.offers.length) {
      const todo = m.offers.map((_, i) => i).filter((i) => !m.claimed.includes(i));
      for (const i of todo) {
        const key = m.offers[i];
        if (!key) continue;
        m.claimed.push(i);
        HA.save.packs[key] = (HA.save.packs[key] ?? 0) + 1;
        got++;
      }
    }

    // 2) 基础包免费重置
    const cd = HA.baseCd ? HA.baseCd() : 300000;
    if (Date.now() - (m.baseAt || 0) >= cd) {
      m.baseAt = Date.now();
      const n = (HA.BASE_GIFT_N || 5) + (HA.giftBonus ? HA.giftBonus() : 0);
      HA.save.packs['base:1'] = (HA.save.packs['base:1'] ?? 0) + n;
      got += n;
    }

    if (!got) return;
    try { HA.storeSave(); HA.renderTray(); HA.renderPile(); } catch { }
    toast(`市场自动领取 ${got} 包`);
  }

  /* ---------------- 一键开包按钮（主页） ---------------- */
  const quick = document.createElement('button');
  quick.type = 'button'; quick.className = 'tw-quick'; quick.id = 'twQuick'; quick.hidden = true;
  if (stageHost) stageHost.appendChild(quick);
  function syncQuick() {
    const e = eff();
    if (!e.multi) { quick.hidden = true; return; }
    const key = HA.save.currentPack;
    const n = Math.min(e.multi, HA.save.packs[key] || 0);
    quick.hidden = false;
    quick.textContent = n ? `一键开 ${n} 包` : '没有可开的包';
    quick.disabled = !n;
  }
  quick.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  quick.addEventListener('click', (ev) => { ev.stopPropagation(); openBatch(); });

  /* ---------------- 交互 ---------------- */
  board.addEventListener('click', (ev) => {
    const el = ev.target.closest('.tnode');
    if (!el) return;
    openModal(el.dataset.id);
  });

  let dragging = false, dragMoved = false, sx = 0, sy = 0, sl = 0, st = 0;
  board.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('.tnode')) return;
    dragging = true; dragMoved = false; sx = ev.clientX; sy = ev.clientY; sl = board.scrollLeft; st = board.scrollTop;
    board.classList.add('grabbing');
  });
  board.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved = true;
    board.scrollLeft = sl - dx; board.scrollTop = st - dy;
  });
  const endDrag = () => { dragging = false; board.classList.remove('grabbing'); };
  board.addEventListener('pointerup', endDrag);
  board.addEventListener('pointercancel', endDrag);
  board.addEventListener('pointerleave', endDrag);

  btn.addEventListener('click', () => {
    if (HA.screen === 'tech') return;
    try { HA.sfx('nav'); } catch { }
    HA.show('tech');
    requestAnimationFrame(() => { render(); board.scrollLeft = 0; board.scrollTop = 0; });
  });

  HA.onLevelUp = (lv) => {
    if (!section.hidden) render(); else updateBadge();
    toast(`升到 ${lv} 级，技能点 +${M.POINTS_PER_LEVEL}`);
  };

  $('twBatch').addEventListener('click', openBatch);
  $('twReset').addEventListener('click', () => {
    if (!confirm('清空游戏存档和科技存档，回到 1 级重新测试？')) return;
    try { localStorage.removeItem('human-archive-pixel-2'); localStorage.removeItem(M.SAVE_KEY); } catch { }
    location.replace(location.pathname);
  });

  /* ---------------- 提示 ---------------- */
  let toastEl = null, toastTimer = 0;
  function toast(text) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'tw-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = text;
    toastEl.classList.remove('go'); void toastEl.offsetWidth; toastEl.classList.add('go');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('go'), 1600);
  }

  let lastLv = level();
  setInterval(() => {
    grannyTick(); grandpaTick(); autoClaimTick(); updateTimers(); syncQuick();
    if (section.hidden) { updateBadge(); if (!modal.hidden) closeModal(); return; }
    if (level() !== lastLv) { lastLv = level(); render(); }
  }, 1000);
  window.addEventListener('resize', () => { if (!section.hidden) requestAnimationFrame(render); });

  render();
  window.TechTree = { get state() { return state; }, model: M, render, save, openBatch, autoOpen, eff, showCards };
})();
