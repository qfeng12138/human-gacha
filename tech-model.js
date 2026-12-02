/* tech-model.js —— 科技树纯逻辑：17 个节点、技能点、解锁规则、效果聚合 */
(function (g) {
  'use strict';
  const SAVE_KEY = 'human-archive-tech-1';
  const SCHEMA = 6;
  const POINTS_PER_LEVEL = 1;
  const START_LEVEL = 1;
  const series = (n, k) => Array.from({ length: n }, (_, i) => k * (i + 1));

  // 4 列 × 6 行；下面一行要上面那格 ≥3 级，第一行右边的要左边那格 ≥2 级
  const NODES = [
    { id: 'exp1', num: 1, name: '经验加成 Ⅰ', icon: 'exp', col: 0, row: 0, costs: series(5, 2) },
    { id: 'market', num: 2, name: '市场加成', icon: 'market', col: 1, row: 0, costs: series(5, 2) },
    { id: 'speed', num: 3, name: '开包优化', icon: 'speed', col: 2, row: 0, costs: series(5, 1) },
    { id: 'auto', num: 4, name: '自动化', icon: 'auto', col: 3, row: 0, costs: series(5, 3) },

    { id: 'exp2', num: 5, name: '经验加成 Ⅱ', icon: 'exp', col: 0, row: 1, costs: series(5, 2) },
    { id: 'pack', num: 6, name: '卡包加成', icon: 'pack', col: 1, row: 1, costs: series(5, 2) },
    { id: 'multi', num: 7, name: '一键开包', icon: 'multi', col: 2, row: 1, costs: series(4, 2) },
    { id: 'fast', num: 8, name: '自动化加速', icon: 'fast', col: 3, row: 1, costs: series(5, 2) },

    { id: 'chest', num: 9, name: '宝箱加成', icon: 'chest', col: 0, row: 2, costs: series(5, 3) },
    { id: 'shelf', num: 10, name: '货架加成', icon: 'shelf', col: 1, row: 2, costs: series(5, 3) },
    { id: 'anim', num: 11, name: '开包加速', icon: 'speed2', col: 2, row: 2, costs: series(5, 3) },
    { id: 'gen', num: 12, name: '卡包生成', icon: 'grandpa', col: 3, row: 2, costs: series(5, 3) },

    { id: 'chestOpt', num: 13, name: '宝箱优化', icon: 'chest2', col: 0, row: 3, costs: series(5, 3) },
    { id: 'autoclaim', num: 14, name: '自动领取', icon: 'cart', col: 1, row: 3, costs: [50], big: true },
    { id: 'direct', num: 15, name: '直接展示', icon: 'show', col: 2, row: 3, costs: [12], big: true, needFull: true },
    { id: 'rage', num: 16, name: '老太太暴走', icon: 'rage', col: 3, row: 3, costs: series(5, 3) },

    { id: 'genSpeed', num: 17, name: '生成加速', icon: 'fast2', col: 3, row: 4, costs: series(5, 4) },
    { id: 'genRage', num: 18, name: '老爷爷暴走', icon: 'rage2', col: 3, row: 5, costs: series(5, 5) },
  ];

  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
  const grid = new Map(NODES.map((n) => [n.col + ',' + n.row, n]));
  const maxLevel = (node) => node.costs.length;
  const levelOf = (s, id) => (s.levels[id] | 0);
  const costAt = (node, lv) => (lv < node.costs.length ? node.costs[lv] : null);

  function reqOf(node) {
    const up = node.row > 0 ? grid.get(node.col + ',' + (node.row - 1)) : null;
    if (up) return [{ id: up.id, need: node.needFull ? maxLevel(up) : 3 }];
    const left = node.col > 0 ? grid.get((node.col - 1) + ',' + node.row) : null;
    if (left) return [{ id: left.id, need: 2 }];
    return [];
  }

  /* ---------- 存档 ---------- */
  const blank = () => ({ v: SCHEMA, spent: 0, levels: {}, trophy: 0, pause: { granny: false, grandpa: false }, auto: { due: [], opened: 0, genDue: [], made: 0 } });

  function sanitize(raw) {
    const s = blank();
    if (!raw || typeof raw !== 'object') return s;
    if (raw.levels && typeof raw.levels === 'object') {
      for (const id of Object.keys(raw.levels)) {
        const node = byId[id];
        if (!node) continue;
        const lv = Math.max(0, Math.min(maxLevel(node), raw.levels[id] | 0));
        if (lv) s.levels[id] = lv;
      }
    }
    let invested = 0;
    for (const [id, lv] of Object.entries(s.levels)) for (let i = 0; i < lv; i++) invested += byId[id].costs[i];
    const spent = Number.isFinite(raw.spent) && raw.spent >= 0 ? Math.floor(raw.spent) : invested;
    s.spent = Math.max(invested, Math.min(spent, 1e9));
    s.trophy = Number.isFinite(raw.trophy) && raw.trophy >= 0 ? Math.floor(raw.trophy) : 0;
    if (raw.pause && typeof raw.pause === 'object') {
      s.pause.granny = !!raw.pause.granny;
      s.pause.grandpa = !!raw.pause.grandpa;
    }
    const a = raw.auto;
    if (a && typeof a === 'object') {
      s.auto.due = Array.isArray(a.due) ? a.due.filter(Number.isFinite).slice(0, 20) : [];
      s.auto.opened = Number.isFinite(a.opened) && a.opened >= 0 ? Math.floor(a.opened) : 0;
      s.auto.genDue = Array.isArray(a.genDue) ? a.genDue.filter(Number.isFinite).slice(0, 20) : [];
      s.auto.made = Number.isFinite(a.made) && a.made >= 0 ? Math.floor(a.made) : 0;
    }
    return s;
  }

  /* ---------- 技能点 ---------- */
  const totalPoints = (level, trophy = 0) => Math.max(0, (Math.max(START_LEVEL, level | 0) - START_LEVEL) * POINTS_PER_LEVEL) + Math.max(0, trophy | 0);
  const available = (s, level) => Math.max(0, totalPoints(level, s.trophy) - s.spent);

  /* ---------- 状态 ---------- */
  function reqBlocked(s, node) {
    for (const r of reqOf(node)) if (levelOf(s, r.id) < r.need) return r;
    return null;
  }
  function nodeState(s, node, points) {
    const lv = levelOf(s, node.id), max = maxLevel(node);
    if (lv >= max) return 'maxed';
    if (reqBlocked(s, node)) return 'locked';
    return points >= node.costs[lv] ? 'ready' : 'poor';
  }
  function unlock(s, id, points) {
    const node = byId[id];
    if (!node) return { ok: false, reason: 'unknown' };
    const st = nodeState(s, node, points);
    if (st === 'maxed') return { ok: false, reason: 'maxed' };
    if (st === 'locked') return { ok: false, reason: 'locked', missing: reqBlocked(s, node) };
    const lv = levelOf(s, node.id), cost = node.costs[lv];
    if (st === 'poor') return { ok: false, reason: 'poor', need: cost - points };
    s.spent += cost;
    s.levels[id] = lv + 1;
    return { ok: true, node, level: lv + 1, cost };
  }

  /* ---------- 效果 ---------- */
  const GRANNY_STEPS = [0, 1, 2, 3, 4, 5];
  const GRANDPA_STEPS = [0, 1, 2, 3, 4, 5];
const GRANNY_MS = [60000, 45000, 30000, 20000, 10000, 5000]; // 老太太：45/30/20/10/5
  const MULTI_STEPS = [0, 3, 5, 6, 10];
const GRANDPA_MS = [60000, 50000, 40000, 30000, 20000, 10000]; // 老爷爷：50/40/30/20/10

  function effects(s, fallback = {}) {
    const L = (id) => levelOf(s, id);
    const anim = L('anim');
    return {
      exp: L('exp1') + L('exp2'),
      baseCd: 1 - 0.1 * L('market'),
      gift: 2 * L('pack'),
      shelf: Math.max(0.05, 1 - 0.15 * L('shelf')),
      openDelay: Math.max(0, 1 - 0.2 * L('speed')),
      chestChance: 0.1 * L('chest'),
      chestSpeed: 1 / Math.max(0.25, 1 - 0.15 * L('chestOpt')), // 时长 -15%/级 → 倍速 1/(1-15%n)
      multi: MULTI_STEPS[L('multi')] ?? 0,
      grannies: GRANNY_STEPS[L('auto')] ?? 0,
      grannyMs: GRANNY_MS[L('fast')] ?? 60000,
      grandpas: GRANDPA_STEPS[L('gen')] ?? 0,
      grandpaMs: GRANDPA_MS[L('genSpeed')] ?? 60000,
      rage: 0.1 * L('rage'),
      genRage: 0.1 * L('genRage'),
      animLevel: anim,
      skipTier: Math.min(2, Math.max(0, anim - 1)), // 1/2/3 级依次关掉 N、R、SR 的特效
      direct: L('direct') > 0,
      autoclaim: L('autoclaim') > 0,
      baseCdMs: fallback.baseCd ?? 300000,
      shelfMs: fallback.shelfMs ?? 900000,
    };
  }

  /* ---------- 文案 ---------- */
  function effectOf(node, lv, ctx = {}) {
    const L = lv;
    switch (node.id) {
      case 'exp1': case 'exp2': return L ? `开出的卡牌 exp +${L}` : '尚无加成';
      case 'market': return L ? `基础包重置时间 -${L * 10}%` : '尚无加成';
      case 'speed': return L >= 5 ? '开包动画直接跳过' : L ? `开包动画时长 -${L * 20}%` : '尚无加成';
      case 'auto': return `雇佣老太太 ${GRANNY_STEPS[L] ?? 0} 个 · 每 ${Math.round((ctx.grannyMs ?? 60000) / 1000)} 秒开 1 包`;
      case 'pack': return L ? `市场基础包每次 +${L * 2} 包` : '尚无加成';
      case 'multi': return L ? `一次最多开 ${MULTI_STEPS[L]} 包` : '尚无加成';
      case 'fast': return `老太太开包间隔 ${Math.round((GRANNY_MS[L] ?? 60000) / 1000)} 秒`;
      case 'chest': return L ? `开宝箱 ${L * 10}% 概率额外获得 1 包` : '尚无加成';
      case 'shelf': return L ? `货架刷新时间 -${L * 15}%` : '尚无加成';
      case 'anim': return ['尚无加成', 'N 卡不播展示特效', 'N / R 卡不播展示特效', 'N / R / SR 卡不播展示特效', 'SSR 特效加速 50%', 'SSR 与 UR 特效加速 100%'][L] || '';
      case 'gen': return `雇佣老爷爷 ${GRANDPA_STEPS[L] ?? 0} 个 · 每 ${Math.round((ctx.grandpaMs ?? 60000) / 1000)} 秒生成 1 包`;
      case 'chestOpt': return L ? `宝箱开包动画快 ${L * 15}%` : '尚无加成';
      case 'direct': return L ? '开完直接铺开整包卡牌（SSR / UR 仍播特效）' : '未解锁';
      case 'autoclaim': return L ? '市场货架一刷新就自动领完' : '未解锁';
      case 'rage': return L ? `老太太可开特殊包 · 额外开包 ${L * 10}%` : '尚无加成';
      case 'genSpeed': return `老爷爷生成间隔 ${Math.round((GRANDPA_MS[L] ?? 60000) / 1000)} 秒`;
      case 'genRage': return L ? `老爷爷可生成特殊包 · 额外生成 ${L * 10}%` : '尚无加成';
      default: return '';
    }
  }
  const descOf = (node, lv, ctx) => {
    const max = maxLevel(node);
    if (lv >= max) return `${effectOf(node, lv, ctx)}（已满级）`;
    return `${effectOf(node, lv, ctx)} → ${effectOf(node, lv + 1, ctx)}`;
  };

  const api = {
    SAVE_KEY, SCHEMA, POINTS_PER_LEVEL, START_LEVEL, NODES, byId,
    LAYOUT: { node: 64, gapX: 112, gapY: 128 },
    GRANNY_STEPS, GRANDPA_STEPS, GRANNY_MS, GRANDPA_MS, MULTI_STEPS,
    maxLevel, levelOf, costAt, reqOf, reqBlocked,
    blank, sanitize, totalPoints, available, nodeState, unlock, effects, effectOf, descOf,
    pointsForLevels: (a, b) => Math.max(0, (b - a) * POINTS_PER_LEVEL),
    bounds: () => ({ minCol: 0, maxCol: 3, minRow: 0, maxRow: 5 }),
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  g.TechModel = api;
})(typeof window !== 'undefined' ? window : globalThis);
