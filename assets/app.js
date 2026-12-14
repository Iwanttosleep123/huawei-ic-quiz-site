/* ===========================================================
   华为数字芯片 / 硬件逻辑机考习题库 · 应用逻辑
   纯前端，无依赖；进度保存在 localStorage
   =========================================================== */
(function () {
  'use strict';

  /* ---------------- 模块定义 ---------------- */
  const MODULES = [
    { id: 'numlogic', name: '数制与逻辑代数',      icon: '🔢', color: '#c7000b', soft: '#fdeaea',
      desc: '进制转换、补码与符号扩展、格雷码、布尔代数、卡诺图与竞争冒险' },
    { id: 'comb',     name: '组合逻辑电路',        icon: '🧮', color: '#b45309', soft: '#fbeedd',
      desc: '加法器与超前进位、译码器、编码器、MUX、比较器、奇偶校验与门延迟' },
    { id: 'seq',      name: '时序逻辑与触发器',    icon: '⏱', color: '#0f766e', soft: '#e3f4f2',
      desc: '锁存器与触发器、建立保持时间、亚稳态、复位策略、计数器与分频' },
    { id: 'fsm',      name: '状态机与 RTL 设计',   icon: '🔁', color: '#7c3aed', soft: '#f0eafa',
      desc: 'Moore/Mealy、状态编码、序列检测、握手与仲裁、流水线与跨时钟域' },
    { id: 'verilog',  name: 'Verilog / SystemVerilog', icon: '📐', color: '#1d4ed8', soft: '#e8eefc',
      desc: '阻塞与非阻塞、位宽与符号、always 块、数组与结构体、约束与 fork/join' },
    { id: 'verify',   name: '验证方法学与 UVM',    icon: '🧪', color: '#be185d', soft: '#fce8f1',
      desc: 'UVM 组件与 phase、factory/config_db、覆盖率、SVA 断言与验证计划' },
    { id: 'arch',     name: '体系结构与总线',      icon: '🖥', color: '#0e7490', soft: '#e2f3f8',
      desc: '流水线冒险、Cache、虚拟内存、中断异常、AXI/AHB 与多核一致性' },
    { id: 'mem',      name: '存储器与接口',        icon: '💾', color: '#15803d', soft: '#e5f5ea',
      desc: 'SRAM/DRAM/Flash、FIFO 深度与格雷码、DDR/PCIe、I2C/SPI/UART' },
    { id: 'lowpower', name: '时钟、复位与低功耗',  icon: '🔋', color: '#ca8a04', soft: '#fbf3d9',
      desc: '时钟门控、电源门控、DVFS、UPF 隔离与保持、动态功耗与翻转率' },
    { id: 'sta',      name: 'STA 与后端设计',      icon: '📈', color: '#475569', soft: '#eef1f5',
      desc: '建立/保持余量、时钟偏斜与不确定性、多周期路径、OCV、拥塞与 DRC/LVS' },
    { id: 'dft',      name: '器件工艺与 DFT',      icon: '🔬', color: '#9333ea', soft: '#f4eafd',
      desc: 'MOS 与 CMOS、FinFET、闩锁与可靠性、扫描链、ATPG、MBIST 与 JTAG' },
    { id: 'huawei',   name: '华为 / 海思与机考常识', icon: '🌸', color: '#cf0a2c', soft: '#fde9ec',
      desc: '机考规则与分数线、海思产品线、芯片研发流程、岗位与面试流程' }
  ];
  const MOD = Object.fromEntries(MODULES.map(m => [m.id, m]));

  const TYPE_NAME = { single: '单选题', multi: '多选题', judge: '判断题', essay: '主观题' };
  const TYPE_CLASS = { single: 'type-single', multi: 'type-multi', judge: 'type-judge', essay: 'type-essay' };
  const DIFF_NAME = { 1: '基础', 2: '进阶', 3: '拔高' };
  const LETTER = 'ABCDEF';

  /* ---------------- 存储 ---------------- */
  const KEY = 'hw_ic_quiz_v1';
  const DEFAULT_DB = {
    answers: {},      // qid -> { s, ok, ts }
    wrong: {},        // qid -> { n, ts }
    fav: [],          // [qid]
    sessions: [],     // [{ mode, total, correct, ts, dur }]
    days: [],         // ['2026-12-02']
    settings: { auto: true, autoCorrect: 0, autoWrong: 0, autoV: 2, theme: 'light' },
    last: null        // 上次未完成练习 { ids, idx, picks, mode, ts }
  };

  let DB = load();
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT_DB);
      const d = JSON.parse(raw);
      const stored = d.settings || {};
      const st = Object.assign({}, DEFAULT_DB.settings, stored);
      // 设置版本升级：v2 起默认「答对/答错都不自动跳题」，只在升级时重置一次，之后尊重用户选择
      // 注意要读“已存设置”里的版本号，不能读合并默认值后的 st
      if (stored.autoV !== 2) {
        st.autoCorrect = 0;
        st.autoWrong = 0;
        st.autoV = 2;
      }
      return Object.assign(structuredClone(DEFAULT_DB), d, { settings: st });
    } catch (e) { return structuredClone(DEFAULT_DB); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {}
    scheduleSync();
  }

  /* ---------------- 云同步配置 ----------------
     只保存 GitHub token / gist id，和学习数据分开存放，
     避免导出 JSON 或上传 gist 时把 token 带出去。 */
  const SYNC_KEY = 'hw_ic_sync_v1';
  const GIST_FILE = 'huawei-ic-quiz-sync.json';
  const SYNC_PREFIX = 'HWIC-';
  const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Huawei%20IC%20Quiz%20Sync';

  function loadSync() {
    try {
      const d = JSON.parse(localStorage.getItem(SYNC_KEY) || '{}');
      return {
        token: typeof d.token === 'string' ? d.token : '',
        gistId: typeof d.gistId === 'string' ? d.gistId : '',
        auto: d.auto !== false,
        lastTs: Number(d.lastTs) || 0,
        lastError: ''
      };
    } catch (e) {
      return { token: '', gistId: '', auto: true, lastTs: 0, lastError: '' };
    }
  }
  let SYNC = loadSync();
  let syncing = false;
  let syncTimer = null;
  let suppressSync = false;

  function saveSync() {
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify({
        token: SYNC.token, gistId: SYNC.gistId, auto: SYNC.auto, lastTs: SYNC.lastTs
      }));
    } catch (e) {}
  }
  function syncConnected() { return !!(SYNC.token && SYNC.gistId); }
  function syncCode() { return SYNC.gistId ? SYNC_PREFIX + SYNC.gistId : ''; }
  function fmtClock(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    return String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + ' ' +
      String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function syncStatus() {
    if (!syncConnected()) return '未连接';
    if (syncing) return '同步中…';
    if (SYNC.lastError) return '同步失败：' + SYNC.lastError;
    if (!SYNC.lastTs) return '已连接 · 待首次同步';
    return '已连接 · ' + fmtClock(SYNC.lastTs);
  }
  function scheduleSync() {
    if (!syncConnected() || !SYNC.auto || syncing || suppressSync) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncNow({ silent: true }); }, 4000);
  }
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function touchDay() {
    const t = todayKey();
    if (!DB.days.includes(t)) { DB.days.push(t); if (DB.days.length > 400) DB.days.shift(); }
  }

  /* ---------------- 题库 ---------------- */
  let BANK = (window.QBANK || []).map((x, i) => Object.assign({}, x, {
    t: x.t || 'single',
    d: x.d || 1,
    id: x.id || ('q' + i),
    o: x.t === 'judge' ? (x.o || ['正确', '错误']) : (x.o || [])
  }));
  const byId = {};
  BANK.forEach(q => { byId[q.id] = q; });
  const pool = id => BANK.filter(q => q.m === id);

  /* ---------------- 知识点索引（来自 data/knowledge.js） ---------------- */
  const KBCARDS = (window.KBANK && window.KBANK.cards) || [];
  const QCARD = {};
  KBCARDS.forEach(c => (c.qids || []).forEach(id => { QCARD[id] = c; }));

  /* ---------------- 图标 ---------------- */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22.5z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    star: '<path d="m12 3 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 18l-5.9 3 1.2-6.5L2.5 9.9l6.6-.9z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/>',
    left: '<path d="M15 19l-7-7 7-7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    flame: '<path d="M12 22c4 0 7-2.7 7-6.5 0-4-3.5-6-4.5-9.5-2 1.5-3 3.5-3 5.5-1-.5-1.8-1.5-2-3C7 10 5 12.5 5 15.5 5 19.3 8 22 12 22z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    play: '<path d="M6 3.5 20 12 6 20.5z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    flag: '<path d="M4 21V4h9l-1 3h8l-2 5 2 5h-8l-1-3H4"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.1 14.6a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5v.2a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H2.8a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V2.8a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'
  };
  const icon = (n, s) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${s || 1.8}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg>`;

  /* ---------------- 工具 ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function fmtTime(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    const m = Math.floor(s / 60);
    return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const sample = (arr, n) => shuffle(arr).slice(0, n);

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  let uid = 0;
  const nextUid = () => ++uid;

  /* ---------------- 评分 ---------------- */
  function normAnswer(q, sel) {
    if (q.t === 'multi') return Array.isArray(sel) ? sel.slice().sort((x, y) => x - y) : [];
    if (sel == null || sel === '') return null;
    return Number(sel);
  }
  function isCorrect(q, sel) {
    if (q.t === 'multi') {
      const a = (q.a || []).slice().sort((x, y) => x - y);
      const s = normAnswer(q, sel);
      return a.length === s.length && a.every((v, i) => v === s[i]);
    }
    return Number(sel) === Number(q.a);
  }
  function answerText(q) {
    if (q.t === 'multi') return (q.a || []).map(i => LETTER[i]).join('');
    if (q.t === 'essay') return '';
    return LETTER[Number(q.a)] || '—';
  }

  /* ---------------- 会话 ---------------- */
  let S = null;        // 当前练习
  let timerHandle = null;

  function newSession(opts) {
    S = Object.assign({
      ids: [], idx: 0, picks: {}, mode: 'chapter', title: '练习',
      startTs: Date.now(), timed: false, durationMs: 0, endTs: 0, finished: false
    }, opts);
    S.picks = S.picks || {};
    saveLast();
  }
  function saveLast() {
    if (!S || S.finished) return;
    DB.last = { ids: S.ids, idx: S.idx, picks: S.picks, mode: S.mode, title: S.title, ts: Date.now() };
    save();
  }
  function clearLast() { DB.last = null; save(); }

  function startPractice(list, mode, title, opt) {
    if (!list.length) { toast('该范围暂无题目'); return; }
    newSession(Object.assign({ ids: list, mode, title }, opt || {}));
    showView('practice');
    renderQuestion();
  }

  /* ---------------- 视图切换 ---------------- */
  let currentView = 'home';
  function showView(v) {
    currentView = v;
    $$('.view').forEach(el => el.classList.toggle('active', el.id === 'view-' + v));
    $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === v));
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* ---------------- 首页 ---------------- */
  function moduleStat(mid) {
    const list = pool(mid);
    let ans = 0, ok = 0, obj = 0;
    list.forEach(q => {
      const r = DB.answers[q.id];
      if (r) {
        ans++;
        if (q.t !== 'essay') { obj++; if (r.ok) ok++; }
      }
    });
    return {
      total: list.length, ans, ok,
      pct: list.length ? Math.round(ans / list.length * 100) : 0,
      acc: obj ? Math.round(ok / obj * 100) : 0
    };
  }
  function overallStat() {
    let ans = 0, ok = 0, obj = 0;
    BANK.forEach(q => {
      const r = DB.answers[q.id];
      if (r) {
        ans++;
        if (q.t !== 'essay') { obj++; if (r.ok) ok++; }
      }
    });
    return {
      total: BANK.length, ans, ok,
      pct: BANK.length ? Math.round(ans / BANK.length * 100) : 0,
      acc: obj ? Math.round(ok / obj * 100) : 0
    };
  }
  function streak() {
    if (!DB.days.length) return 0;
    const set = new Set(DB.days);
    let n = 0;
    const d = new Date();
    for (;;) {
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (set.has(k)) { n++; d.setDate(d.getDate() - 1); }
      else if (n === 0) { // 今天还没练，从昨天算
        d.setDate(d.getDate() - 1);
        const k2 = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        if (!set.has(k2)) break;
      } else break;
    }
    return n;
  }

  function renderHome() {
    const ov = overallStat();
    const wrongN = Object.keys(DB.wrong).length;
    const favN = DB.fav.length;
    const st = streak();

    const hero = `
      <section class="hero">
        <div class="hero-badge">${icon('target', 2)} 校招 / 实习 · 芯片与器件设计 · 数字芯片 / 硬件逻辑</div>
        <h1>华为数字芯片机考习题库<br>数字逻辑 · Verilog · 体系结构 · STA</h1>
        <p>按华为海思数字芯片、ASIC 芯片设计、硬件逻辑岗机考结构整理：60 分钟 40 题（30 单选 + 10 多选），覆盖数电、Verilog/SystemVerilog、UVM 验证、体系结构、存储器、低功耗、STA 与 DFT。全程本地作答，进度自动保存。</p>
        <div class="hero-stats">
          <div class="hero-stat"><b>${BANK.length}</b><span>题库总量</span></div>
          <div class="hero-stat"><b>${MODULES.length}</b><span>知识模块</span></div>
          <div class="hero-stat"><b>${ov.ans}</b><span>已作答</span></div>
          <div class="hero-stat"><b>${ov.acc}%</b><span>累计正确率</span></div>
          <div class="hero-stat"><b>${st}</b><span>连续打卡（天）</span></div>
        </div>
        <div class="hero-cta">
          <button class="btn btn-primary" data-act="mock">${icon('play', 2)} 开始全真模考</button>
          <button class="btn btn-ghost" data-act="random">${icon('refresh', 2)} 随机 20 题</button>
          <button class="btn btn-ghost" data-act="continue">${icon('book', 2)} 继续上次练习</button>
          <a class="btn btn-ghost" href="knowledge.html">${icon('list', 2)} 知识手册</a>
        </div>
      </section>`;

    const info = `
      <div class="sec-head"><h2>机考形式速览</h2><span class="sub">据招聘公告、考生回忆与公开面经整理</span></div>
      <div class="info-grid">
        <div class="info-card"><div class="k">考试方式</div><div class="v">线上机考 · 牛客平台</div><div class="d">闭卷，通常带摄像头监考</div></div>
        <div class="info-card"><div class="k">题量 · 时长</div><div class="v">40 题 / 60 分钟</div><div class="d">30 道单选（2 分）+ 10 道多选（4 分）</div></div>
        <div class="info-card"><div class="k">内容结构</div><div class="v">数电 · Verilog · 体系结构</div><div class="d">另含 STA、低功耗、AMBA、验证与 SoC 设计</div></div>
        <div class="info-card"><div class="k">计分规则</div><div class="v">满分 100 · 一般 60 及格</div><div class="d">多选少选 / 错选通常不得分</div></div>
      </div>
      <div class="note"><b>提示：</b>机考按岗位分卷，数字芯片、ASIC 设计、硬件逻辑、单板硬件、电源等卷种不同；不同批次题量与时长可能微调，请以当期通知和机考须知为准。本库按“数字芯片 / 硬件逻辑”卷整理，模考按 40 题 / 60 分钟组卷。</div>`;

    const lastHtml = DB.last ? (() => {
      const done = Object.keys(DB.last.picks || {}).length;
      return `<div class="resume">
        <div><div class="t">上次练习：${esc(DB.last.title)}</div><div class="s">已完成 ${done}/${DB.last.ids.length} 题</div></div>
        <div style="flex:1"></div>
        <button class="btn btn-solid" data-act="continue">继续作答</button>
        <button class="btn btn-line" data-act="dropLast">放弃</button>
      </div>`;
    })() : '';

    const cards = MODULES.map(m => {
      const s = moduleStat(m.id);
      return `<div class="mod-card" data-mod="${m.id}" style="--mc:${m.color};--mc-soft:${m.soft}">
        <div class="mod-top">
          <div class="mod-ico">${m.icon}</div>
          <div><div class="mod-name">${m.name}</div></div>
        </div>
        <div class="mod-desc">${m.desc}</div>
        <div class="mod-foot">
          <div class="bar"><i style="width:${s.pct}%"></i></div>
          <span class="mod-pct">${s.ans}/${s.total}</span>
        </div>
      </div>`;
    }).join('');

    const kb = window.KBANK || {};
    const kbCards = (kb.cards || []).length;

    const quick = `
      <div class="sec-head"><h2>专项训练</h2><span class="sub">针对性突破薄弱环节</span></div>
      <div class="mod-grid">
        <div class="mod-card" data-act="mock" style="--mc:#b8893a;--mc-soft:#f7efdf">
          <div class="mod-top"><div class="mod-ico">🎯</div><div class="mod-name">全真模考</div></div>
          <div class="mod-desc">按真实结构组卷：40 题（30 单选 + 10 多选），覆盖 12 个模块，限时 60 分钟</div>
          <div class="mod-foot"><span class="mod-pct">限时 · 自动交卷</span></div>
        </div>
        <div class="mod-card" data-act="wrong" style="--mc:#c8443c;--mc-soft:#fdeceb">
          <div class="mod-top"><div class="mod-ico">🔁</div><div class="mod-name">错题重做</div></div>
          <div class="mod-desc">做错自动归纳，答对 2 次后移出错题本</div>
          <div class="mod-foot"><span class="mod-pct">${wrongN} 题待复习</span></div>
        </div>
        <div class="mod-card" data-act="weak" style="--mc:#b45309;--mc-soft:#fbeedd">
          <div class="mod-top"><div class="mod-ico">🩺</div><div class="mod-name">我的薄弱点</div></div>
          <div class="mod-desc">按知识点聚合错题，按错题数与错误率排序，可一键专项练习</div>
          <div class="mod-foot"><span class="mod-pct">${wrongN} 题 · ${weakRows().length} 个知识点</span></div>
        </div>
        <div class="mod-card" data-act="fav" style="--mc:#4f46e5;--mc-soft:#ebebfd">
          <div class="mod-top"><div class="mod-ico">⭐</div><div class="mod-name">我的收藏</div></div>
          <div class="mod-desc">收藏重点题，考前快速回看</div>
          <div class="mod-foot"><span class="mod-pct">${favN} 题已收藏</span></div>
        </div>
        <div class="mod-card" data-act="stats" style="--mc:#0f766e;--mc-soft:#e3f4f2">
          <div class="mod-top"><div class="mod-ico">📈</div><div class="mod-name">学习统计</div></div>
          <div class="mod-desc">各模块正确率、模考成绩曲线与薄弱点诊断</div>
          <div class="mod-foot"><span class="mod-pct">正确率 ${ov.acc}%</span></div>
        </div>
        <div class="mod-card" data-act="sync" style="--mc:#0369a1;--mc-soft:#e0f2fe">
          <div class="mod-top"><div class="mod-ico">☁️</div><div class="mod-name">云同步</div></div>
          <div class="mod-desc" id="syncCardDesc">${syncConnected() ? '已连接 GitHub Gist，手机与电脑共用进度' : '用 GitHub Gist 在两台设备间同步练习记录'}</div>
          <div class="mod-foot"><span class="mod-pct">${esc(syncStatus())}</span></div>
        </div>
        <a class="mod-card" href="knowledge.html" style="--mc:#7c4dbd;--mc-soft:#f0eafa">
          <div class="mod-top"><div class="mod-ico">📚</div><div class="mod-name">知识手册</div></div>
          <div class="mod-desc">按模块与两级标签浏览 ${kbCards} 个知识点，看核心结论与易错点，一键跳题练习</div>
          <div class="mod-foot"><span class="mod-pct">覆盖全部 ${BANK.length} 题</span></div>
        </a>
      </div>`;

    const plan = `
      <div class="sec-head"><h2>7 天冲刺路线</h2><span class="sub">按性价比排序，可按基础自行调整</span></div>
      <div class="plan">
        <div class="plan-item"><span class="plan-day">DAY 1–2</span>
          <h3>数电地基先夯实</h3><p>数制与逻辑代数 + 组合逻辑。补码与符号扩展、卡诺图、加法器进位链、译码器与 MUX 是每年反复出的送分题。</p></div>
        <div class="plan-item"><span class="plan-day">DAY 3–4</span>
          <h3>时序 + 状态机 + Verilog</h3><p>触发器与建立保持、亚稳态、复位策略、FSM 编码与序列检测，再把阻塞/非阻塞、位宽与符号、always 块吃透。</p></div>
        <div class="plan-item"><span class="plan-day">DAY 5</span>
          <h3>体系结构 + 存储器</h3><p>流水线冒险、Cache 映射与写策略、AXI 握手、FIFO 深度计算、DDR 与常用低速接口，都是选择题高频区。</p></div>
        <div class="plan-item"><span class="plan-day">DAY 6</span>
          <h3>低功耗 + STA + DFT</h3><p>时钟/电源门控、UPF 隔离保持、建立保持余量公式、多周期路径、扫描链与 ATPG；再把 UVM 组件与 phase 过一遍。</p></div>
        <div class="plan-item"><span class="plan-day">DAY 7</span>
          <h3>模考与复盘</h3><p>严格 60 分钟做 1 套 40 题模考，用错题本二刷；多选重点回看“少选不得分”的题，训练把选项看全再落笔。</p></div>
      </div>`;

    $('#view-home').innerHTML = hero + lastHtml + info +
      `<div class="sec-head"><h2>知识模块</h2><span class="sub">共 ${MODULES.length} 个模块 · ${BANK.length} 题</span></div>
       <div class="mod-grid">${cards}</div>` + quick + plan;
  }

  /* ---------------- 练习界面 ---------------- */
  function startMock() {
    // 组卷配比：12 个模块共 40 题，再校正为 30 单选 + 10 多选，限时 60 分钟
    const plan = [
      { m: 'numlogic', n: 4 }, { m: 'comb', n: 4 }, { m: 'seq', n: 4 },
      { m: 'fsm', n: 4 }, { m: 'verilog', n: 5 }, { m: 'verify', n: 3 },
      { m: 'arch', n: 3 }, { m: 'mem', n: 3 }, { m: 'lowpower', n: 3 },
      { m: 'sta', n: 3 }, { m: 'dft', n: 2 }, { m: 'huawei', n: 2 }
    ];
    const used = new Set();
    const ids = [];
    plan.forEach(p => {
      const cand = pool(p.m).filter(q => (q.t === 'single' || q.t === 'multi') && !used.has(q.id));
      sample(cand, p.n).forEach(q => { used.add(q.id); ids.push(q.id); });
    });
    // 某模块题量不足时，用其他客观题补足 40 题
    if (ids.length < 40) {
      const rest = BANK.filter(q => (q.t === 'single' || q.t === 'multi') && !used.has(q.id));
      sample(rest, 40 - ids.length).forEach(q => { used.add(q.id); ids.push(q.id); });
    }
    // 校正题型结构：30 单选 + 10 多选
    const multiCount = () => ids.filter(id => byId[id].t === 'multi').length;
    let guard = 0;
    while (multiCount() < 10 && guard++ < 300) {
      const slot = ids.findIndex(id => byId[id].t !== 'multi');
      if (slot < 0) break;
      const poolSame = BANK.filter(q => q.t === 'multi' && !used.has(q.id) && q.m === byId[ids[slot]].m);
      const rep = sample(poolSame.length ? poolSame : BANK.filter(q => q.t === 'multi' && !used.has(q.id)), 1)[0];
      if (!rep) break;
      used.delete(ids[slot]); ids[slot] = rep.id; used.add(rep.id);
    }
    guard = 0;
    while (multiCount() > 10 && guard++ < 300) {
      const slot = ids.findIndex(id => byId[id].t === 'multi');
      if (slot < 0) break;
      const poolSame = BANK.filter(q => q.t === 'single' && !used.has(q.id) && q.m === byId[ids[slot]].m);
      const rep = sample(poolSame.length ? poolSame : BANK.filter(q => q.t === 'single' && !used.has(q.id)), 1)[0];
      if (!rep) break;
      used.delete(ids[slot]); ids[slot] = rep.id; used.add(rep.id);
    }
    startPractice(shuffle(ids).slice(0, 40), 'mock', '全真模考', { timed: true, durationMs: 60 * 60 * 1000 });
  }

  function startWrong() {
    const ids = Object.keys(DB.wrong).filter(id => byId[id]);
    ids.sort((a, b) => (DB.wrong[b].n || 0) - (DB.wrong[a].n || 0));
    startPractice(ids, 'wrong', '错题重做');
  }

  function startFav() {
    startPractice(DB.fav.filter(id => byId[id]), 'fav', '我的收藏');
  }

  function startModule(mid) {
    const ids = pool(mid).map(q => q.id);
    if (!ids.length) { toast('该模块暂无题目'); return; }
    startPractice(ids, 'chapter', MOD[mid].name);
  }

  function startRandom(n) {
    const ids = sample(BANK.filter(q => q.t !== 'essay'), n).map(q => q.id);
    startPractice(ids, 'random', '随机练习');
  }

  function renderQuestion() {
    if (!S) return;
    if (S.idx >= S.ids.length) { finishSession(); return; }
    const q = byId[S.ids[S.idx]];
    if (!q) { S.idx++; renderQuestion(); return; }
    const answered = S.picks[q.id] !== undefined;
    const sel = S.picks[q.id];
    const reveal = answered || S.mode === 'review';
    const ok = answered && isCorrect(q, sel);

    const head = `
      <div class="practice-head">
        <button class="icon-btn" data-act="exit" title="退出">${icon('left')}</button>
        <span class="pill">${esc(S.title)}</span>
        <span class="pill"><b>${S.idx + 1}</b> / ${S.ids.length}</span>
        <span class="pill">✅ <b id="pOk">${countOk()}</b> · ❌ <b id="pNo">${countBad()}</b></span>
        <div style="flex:1"></div>
        <span class="pill timer" id="pTimer">${S.timed ? '60:00' : '00:00'}</span>
        <button class="icon-btn" data-act="fav" title="收藏" id="pFav">${icon('star')}</button>
        <button class="icon-btn" data-act="palette" title="答题卡">${icon('grid')}</button>
      </div>
      <div class="qprogress"><i style="width:${(S.idx) / S.ids.length * 100}%"></i></div>`;

    const opts = q.o.map((o, i) => {
      let cls = 'opt';
      if (reveal) {
        cls += ' disabled';
        const right = q.t === 'multi' ? (q.a || []).includes(i) : Number(q.a) === i;
        if (right) cls += ' correct';
        else if (answered && (q.t === 'multi' ? (sel || []).includes(i) : Number(sel) === i)) cls += ' wrong';
      } else if (answered) {
        cls += ' sel';
      }
      if (!reveal && sel != null && (q.t === 'multi' ? (sel || []).includes(i) : Number(sel) === i)) cls += ' sel';
      const isSel = sel != null && (q.t === 'multi' ? (sel || []).includes(i) : Number(sel) === i);
      return `<button class="${cls}" data-opt="${i}" ${reveal ? 'disabled' : ''}>
        <span class="ol">${LETTER[i]}</span>
        <span class="ot">${o}</span>
      </button>`;
    }).join('');

    const essayHtml = q.t === 'essay' ? `<textarea class="essay-area" id="essayIn" placeholder="在此写下你的答题要点（不会上传，仅本地保存）">${esc(sel || '')}</textarea>` : '';

    const explainHtml = reveal ? renderExplain(q, sel, ok) : '';

    let footBtns = '';
    if (q.t === 'multi' && !answered) {
      footBtns += `<button class="btn btn-solid" data-act="submit">提交答案</button>`;
    }
    if (q.t === 'essay' && !answered) {
      footBtns += `<button class="btn btn-solid" data-act="reveal">查看参考答案</button>`;
    }
    footBtns += `<button class="btn btn-line" data-act="prev" ${S.idx === 0 ? 'disabled' : ''}>${icon('left', 2)} 上一题</button>`;
    footBtns += `<button class="btn btn-solid" data-act="next" id="nextBtn">${S.idx === S.ids.length - 1 ? '交卷' : '下一题'} ${icon('right', 2)}</button>`;

    const card = `
      <div class="qcard">
        <div class="qmeta">
          <span class="tag ${TYPE_CLASS[q.t]}">${TYPE_NAME[q.t]}</span>
          <span class="tag">${esc(MOD[q.m] ? MOD[q.m].name : '综合')}</span>
          ${q.tag ? `<span class="tag">${esc(q.tag)}</span>` : ''}
          <span class="tag diff">难度 · ${DIFF_NAME[q.d] || '基础'}</span>
          ${DB.fav.includes(q.id) ? `<span class="tag" style="color:var(--gold)">★ 已收藏</span>` : ''}
        </div>
        <div class="qtext">${q.q}</div>
        ${q.t === 'judge' || q.t === 'single' || q.t === 'multi' ? `<div class="opts">${opts}</div>` : ''}
        ${essayHtml}
        ${explainHtml}
        <div class="qfoot">
          <button class="btn btn-line" data-act="skip">跳过</button>
          <div class="spacer"></div>
          ${footBtns}
        </div>
      </div>
      <div class="kbd-hint">快捷键：1–4 / A–D 选择 · Enter 提交或下一题 · ← → 切换</div>`;

    $('#view-practice').innerHTML = head + card;
    $('#pFav').style.color = DB.fav.includes(q.id) ? 'var(--gold)' : '';
    updateTimerLabel();
  }

  function renderExplain(q, sel, ok) {
    let body = '';
    if (q.t === 'essay') {
      const pts = Array.isArray(q.a) ? q.a : (q.a ? [q.a] : []);
      body = `<div class="eh"><span>参考答案要点</span></div>
        <ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul>
        ${q.e ? `<div style="margin-top:10px">${q.e}</div>` : ''}`;
    } else {
      body = `<div class="eh"><span class="res ${ok ? 'ok' : 'bad'}">${ok ? '回答正确' : '回答错误'}</span>
        <span>正确答案：<b>${answerText(q)}</b></span></div>
        ${q.e ? `<div>${q.e}</div>` : ''}`;
    }
    return `<div class="explain">${body}</div>`;
  }

  function countOk() {
    return S.ids.filter(id => {
      const q = byId[id];
      return q && q.t !== 'essay' && S.picks[id] !== undefined && isCorrect(q, S.picks[id]);
    }).length;
  }
  function countBad() {
    return S.ids.filter(id => {
      const q = byId[id];
      return q && q.t !== 'essay' && S.picks[id] !== undefined && !isCorrect(q, S.picks[id]);
    }).length;
  }

  function chooseOption(i) {
    const q = byId[S.ids[S.idx]];
    if (!q || q.t === 'essay') return;
    if (S.picks[q.id] !== undefined) return; // 已答不可改

    if (q.t === 'multi') {
      const cur = new Set(Array.isArray(S.picks['__tmp_' + q.id]) ? S.picks['__tmp_' + q.id] : []);
      // 多选暂存用独立字段
      if (cur.has(i)) cur.delete(i); else cur.add(i);
      S.picks['__tmp_' + q.id] = Array.from(cur).sort((a, b) => a - b);
      renderMultiTemp(q);
      return;
    }

    S.picks[q.id] = i;
    recordAnswer(q, i);
    renderQuestion();
    afterAnswered(q, isCorrect(q, i));
  }
  function ok(q, sel) { return isCorrect(q, sel); }

  /* ---------- 答题后的节奏控制 ---------- */
  // 答错默认不自动跳题，留足阅读解析的时间；可在设置中调整
  function afterAnswered(q, correct) {
    scrollToExplain(!correct);
    const cfg = autoCfg();
    scheduleAutoNext(correct ? cfg.correct : cfg.wrong);
  }

  function autoCfg() {
    const st = DB.settings;
    return {
      correct: Number(st.autoCorrect) || 0,
      wrong: Number(st.autoWrong) || 0
    };
  }

  function scrollToExplain(onlyIfNeeded) {
    const el = $('#view-practice .explain');
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!onlyIfNeeded || r.bottom > window.innerHeight - 20) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function cancelAutoNext() {
    if (!S) return;
    const wasPending = !!S.autoUntil;
    if (S.autoTimer) { clearInterval(S.autoTimer); S.autoTimer = null; }
    S.autoUntil = 0;
    // 取消后把按钮文字恢复成普通“下一题”
    if (wasPending) {
      const btn = $('#nextBtn');
      if (btn) btn.innerHTML = `${S.idx >= S.ids.length - 1 ? '交卷' : '下一题'} ${icon('right', 2)}`;
    }
  }

  function scheduleAutoNext(ms) {
    cancelAutoNext();
    if (!S || !ms || S.finished) return;
    S.autoUntil = Date.now() + ms;
    const label = () => (S.idx >= S.ids.length - 1 ? '交卷' : '下一题');
    const paint = () => {
      const btn = $('#nextBtn');
      if (!btn || !S || !S.autoUntil) return;
      const left = Math.max(0, S.autoUntil - Date.now());
      btn.innerHTML = `${label()} <span style="opacity:.65;font-weight:600;margin-left:2px">${Math.ceil(left / 1000)}s</span> ${icon('right', 2)}`;
    };
    paint();
    S.autoTimer = setInterval(() => {
      if (!S || !S.autoUntil) { cancelAutoNext(); return; }
      if (Date.now() >= S.autoUntil) { cancelAutoNext(); nextQuestion(); return; }
      paint();
    }, 200);
  }

  function renderMultiTemp(q) {
    const tmp = S.picks['__tmp_' + q.id] || [];
    $$('#view-practice .opt').forEach((el, i) => {
      el.classList.toggle('sel', tmp.includes(i));
    });
  }

  function submitMulti() {
    const q = byId[S.ids[S.idx]];
    const tmp = S.picks['__tmp_' + q.id] || [];
    if (!tmp.length) { toast('请至少选择一个选项'); return; }
    S.picks[q.id] = tmp.slice();
    delete S.picks['__tmp_' + q.id];
    recordAnswer(q, tmp);
    renderQuestion();
    afterAnswered(q, isCorrect(q, tmp));
  }

  function recordAnswer(q, sel) {
    // 主观题不判对错，只记录“已完成”，避免污染错题本与正确率
    const correct = q.t === 'essay' ? true : isCorrect(q, sel);
    DB.answers[q.id] = { s: sel, ok: correct, ts: Date.now() };
    touchDay();
    if (correct) {
      if (DB.wrong[q.id]) {
        DB.wrong[q.id].n = (DB.wrong[q.id].n || 0) + 1;
        if (DB.wrong[q.id].n >= 2) delete DB.wrong[q.id];
      }
    } else {
      DB.wrong[q.id] = { n: 0, ts: Date.now() };
    }
    save();
    saveLast();
  }

  function revealEssay() {
    const q = byId[S.ids[S.idx]];
    const v = ($('#essayIn') || {}).value || '';
    S.picks[q.id] = v;
    S.revealEssay = q.id;
    recordAnswer(q, v);
    renderQuestion();
    setTimeout(() => {
      const ex = $('#view-practice .explain');
      if (ex) ex.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }

  function nextQuestion() {
    cancelAutoNext();
    saveLast();
    if (S.idx >= S.ids.length - 1) { finishSession(); return; }
    S.idx++;
    renderQuestion();
  }
  function prevQuestion() {
    cancelAutoNext();
    if (S.idx === 0) return;
    S.idx--;
    renderQuestion();
  }

  /* ---------- 答题卡 ---------- */
  function togglePalette() {
    cancelAutoNext();
    const box = $('#paletteBox');
    if (box) { box.remove(); return; }
    const items = S.ids.map((id, i) => {
      const q = byId[id];
      let cls = 'pd';
      if (i === S.idx) cls += ' cur';
      if (S.picks[id] !== undefined && q) cls += isCorrect(q, S.picks[id]) ? ' ok' : ' bad';
      else if (S.picks[id] !== undefined) cls += ' done';
      if (i === S.idx) cls += ' cur';
      return `<button class="${cls}" data-jump="${i}">${i + 1}</button>`;
    }).join('');
    const div = document.createElement('div');
    div.id = 'paletteBox';
    div.className = 'qcard';
    div.style.marginTop = '14px';
    div.innerHTML = `<div class="sec-head" style="margin:0 0 10px"><h2 style="font-size:14px">答题卡</h2>
      <span class="sub">绿=答对 · 红=答错 · 灰=未答</span></div><div class="palette">${items}</div>`;
    $('#view-practice').appendChild(div);
    div.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------- 计时器 ---------- */
  function tick() {
    if (!S || S.finished) return;
    if (S.endTs) return;
    const used = Date.now() - S.startTs;
    updateTimerLabel(used);
    if (S.timed && used >= S.durationMs) {
      toast('时间到，自动交卷');
      finishSession();
    }
  }
  function updateTimerLabel(used) {
    const el = $('#pTimer');
    if (!el || !S) return;
    if (S.timed) {
      const left = Math.max(0, S.durationMs - (used != null ? used : Date.now() - S.startTs));
      el.textContent = fmtTime(left);
      el.classList.toggle('warn', left < 5 * 60 * 1000);
    } else {
      const u = used != null ? used : (S.endTs ? S.endTs - S.startTs : Date.now() - S.startTs);
      el.textContent = fmtTime(u);
    }
  }

  /* ---------------- 结算 ---------------- */
  function finishSession() {
    if (!S || S.finished) return;
    S.finished = true;
    S.endTs = Date.now();
    clearLast();

    const qs = S.ids.map(id => byId[id]).filter(q => q && q.t !== 'essay');
    let correct = 0;
    qs.forEach(q => { if (S.picks[q.id] !== undefined && isCorrect(q, S.picks[q.id])) correct++; });
    const answered = qs.filter(q => S.picks[q.id] !== undefined).length;
    const total = qs.length;
    // 模考按真实分值加权：单选 2 分、多选 4 分；其他练习按题数百分比
    let score;
    if (S.mode === 'mock') {
      const maxScore = qs.reduce((n, q) => n + (q.t === 'multi' ? 4 : 2), 0);
      const gotScore = qs.reduce((n, q) => n + ((S.picks[q.id] !== undefined && isCorrect(q, S.picks[q.id])) ? (q.t === 'multi' ? 4 : 2) : 0), 0);
      score = maxScore ? Math.round(gotScore / maxScore * 100) : 0;
    } else {
      score = total ? Math.round(correct / total * 100) : 0;
    }

    DB.sessions.unshift({
      mode: S.mode, title: S.title, total, correct, answered, score,
      ts: Date.now(), dur: S.endTs - S.startTs
    });
    DB.sessions = DB.sessions.slice(0, 30);
    touchDay();
    save();

    renderResult({ total, correct, answered, score, dur: S.endTs - S.startTs });
    showView('result');
  }

  function renderResult(r) {
    const byMod = {};
    S.ids.forEach(id => {
      const q = byId[id];
      if (!q || q.t === 'essay') return;
      byMod[q.m] = byMod[q.m] || { total: 0, ok: 0 };
      byMod[q.m].total++;
      if (S.picks[q.id] !== undefined && isCorrect(q, S.picks[q.id])) byMod[q.m].ok++;
    });
    const rows = Object.entries(byMod).map(([mid, v]) => {
      const m = MOD[mid] || { name: mid, color: 'var(--brand-3)' };
      const pct = v.total ? Math.round(v.ok / v.total * 100) : 0;
      return `<div class="bd-row">
        <span class="n">${esc(m.name)}</span>
        <div class="bar" style="--mc:${m.color}"><i style="width:${pct}%;background:${m.color}"></i></div>
        <span class="v">${v.ok}/${v.total} · ${pct}%</span>
      </div>`;
    }).join('');

    const wrongIds = S.ids.filter(id => {
      const q = byId[id];
      return q && q.t !== 'essay' && S.picks[id] !== undefined && !isCorrect(q, S.picks[id]);
    });
    const unattempted = S.ids.filter(id => S.picks[id] === undefined && byId[id] && byId[id].t !== 'essay');

    const ringColor = r.score >= 75 ? 'var(--ok)' : r.score >= 60 ? 'var(--gold)' : 'var(--bad)';
    const verdict = r.score >= 85 ? '表现优秀，保持手感' : r.score >= 75 ? '达到较好水平' : r.score >= 60 ? '刚过线，仍需补强' : '基础薄弱，建议先分模块练习';

    const wrongPreview = wrongIds.slice(0, 8).map(id => {
      const q = byId[id];
      return `<div class="li" data-open="${id}">
        <div class="lt">${q.q.replace(/<[^>]+>/g, '').slice(0, 90)}</div>
        <div class="lm"><span class="tag">${esc(MOD[q.m] ? MOD[q.m].name : '')}</span>
        <span style="color:var(--bad)">你的答案 ${q.t === 'multi' ? (S.picks[id] || []).map(i => LETTER[i]).join('') : LETTER[S.picks[id]]} → 正确 ${answerText(q)}</span></div>
      </div>`;
    }).join('');

    $('#view-result').innerHTML = `
      <div class="result-hero">
        <div class="score-ring" style="--pct:${r.score};--ring:${ringColor}">
          <div class="in"><b>${r.score}</b><span>得分（百分制）</span></div>
        </div>
        <h2>${esc(S.title)} 已完成</h2>
        <div class="sub">${verdict} · 用时 ${fmtTime(r.dur)} · 答对 ${r.correct}/${r.total}${S.mode === 'mock' ? ' · 按单选 2 分 / 多选 4 分加权' : ''}</div>
        <div class="breakdown">${rows}</div>
        <div class="hero-cta" style="justify-content:center;margin-top:24px">
          <button class="btn btn-solid" data-act="again">${icon('refresh', 2)} 再练一次</button>
          ${wrongIds.length ? `<button class="btn btn-line" data-act="redoWrong">重做错题（${wrongIds.length}）</button>` : ''}
          <button class="btn btn-line" data-act="home">返回首页</button>
        </div>
        ${unattempted.length ? `<div class="note" style="text-align:left">有 ${unattempted.length} 题未作答，已按错题计入正确率。模考交卷前建议检查答题卡。</div>` : ''}
      </div>
      ${wrongIds.length ? `<div class="sec-head"><h2>本次错题</h2><span class="sub">点击查看解析，已自动收入错题本</span></div><div class="list">${wrongPreview}</div>` : ''}
    `;
  }

  /* ---------------- 统计 ---------------- */
  function renderStats() {
    const ov = overallStat();
    const wr = weakRows();
    const rows = MODULES.map(m => {
      const s = moduleStat(m.id);
      return `<div class="bd-row">
        <span class="n">${m.icon} ${m.name}</span>
        <div class="bar"><i style="width:${s.acc}%;background:${m.color}"></i></div>
        <span class="v">${s.ans}/${s.total}${s.ans ? ' · ' + s.acc + '%' : ''}</span>
      </div>`;
    }).join('');

    const recent = DB.sessions.slice(0, 8);
    const sessRows = recent.length ? recent.map(s => {
      const pct = s.score != null ? s.score : (s.total ? Math.round(s.correct / s.total * 100) : 0);
      const d = new Date(s.ts);
      return `<div class="bd-row">
        <span class="n">${s.title}</span>
        <div class="bar"><i style="width:${pct}%;background:${pct >= 75 ? 'var(--ok)' : pct >= 60 ? 'var(--gold)' : 'var(--bad)'}"></i></div>
        <span class="v">${pct} 分</span>
        <span style="width:112px;font-size:11.5px;color:var(--text-3);text-align:right">${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</span>
      </div>`;
    }).join('') : '<div class="empty" style="padding:24px"><div>暂无模考记录</div></div>';

    // 薄弱模块
    const weak = MODULES.map(m => ({ m, s: moduleStat(m.id) }))
      .filter(x => x.s.ans >= 5)
      .sort((a, b) => a.s.acc - b.s.acc)
      .slice(0, 3);

    $('#view-stats').innerHTML = `
      <div class="sec-head"><h2>学习统计</h2><span class="sub">数据保存在本机浏览器</span></div>
      <div class="stat-row">
        <div class="stat-box"><b>${ov.ans}</b><span>累计作答</span></div>
        <div class="stat-box"><b>${ov.acc}%</b><span>正确率</span></div>
        <div class="stat-box"><b>${Object.keys(DB.wrong).length}</b><span>错题本</span></div>
        <div class="stat-box"><b>${DB.days.length}</b><span>累计打卡天数</span></div>
        <div class="stat-box"><b>${streak()}</b><span>连续打卡</span></div>
      </div>

      <div class="sec-head"><h2>各模块掌握度</h2><span class="sub">进度条为正确率，右侧为已答/总题</span></div>
      <div class="qcard"><div class="breakdown" style="margin:0">${rows}</div></div>

      <div class="sec-head"><h2>知识点薄弱点</h2><span class="sub">按错题数与错误率排序，比模块正确率更细</span></div>
      <div class="resume">
        <div>
          <div class="t">我的薄弱点（按知识点）</div>
          <div class="s">${wr.length ? `${wr.length} 个知识点有错题，错得最多的是「${esc(wr[0].c.tag2)}」` : '暂无错题记录，先做一组练习'}</div>
        </div>
        <div style="flex:1"></div>
        <button class="btn btn-solid" data-act="weak">查看薄弱点</button>
      </div>

      ${weak.length ? `<div class="sec-head"><h2>薄弱环节</h2><span class="sub">正确率最低的模块，建议优先突破</span></div>
      <div class="mod-grid">${weak.map(x => `<div class="mod-card" data-mod="${x.m.id}" style="--mc:${x.m.color};--mc-soft:${x.m.soft}">
        <div class="mod-top"><div class="mod-ico">${x.m.icon}</div><div class="mod-name">${x.m.name}</div></div>
        <div class="mod-desc">已答 ${x.s.ans} 题，正确率 ${x.s.acc}%</div>
      </div>`).join('')}</div>` : ''}

      <div class="sec-head"><h2>模考记录</h2><span class="sub">最近 ${recent.length} 次</span></div>
      <div class="qcard"><div class="breakdown" style="margin:0">${sessRows}</div></div>

      <div class="sec-head"><h2>数据管理</h2><span class="sub">云同步、导出或换设备迁移</span></div>
      <div class="resume"><div><div class="t">云同步（GitHub Gist）</div>
        <div class="s" id="syncRowDesc">${syncConnected() ? '已连接，手机与电脑共用进度 · ' + esc(syncStatus()) : '在两台设备间自动合并练习记录，数据存在你自己的 secret gist'}</div></div>
        <div style="flex:1"></div>
        <button class="btn btn-solid" data-act="sync">${icon('refresh', 2)} 管理同步</button></div>
      <div class="resume"><div><div class="t">导出学习数据</div>
        <div class="s">生成 study-data.json（作答、错题、收藏、模考记录、打卡），文件只在本机生成</div></div>
        <div style="flex:1"></div>
        <button class="btn btn-solid" data-act="exportData">${icon('list', 2)} 导出学习数据</button></div>
      <div class="resume"><div><div class="t">导入学习数据</div>
        <div class="s">选择或粘贴之前导出的 study-data.json，导入前可确认合并或覆盖</div></div>
        <div style="flex:1"></div>
        <button class="btn btn-line" data-act="importData">${icon('refresh', 2)} 导入学习数据</button></div>
      <div class="resume"><div><div class="t">清空全部练习记录</div>
        <div class="s">包括作答记录、错题本、收藏与统计，操作不可撤销</div></div>
        <div style="flex:1"></div>
        <button class="btn btn-line" data-act="reset" style="color:var(--bad)">${icon('trash', 2)} 清空数据</button></div>
      <div class="note">换手机或电脑：先在旧设备「导出学习数据」，把 study-data.json 发到新设备，再用「导入学习数据」读回即可。手机浏览器若无法直接下载，可在导出弹窗里点「复制 JSON」，粘贴到备忘录再发到电脑。</div>
    `;
  }

  /* ---------------- 我的薄弱点 ---------------- */
  function wrongIdSet() {
    const set = new Set(Object.keys(DB.wrong).filter(id => byId[id]));
    Object.keys(DB.answers).forEach(id => {
      const q = byId[id];
      const r = DB.answers[id];
      if (q && q.t !== 'essay' && r && r.ok === false) set.add(id);
    });
    return set;
  }

  function weakRows() {
    const wset = wrongIdSet();
    const rows = [];
    KBCARDS.forEach(c => {
      const ids = (c.qids || []).filter(id => byId[id] && byId[id].t !== 'essay');
      if (!ids.length) return;
      const wids = ids.filter(id => wset.has(id));
      if (!wids.length) return;
      const answered = ids.filter(id => DB.answers[id]).length;
      rows.push({
        c: c,
        ids: ids,
        wids: wids,
        total: ids.length,
        answered: answered,
        wrong: wids.length,
        rate: answered ? Math.min(100, Math.round(wids.length / answered * 100)) : 100
      });
    });
    rows.sort((a, b) => b.wrong - a.wrong || b.rate - a.rate || b.total - a.total);
    return rows;
  }

  function weakRowHTML(r) {
    const m = MOD[r.c.m] || { name: r.c.m, icon: '', color: 'var(--brand-3)' };
    const idsAttr = r.ids.join(',');
    const wrongAttr = r.wids.join(',');
    const practiceTitle = '知识点 · ' + r.c.tag2;
    const wrongTitle = '错题 · ' + r.c.tag2;
    return `<div class="weak-row" style="--mc:${m.color}">
      <div class="weak-top">
        <span class="tag">${m.icon} ${esc(m.name)}</span>
        <span class="tag">${esc(r.c.tag1)}</span>
        ${r.total >= 3 ? '<span class="tag weak-hot">高频</span>' : ''}
        <span class="weak-count">错 ${r.wrong} / 已答 ${r.answered} / 共 ${r.total} · 错误率 ${r.rate}%</span>
      </div>
      <div class="weak-title">${esc(r.c.tag2)}</div>
      ${r.c.title ? `<div class="weak-sub">${esc(r.c.title)}</div>` : ''}
      <div class="weak-bar"><div class="bar" style="--mc:var(--bad)"><i style="width:${r.rate}%"></i></div></div>
      <div class="weak-meta">错题：<span class="weak-qids">${r.wids.join(' · ')}</span></div>
      ${r.c.pitfalls && r.c.pitfalls[0] ? `<div class="weak-meta">易错：${esc(r.c.pitfalls[0])}</div>` : ''}
      <div class="weak-actions">
        <button class="btn btn-solid" data-act="weakPractice" data-ids="${idsAttr}" data-title="${esc(practiceTitle)}">练本知识点（${r.total}）</button>
        ${r.wrong < r.total ? `<button class="btn btn-line" data-act="weakPractice" data-ids="${wrongAttr}" data-title="${esc(wrongTitle)}">只练错题（${r.wrong}）</button>` : ''}
        <a class="btn btn-line" href="knowledge.html#k-${r.c.id}">看知识点</a>
      </div>
    </div>`;
  }

  function renderWeak() {
    const rows = weakRows();
    const wrongN = wrongIdSet().size;
    const ov = overallStat();
    const untested = BANK.filter(q => q.t !== 'essay' && !DB.answers[q.id]).length;
    const mods = MODULES.map(m => ({ m: m, s: moduleStat(m.id) }))
      .filter(x => x.s.ans >= 5)
      .sort((a, b) => a.s.acc - b.s.acc);
    const weakest = mods[0];
    const top = rows.slice(0, 12);
    const gaps = MODULES.map(m => ({ m: m, s: moduleStat(m.id) }))
      .filter(x => x.s.ans < x.s.total)
      .sort((a, b) => (a.s.ans / a.s.total) - (b.s.ans / b.s.total));

    const stats = `
      <div class="stat-row">
        <div class="stat-box"><b>${wrongN}</b><span>当前错题</span></div>
        <div class="stat-box"><b>${rows.length}</b><span>涉及知识点</span></div>
        <div class="stat-box"><b>${weakest ? weakest.s.acc + '%' : '—'}</b><span>最弱模块${weakest ? ' · ' + esc(weakest.m.name) : ''}</span></div>
        <div class="stat-box"><b>${ov.acc}%</b><span>累计正确率</span></div>
        <div class="stat-box"><b>${untested}</b><span>未练客观题</span></div>
      </div>`;

    const intro = `
      <div class="resume" style="margin-top:14px">
        <div>
          <div class="t">先补「错得多 + 考得多」的知识点</div>
          <div class="s">排序规则：错题数 → 错误率 → 题量；标「高频」表示该知识点在题库中有 3 题及以上</div>
        </div>
        <div style="flex:1"></div>
        <button class="btn btn-solid" data-act="weakAllWrong" ${wrongN ? '' : 'disabled'}>重做全部错题（${wrongN}）</button>
        <button class="btn btn-line" data-act="home">返回首页</button>
      </div>`;

    const list = rows.length
      ? `<div class="sec-head"><h2>优先突破</h2><span class="sub">共 ${rows.length} 个知识点有错题，展示前 ${top.length} 个</span></div>
         <div class="weak-list">${top.map(weakRowHTML).join('')}</div>
         ${rows.length > top.length ? `<div class="note">还有 ${rows.length - top.length} 个知识点有错题，可在「错题重做」中逐题复习；完整排序见上方列表，逐题复习可用「错题重做」。</div>` : ''}`
      : `<div class="empty"><div class="ico">✅</div><div>还没有错题记录</div><div>先做一组练习，这里会自动按知识点聚合错题</div>
         <div style="margin-top:16px"><button class="btn btn-solid" data-act="mock">开始全真模考</button></div></div>`;

    const gapHtml = gaps.length ? `
      <div class="sec-head"><h2>覆盖盲区</h2><span class="sub">这些模块还没练够，错题分析无法评估</span></div>
      <div class="note"><b>提示：</b>模考 40 题按真实结构抽取（30 单选 + 10 多选），覆盖 12 个模块。若某些模块尚未练习，薄弱点分析无法评估，建议先按模块各刷一组，再回到模考检验。</div>
      <div class="mod-grid" style="margin-top:12px">
        ${gaps.map(x => {
          const m = x.m, s = x.s;
          const desc = m.id === 'essay'
            ? `主观题不计入正确率，建议背答题框架（已答 ${s.ans}/${s.total}）`
            : `已答 ${s.ans}/${s.total}${s.ans ? ' · 正确率 ' + s.acc + '%' : ' · 尚未开始'}`;
          return `<div class="mod-card" data-mod="${m.id}" style="--mc:${m.color};--mc-soft:${m.soft}">
            <div class="mod-top"><div class="mod-ico">${m.icon}</div><div class="mod-name">${m.name}</div></div>
            <div class="mod-desc">${desc}</div>
            <div class="mod-foot"><div class="bar"><i style="width:${s.pct}%"></i></div><span class="mod-pct">${s.pct}%</span></div>
          </div>`;
        }).join('')}
      </div>` : '';

    $('#view-weak').innerHTML = `
      <div class="sec-head"><h2>我的薄弱点</h2><span class="sub">数据保存在本机浏览器 · 按知识点聚合</span></div>
      ${stats}${intro}${list}${gapHtml}
      <div class="weak-back"><button class="btn btn-line" data-act="home">← 返回首页</button></div>`;
  }

  /* ---------------- 学习数据导出 / 导入 ---------------- */
  // 导出文件结构固定，方便错题分析脚本直接读取：{ app, version, exportedAt, summary, data }
  const EXPORT_APP = 'huawei-ic-quiz';
  const EXPORT_VERSION = 1;

  function summaryOf(db) {
    const answers = db.answers || {};
    const ids = Object.keys(answers).filter(id => byId[id] && byId[id].t !== 'essay');
    let ok = 0;
    ids.forEach(id => { if (answers[id] && answers[id].ok) ok++; });
    return {
      answered: Object.keys(answers).length,
      objective: ids.length,
      accuracy: ids.length ? Math.round(ok / ids.length * 100) : 0,
      wrong: Object.keys(db.wrong || {}).length,
      fav: (db.fav || []).length,
      sessions: (db.sessions || []).length,
      days: (db.days || []).length
    };
  }

  function buildExport() {
    return {
      app: EXPORT_APP,
      version: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      bank: { total: BANK.length, modules: MODULES.length, knowledge: (window.KBANK && window.KBANK.cards || []).length },
      summary: summaryOf(DB),
      data: DB
    };
  }

  function downloadJson(text, filename) {
    try {
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      return true;
    } catch (e) { return false; }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(fallbackCopy(text)));
    } else {
      done(fallbackCopy(text));
    }
  }

  function closeExport() {
    const m = $('#exportMask');
    if (m) m.remove();
  }

  function openExport() {
    closeExport();
    const payload = buildExport();
    const text = JSON.stringify(payload, null, 2);
    const s = payload.summary;
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'exportMask';
    mask.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="导出学习数据">
      <h3>导出学习数据</h3>
      <div class="m-sub">生成 study-data.json，包含作答、错题、收藏、模考记录与打卡。文件只在本机生成，不会上传。</div>
      <div class="data-summary">
        <div><b>${s.answered}</b><span>已作答</span></div>
        <div><b>${s.accuracy}%</b><span>正确率</span></div>
        <div><b>${s.wrong}</b><span>错题本</span></div>
        <div><b>${s.fav}</b><span>收藏</span></div>
        <div><b>${s.sessions}</b><span>模考记录</span></div>
      </div>
      <textarea class="data-box" id="exportBox" readonly>${esc(text)}</textarea>
      <div class="note" style="margin-top:10px">电脑：点「下载 study-data.json」得到文件。手机：若下载不成功，点「复制 JSON」，粘贴到备忘录或聊天窗口，再发到电脑。</div>
      <div class="modal-foot" style="justify-content:space-between;gap:8px;flex-wrap:wrap">
        <button class="btn btn-line" data-act="copyExport">复制 JSON</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-line" data-act="closeExport">关闭</button>
          <button class="btn btn-solid" data-act="downloadExport">下载 study-data.json</button>
        </div>
      </div>
    </div>`;
    document.body.appendChild(mask);
    mask.addEventListener('click', ev => {
      if (ev.target === mask) { closeExport(); return; }
      const btn = ev.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'closeExport') { closeExport(); return; }
      if (act === 'downloadExport') {
        if (downloadJson(text, 'study-data.json')) toast('已生成 study-data.json');
        else toast('下载失败，请改用「复制 JSON」');
        return;
      }
      if (act === 'copyExport') {
        copyText(text, ok => toast(ok ? '已复制，可直接粘贴发送' : '复制失败，请长按文本框全选复制'));
      }
    });
  }

  function closeImport() {
    const m = $('#importMask');
    if (m) m.remove();
  }

  function openImport() {
    closeImport();
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'importMask';
    mask.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="导入学习数据">
      <h3>导入学习数据</h3>
      <div class="m-sub">选择之前导出的 study-data.json，或把 JSON 内容粘贴到下面。导入前会再次确认。</div>
      <label class="file-pick"><input type="file" id="importFile" accept=".json,application/json">选择 study-data.json</label>
      <textarea class="data-box" id="importBox" placeholder="在此粘贴 study-data.json 的全部内容"></textarea>
      <div class="note" style="margin-top:10px"><b>合并导入</b>：保留本机已有记录，按时间取较新的作答，错题本取并集。<br><b>覆盖导入</b>：用文件内容替换本机全部记录，操作不可撤销。</div>
      <div class="modal-foot" style="gap:8px;flex-wrap:wrap">
        <button class="btn btn-line" data-act="closeImport">取消</button>
        <button class="btn btn-line" data-act="mergeImport">合并导入</button>
        <button class="btn btn-solid" data-act="replaceImport">覆盖导入</button>
      </div>
    </div>`;
    document.body.appendChild(mask);
    const fi = $('#importFile');
    if (fi) {
      fi.addEventListener('change', () => {
        const f = fi.files && fi.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          const box = $('#importBox');
          if (box) box.value = String(r.result || '');
          toast('已读取文件，请选择合并或覆盖');
        };
        r.onerror = () => toast('文件读取失败，请改用粘贴');
        r.readAsText(f, 'utf-8');
      });
    }
    mask.addEventListener('click', ev => {
      if (ev.target === mask) { closeImport(); return; }
      const btn = ev.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'closeImport') closeImport();
      if (act === 'mergeImport') doImport('merge');
      if (act === 'replaceImport') doImport('replace');
    });
  }

  function parseImport() {
    const box = $('#importBox');
    const text = (box && box.value || '').trim();
    if (!text) { toast('请先选择文件或粘贴 JSON'); return null; }
    let obj;
    try { obj = JSON.parse(text); } catch (e) { toast('JSON 解析失败：' + (e && e.message || '格式不正确')); return null; }
    const d = obj && obj.data && typeof obj.data === 'object' ? obj.data : obj;
    if (!d || typeof d !== 'object' || (!d.answers && !d.wrong && !d.fav && !d.sessions)) {
      toast('这不是有效的学习数据（缺少 answers / wrong / fav）');
      return null;
    }
    return d;
  }

  function sanitizedImport(d) {
    const base = structuredClone(DEFAULT_DB);
    const ans = d.answers && typeof d.answers === 'object' ? d.answers : {};
    Object.keys(ans).forEach(id => {
      const r = ans[id];
      if (!byId[id] || !r || typeof r !== 'object') return;
      base.answers[id] = { s: r.s, ok: !!r.ok, ts: Number(r.ts) || Date.now() };
    });
    const wr = d.wrong && typeof d.wrong === 'object' ? d.wrong : {};
    Object.keys(wr).forEach(id => {
      const r = wr[id];
      if (!byId[id] || !r || typeof r !== 'object') return;
      base.wrong[id] = { n: Number(r.n) || 0, ts: Number(r.ts) || Date.now() };
    });
    if (Array.isArray(d.fav)) base.fav = Array.from(new Set(d.fav.filter(id => byId[id])));
    if (Array.isArray(d.sessions)) {
      base.sessions = d.sessions.filter(x => x && typeof x === 'object' && x.total != null).slice(0, 30);
    }
    if (Array.isArray(d.days)) {
      base.days = Array.from(new Set(d.days.filter(x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)))).sort().slice(-400);
    }
    base.settings = Object.assign({}, DEFAULT_DB.settings, d.settings && typeof d.settings === 'object' ? d.settings : {});
    if (base.settings.autoV !== 2) {
      base.settings.autoCorrect = 0;
      base.settings.autoWrong = 0;
      base.settings.autoV = 2;
    }
    if (d.last && Array.isArray(d.last.ids) && d.last.ids.length) {
      const ids = d.last.ids.filter(id => byId[id]);
      if (ids.length) base.last = Object.assign({}, d.last, { ids: ids, idx: Math.min(Number(d.last.idx) || 0, ids.length - 1) });
    }
    return base;
  }

  function mergeImported(cur, inc) {
    const out = structuredClone(cur);
    Object.keys(inc.answers).forEach(id => {
      const a = out.answers[id];
      const b = inc.answers[id];
      if (!a || (b.ts || 0) >= (a.ts || 0)) out.answers[id] = b;
    });
    Object.keys(inc.wrong).forEach(id => {
      const a = out.wrong[id];
      const b = inc.wrong[id];
      if (!a) out.wrong[id] = b;
      else out.wrong[id] = { n: Math.max(a.n || 0, b.n || 0), ts: Math.max(a.ts || 0, b.ts || 0) };
    });
    out.fav = Array.from(new Set((out.fav || []).concat(inc.fav || [])));
    const seen = new Set();
    out.sessions = (out.sessions || []).concat(inc.sessions || []).filter(s => {
      const k = [s.ts, s.title, s.total, s.correct].join('|');
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 30);
    out.days = Array.from(new Set((out.days || []).concat(inc.days || []))).sort().slice(-400);
    if (!out.last && inc.last) out.last = inc.last;
    return out;
  }

  /* ---------------- 云同步：GitHub Gist ---------------- */
  async function ghApi(path, opts) {
    opts = opts || {};
    const headers = {
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + SYNC.token,
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (opts.body) headers['Content-Type'] = 'application/json';
    const res = await fetch('https://api.github.com' + path, {
      method: opts.method || 'GET', headers: headers, body: opts.body
    });
    if (!res.ok) {
      let msg = '';
      try { const j = await res.json(); msg = j.message || ''; } catch (e) {}
      if (res.status === 401) msg = 'Token 无效或已过期';
      else if (res.status === 404) msg = '同步码不存在，或 Token 无权访问';
      const err = new Error(msg || ('HTTP ' + res.status));
      err.status = res.status;
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }

  function syncData() {
    const d = structuredClone(DB);
    d.last = null; // 未完成的练习不跨设备恢复，避免在另一台设备误接
    return { app: EXPORT_APP, version: EXPORT_VERSION, exportedAt: new Date().toISOString(), data: d };
  }
  function syncText() { return JSON.stringify(syncData()); }

  function parseRemoteText(text) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { throw new Error('同步数据不是有效 JSON'); }
    const d = obj && obj.data && typeof obj.data === 'object' ? obj.data : obj;
    if (!d || typeof d !== 'object' || (!d.answers && !d.wrong && !d.fav && !d.sessions)) {
      throw new Error('同步数据格式不正确');
    }
    return sanitizedImport(d);
  }

  async function readGist() {
    const gist = await ghApi('/gists/' + encodeURIComponent(SYNC.gistId));
    const f = gist.files && gist.files[GIST_FILE];
    if (!f) throw new Error('该同步码下没有题库数据文件');
    let text = f.content;
    if (f.truncated && f.raw_url) text = await (await fetch(f.raw_url)).text();
    return text;
  }

  async function syncNow(opts) {
    opts = opts || {};
    if (!syncConnected()) { if (!opts.silent) toast('请先创建或连接同步'); return false; }
    if (syncing) return false;
    syncing = true;
    refreshSyncUI();
    try {
      const text = await readGist();
      const inc = parseRemoteText(text);
      suppressSync = true;
      DB = mergeImported(DB, inc);
      save();
      suppressSync = false;
      await ghApi('/gists/' + encodeURIComponent(SYNC.gistId), {
        method: 'PATCH',
        body: JSON.stringify({ files: { [GIST_FILE]: { content: syncText() } } })
      });
      SYNC.lastTs = Date.now();
      SYNC.lastError = '';
      saveSync();
      if (!opts.silent) toast('同步完成');
      return true;
    } catch (e) {
      SYNC.lastError = (e && e.message) || '未知错误';
      saveSync();
      if (!opts.silent) toast('同步失败：' + SYNC.lastError);
      return false;
    } finally {
      syncing = false;
      suppressSync = false;
      refreshSyncUI();
      renderHome();
    }
  }

  function syncStatusHTML() {
    const cls = !syncConnected() ? '' : (syncing ? 'busy' : (SYNC.lastError ? 'bad' : 'ok'));
    return `<span class="sync-dot ${cls}"></span><span>${esc(syncStatus())}</span>`;
  }
  function refreshSyncUI() {
    const box = document.getElementById('syncStatusBox');
    if (box) box.innerHTML = syncStatusHTML();
    const desc = document.getElementById('syncCardDesc');
    if (desc) desc.textContent = syncConnected()
      ? '已连接 GitHub Gist，手机与电脑共用进度'
      : '用 GitHub Gist 在两台设备间同步练习记录';
    const row = document.getElementById('syncRowDesc');
    if (row) row.textContent = syncConnected()
      ? '已连接，手机与电脑共用进度 · ' + syncStatus()
      : '在两台设备间自动合并练习记录，数据存在你自己的 secret gist';
  }

  function normalizeGistId(v) {
    v = String(v || '').trim();
    const u = v.match(/gist\.github\.com\/[^/]+\/([0-9a-f]{16,40})/i);
    if (u) return u[1].toLowerCase();
    v = v.replace(/^HWIC-/i, '');
    const m = v.match(/[0-9a-f]{16,40}/i);
    return m ? m[0].toLowerCase() : '';
  }

  async function doCreateSync() {
    const tokEl = document.getElementById('syncToken');
    const tok = ((tokEl && tokEl.value) || '').trim() || SYNC.token;
    if (!tok) { toast('请先粘贴 GitHub Token'); return; }
    SYNC.token = tok;
    syncing = true;
    refreshSyncUI();
    try {
      const res = await ghApi('/gists', {
        method: 'POST',
        body: JSON.stringify({
          description: '华为数字芯片机考 · 学习同步',
          public: false,
          files: { [GIST_FILE]: { content: syncText() } }
        })
      });
      SYNC.gistId = res.id;
      SYNC.lastTs = Date.now();
      SYNC.lastError = '';
      saveSync();
      toast('同步已创建');
    } catch (e) {
      SYNC.lastError = (e.status === 401 || e.status === 404)
        ? 'Token 无效或缺少 gist 权限'
        : (e.message || '创建失败');
      toast('创建失败：' + SYNC.lastError);
    } finally {
      syncing = false;
      saveSync();
      openSync();
      renderHome();
    }
  }

  async function doConnectSync() {
    const tokEl = document.getElementById('syncToken');
    const codeEl = document.getElementById('syncCode');
    const tok = ((tokEl && tokEl.value) || '').trim() || SYNC.token;
    const code = normalizeGistId(codeEl && codeEl.value);
    if (!tok) { toast('请先粘贴 GitHub Token'); return; }
    if (!code) { toast('请粘贴同步码（形如 HWIC-…）'); return; }
    SYNC.token = tok;
    SYNC.gistId = code;
    SYNC.lastError = '';
    saveSync();
    const ok = await syncNow({ silent: false });
    if (!ok) {
      SYNC.gistId = '';
      saveSync();
    }
    openSync();
    renderHome();
  }

  function closeSync() {
    const m = document.getElementById('syncMask');
    if (m) m.remove();
  }

  function openSync() {
    closeSync();
    const connected = syncConnected();
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'syncMask';
    mask.innerHTML = `<div class="modal sync-modal" role="dialog" aria-modal="true" aria-label="云同步">
      <h3>云同步</h3>
      <div class="m-sub">把练习记录同步到你的 GitHub secret gist，手机与电脑共用一份进度。</div>
      <div class="sync-status" id="syncStatusBox">${syncStatusHTML()}</div>
      ${connected ? `
        <div class="sync-code-row">
          <div class="sync-code" id="syncCodeText">${esc(syncCode())}</div>
          <button class="btn btn-line" data-act="syncCopy">复制</button>
        </div>
        <div class="set-row" style="margin-top:14px">
          <div class="lbl"><span>自动同步</span><span class="cur">${SYNC.auto ? '已开启' : '已关闭'}</span></div>
          <div class="seg">
            <button data-syncauto="1" class="${SYNC.auto ? 'on' : ''}">开启</button>
            <button data-syncauto="0" class="${!SYNC.auto ? 'on' : ''}">关闭</button>
          </div>
        </div>
        <div class="note">另一台设备：打开本页 →「云同步」→ 粘贴同一个 Token 和上面的同步码 →「连接并合并」。</div>
        <div class="note" style="margin-top:8px"><b>注意：</b>同步码等同于数据访问权限，不要发到公开群聊；Token 只保存在本机浏览器，可随时在 GitHub 撤销。</div>
        <div class="modal-foot" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
          <button class="btn btn-line" data-act="syncDisconnect" style="color:var(--bad)">断开同步</button>
          <div style="display:flex;gap:8px">
            <button class="btn btn-line" data-act="closeSync">关闭</button>
            <button class="btn btn-solid" data-act="syncNow" ${syncing ? 'disabled' : ''}>立即同步</button>
          </div>
        </div>
      ` : `
        <div class="sync-steps">
          <div class="sync-step"><b>1</b><div><a href="${TOKEN_URL}" target="_blank" rel="noopener">创建一个只勾选 <code>gist</code> 权限的 Token</a><br><span>GitHub → Settings → Developer settings → Personal access tokens；Token 只显示一次。</span></div></div>
          <div class="sync-step"><b>2</b><div>粘贴 Token：首次点「创建新同步」；已有同步码则填入同步码后点「连接并合并」。</div></div>
        </div>
        <input class="sync-input" id="syncToken" type="password" placeholder="粘贴 Token（ghp_… 或 github_pat_…）" autocomplete="off" spellcheck="false">
        <input class="sync-input" id="syncCode" type="text" placeholder="同步码（首次创建可留空）" autocomplete="off" spellcheck="false">
        ${SYNC.lastError ? `<div class="note sync-error">上次失败：${esc(SYNC.lastError)}</div>` : ''}
        <div class="note">Token 只保存在本机 localStorage；同步数据存到你自己的 secret gist，不会上传到本站服务器。</div>
        <div class="modal-foot" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
          <button class="btn btn-line" data-act="closeSync">取消</button>
          <div style="display:flex;gap:8px">
            <button class="btn btn-line" data-act="syncConnect" ${syncing ? 'disabled' : ''}>连接并合并</button>
            <button class="btn btn-solid" data-act="syncCreate" ${syncing ? 'disabled' : ''}>创建新同步</button>
          </div>
        </div>
      `}
    </div>`;
    document.body.appendChild(mask);
    mask.addEventListener('click', ev => {
      if (ev.target === mask) { closeSync(); return; }
      const autoBtn = ev.target.closest('[data-syncauto]');
      if (autoBtn) {
        SYNC.auto = autoBtn.dataset.syncauto === '1';
        saveSync();
        openSync();
        toast(SYNC.auto ? '已开启自动同步' : '已关闭自动同步');
        return;
      }
      const btn = ev.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'closeSync') { closeSync(); return; }
      if (act === 'syncCreate') { doCreateSync(); return; }
      if (act === 'syncConnect') { doConnectSync(); return; }
      if (act === 'syncNow') { syncNow({}).then(() => openSync()); return; }
      if (act === 'syncCopy') {
        copyText(syncCode(), ok => toast(ok ? '同步码已复制' : '复制失败，请手动选中'));
        return;
      }
      if (act === 'syncDisconnect') {
        if (!confirm('断开后本机不再自动同步，已同步的数据仍保留在本机。确定断开？')) return;
        SYNC = { token: '', gistId: '', auto: true, lastTs: 0, lastError: '' };
        saveSync();
        closeSync();
        refreshSyncUI();
        renderHome();
        toast('已断开云同步');
      }
    });
  }

  function doImport(mode) {
    const d = parseImport();
    if (!d) return;
    const inc = sanitizedImport(d);
    const s = summaryOf(inc);
    const msg = (mode === 'replace'
      ? '覆盖导入会清空本机现有记录，用文件内容替换。'
      : '合并导入会保留本机记录，并按时间合并文件内容。')
      + '\n\n文件包含：已作答 ' + s.answered + ' 题、错题 ' + s.wrong + ' 题、收藏 ' + s.fav + ' 题、模考 ' + s.sessions + ' 次。'
      + '\n\n确定' + (mode === 'replace' ? '覆盖' : '合并') + '？';
    if (!confirm(msg)) return;
    DB = mode === 'replace' ? inc : mergeImported(DB, inc);
    save();
    document.documentElement.dataset.theme = DB.settings.theme === 'dark' ? 'dark' : 'light';
    renderThemeBtn();
    closeImport();
    renderStats();
    const after = summaryOf(DB);
    toast('导入完成：已作答 ' + after.answered + ' 题、错题 ' + after.wrong + ' 题');
  }

  /* ---------------- 列表 ---------------- */
  function renderList(kind) {
    let ids = [];
    if (kind === 'wrong') ids = Object.keys(DB.wrong).filter(id => byId[id]);
    if (kind === 'fav') ids = DB.fav.filter(id => byId[id]);
    const title = kind === 'wrong' ? '错题本' : '我的收藏';
    const empty = kind === 'wrong' ? '还没有错题，继续练习吧' : '还没有收藏题目，练习时点击 ☆ 即可收藏';

    const items = ids.map(id => {
      const q = byId[id];
      const w = DB.wrong[id];
      return `<div class="li" data-open="${id}">
        <div class="lt">${q.q.replace(/<[^>]+>/g, '').slice(0, 100)}</div>
        <div class="lm">
          <span class="tag ${TYPE_CLASS[q.t]}">${TYPE_NAME[q.t]}</span>
          <span class="tag">${esc(MOD[q.m] ? MOD[q.m].name : '')}</span>
          ${kind === 'wrong' && w && w.n ? `<span style="color:var(--ok)">已纠正 ${w.n} 次</span>` : ''}
        </div>
      </div>`;
    }).join('');

    $('#view-list').innerHTML = `
      <div class="sec-head"><h2>${title}</h2><span class="sub">共 ${ids.length} 题</span></div>
      ${ids.length ? `<div class="resume"><div><div class="t">开始${title === '错题本' ? '重做' : '回看'}</div>
        <div class="s">${kind === 'wrong' ? '答对 2 次后自动移出错题本' : '按收藏顺序练习'}</div></div>
        <div style="flex:1"></div>
        <button class="btn btn-solid" data-act="startList" data-kind="${kind}">开始练习</button></div>
        <div class="list" style="margin-top:14px">${items}</div>`
        : `<div class="empty"><div class="ico">${kind === 'wrong' ? '🎯' : '⭐'}</div><div>${empty}</div>
           <div style="margin-top:16px"><button class="btn btn-solid" data-act="home">去练习</button></div></div>`}
    `;
  }

  /* ---------------- 搜索 ---------------- */
  function renderSearch(kw) {
    kw = (kw || '').trim();
    const res = kw ? BANK.filter(q => {
      const hay = (q.q + ' ' + (q.o || []).join(' ') + ' ' + (q.e || '')).replace(/<[^>]+>/g, '');
      return hay.toLowerCase().includes(kw.toLowerCase());
    }) : [];
    $('#view-search').innerHTML = `
      <div class="sec-head"><h2>搜题</h2><span class="sub">支持题干、选项与解析关键词</span></div>
      <div class="search-box">${icon('search')}<input id="searchIn" placeholder="输入关键词，如：建立时间、亚稳态、FIFO、格雷码、UVM、AXI" value="${esc(kw)}"></div>
      ${kw ? `<div class="sec-head"><h2>结果</h2><span class="sub">${res.length} 条</span></div>
        ${res.length ? `<div class="list">${res.slice(0, 80).map(q => `<div class="li" data-open="${q.id}">
          <div class="lt">${q.q.replace(/<[^>]+>/g, '').slice(0, 110)}</div>
          <div class="lm"><span class="tag ${TYPE_CLASS[q.t]}">${TYPE_NAME[q.t]}</span><span class="tag">${esc(MOD[q.m] ? MOD[q.m].name : '')}</span></div>
        </div>`).join('')}</div>` : '<div class="empty"><div>没有找到相关题目，换个关键词试试</div></div>'}`
        : `<div class="note" style="margin-top:18px">热门关键词：<br>
           <a href="#" data-kw="建立时间">建立时间</a> · <a href="#" data-kw="亚稳态">亚稳态</a> ·
           <a href="#" data-kw="FIFO">FIFO</a> · <a href="#" data-kw="格雷码">格雷码</a> ·
           <a href="#" data-kw="UVM">UVM</a> · <a href="#" data-kw="AXI">AXI</a> ·
           <a href="#" data-kw="时钟门控">时钟门控</a> · <a href="#" data-kw="扫描链">扫描链</a></div>`}
    `;
    const inp = $('#searchIn');
    if (inp) {
      inp.addEventListener('input', e => {
        const v = e.target.value;
        clearTimeout(inp._t);
        inp._t = setTimeout(() => { renderSearch(v); const n = $('#searchIn'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); } }, 220);
      });
    }
  }

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', e => {
    // 用户一旦有其它操作，就取消“自动下一题”倒计时
    if (S && S.autoUntil && !e.target.closest('[data-act="next"]')) cancelAutoNext();

    const el = e.target.closest('[data-act],[data-mod],[data-open],[data-opt],[data-jump],[data-tab],[data-kw]');
    if (!el) return;

    // 选项
    if (el.dataset.opt !== undefined) { chooseOption(Number(el.dataset.opt)); return; }

    // 题号跳转
    if (el.dataset.jump !== undefined) { S.idx = Number(el.dataset.jump); renderQuestion(); return; }

    // 模块卡片
    if (el.dataset.mod) { startModule(el.dataset.mod); return; }

    // 打开单题
    if (el.dataset.open) {
      const id = el.dataset.open;
      startPractice([id], 'browse', '单题回看', { idx: 0 });
      return;
    }

    // 关键词
    if (el.dataset.kw) {
      e.preventDefault();
      showView('search');
      renderSearch(el.dataset.kw);
      return;
    }

    // 底部 tab
    if (el.dataset.tab) {
      const t = el.dataset.tab;
      showView(t);
      if (t === 'home') renderHome();
      if (t === 'stats') renderStats();
      if (t === 'list') renderList('wrong');
      if (t === 'search') renderSearch('');
      return;
    }

    const act = el.dataset.act;
    switch (act) {
      case 'home': showView('home'); renderHome(); break;
      case 'mock': startMock(); break;
      case 'random': startRandom(20); break;
      case 'stats': showView('stats'); renderStats(); break;
      case 'wrong': S = null; showView('list'); renderList('wrong'); break;
      case 'weak': showView('weak'); renderWeak(); break;
      case 'weakAllWrong': startWrong(); break;
      case 'weakPractice': {
        const ids = String(el.dataset.ids || '').split(',').map(x => x.trim()).filter(id => byId[id]);
        startPractice(ids, 'weak', el.dataset.title || '薄弱点专项');
        break;
      }
      case 'fav': {
        if (currentView === 'practice' && S) {
          const q = byId[S.ids[S.idx]];
          const i = DB.fav.indexOf(q.id);
          if (i >= 0) { DB.fav.splice(i, 1); toast('已取消收藏'); }
          else { DB.fav.push(q.id); toast('已加入收藏'); }
          save(); renderQuestion();
        } else { showView('list'); renderList('fav'); }
        break;
      }
      case 'continue': {
        const L = DB.last;
        if (!L || !L.ids.length) { toast('没有未完成的练习'); break; }
        newSession({ ids: L.ids, idx: L.idx || 0, picks: L.picks || {}, mode: L.mode, title: L.title || '继续练习' });
        showView('practice'); renderQuestion();
        break;
      }
      case 'dropLast': DB.last = null; save(); renderHome(); break;
      case 'exit': {
        if (S && !S.finished && Object.keys(S.picks).length) {
          saveLast();
          toast('进度已保存，可稍后继续');
        }
        S = null;
        showView('home'); renderHome();
        break;
      }
      case 'submit': submitMulti(); break;
      case 'reveal': revealEssay(); break;
      case 'next': {
        const q = byId[S.ids[S.idx]];
        if (q && q.t === 'multi' && S.picks[q.id] === undefined && (S.picks['__tmp_' + q.id] || []).length) { submitMulti(); return; }
        if (S.idx >= S.ids.length - 1) finishSession(); else nextQuestion();
        break;
      }
      case 'prev': prevQuestion(); break;
      case 'skip': nextQuestion(); break;
      case 'palette': togglePalette(); break;
      case 'again': {
        const ids = S.ids.slice();
        newSession({ ids, mode: S.mode, title: S.title, timed: S.timed, durationMs: S.durationMs });
        showView('practice'); renderQuestion();
        break;
      }
      case 'redoWrong': {
        const ids = S.ids.filter(id => {
          const q = byId[id];
          return q && q.t !== 'essay' && S.picks[id] !== undefined && !isCorrect(q, S.picks[id]);
        });
        startPractice(ids, 'wrong', '错题重做');
        break;
      }
      case 'startList': {
        if (el.dataset.kind === 'wrong') startWrong(); else startFav();
        break;
      }
      case 'sync': openSync(); break;
      case 'exportData': openExport(); break;
      case 'importData': openImport(); break;
      case 'reset': {
        if (confirm('确定清空全部练习记录？此操作不可撤销。')) {
          DB = structuredClone(DEFAULT_DB);
          save();
          renderStats();
          toast('已清空');
        }
        break;
      }
      case 'settings': openSettings(); break;
      case 'closeSettings': closeSettings(); break;
      case 'theme': {
        DB.settings.theme = DB.settings.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = DB.settings.theme;
        save();
        renderThemeBtn();
        break;
      }
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if ($('#setMask')) { closeSettings(); return; }
      if ($('#exportMask')) { closeExport(); return; }
      if ($('#importMask')) { closeImport(); return; }
    }
    if (currentView !== 'practice' || !S) return;
    if (S.autoUntil) cancelAutoNext();
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    const q = byId[S.ids[S.idx]];
    if (!q) return;

    if (/^[1-9]$/.test(e.key)) {
      const i = Number(e.key) - 1;
      if (i < q.o.length) { e.preventDefault(); chooseOption(i); }
    } else if (/^[a-dA-D]$/.test(e.key)) {
      const i = e.key.toUpperCase().charCodeAt(0) - 65;
      if (i < q.o.length) { e.preventDefault(); chooseOption(i); }
    } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      const cur = byId[S.ids[S.idx]];
      if (cur && cur.t === 'multi' && S.picks[cur.id] === undefined) { submitMulti(); }
      else if (S.idx >= S.ids.length - 1) finishSession();
      else nextQuestion();
    } else if (e.key === 'ArrowLeft') {
      prevQuestion();
    }
  });

  /* ---------------- 设置弹窗 ---------------- */
  const SPEED_OPTS = [
    { v: 0, t: '不自动' }, { v: 1000, t: '1 秒' }, { v: 2000, t: '2 秒' },
    { v: 3000, t: '3 秒' }, { v: 5000, t: '5 秒' }, { v: 8000, t: '8 秒' }
  ];
  function speedLabel(ms) {
    return ms >= 1000 ? (ms / 1000) + ' 秒' : '不自动跳题';
  }
  function openSettings() {
    closeSettings();
    const st = DB.settings;
    const seg = (key, val) => `<div class="seg" data-seg="${key}">` + SPEED_OPTS.map(o =>
      `<button data-val="${o.v}" class="${Number(val) === o.v ? 'on' : ''}">${o.t}</button>`).join('') + '</div>';

    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'setMask';
    mask.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="练习设置">
      <h3>答题节奏</h3>
      <div class="m-sub">默认答对、答错都停在解析页，读完自己点“下一题”。</div>
      <div class="set-row">
        <div class="lbl"><span>答对后</span><span class="cur">${speedLabel(st.autoCorrect)}</span></div>
        ${seg('autoCorrect', st.autoCorrect)}
      </div>
      <div class="set-row">
        <div class="lbl"><span>答错后</span><span class="cur">${speedLabel(st.autoWrong)}</span></div>
        ${seg('autoWrong', st.autoWrong)}
      </div>
      <div class="note" style="margin-top:4px">当前默认<b>不自动跳题</b>：蒙对或答错都能停下来看解析，避免漏掉知识点。若想提高刷题速度，可在这里单独设置答对后的停留秒数；倒计时期间点任意位置或按任意键即可取消。</div>
      <div class="modal-foot"><button class="btn btn-solid" data-act="closeSettings">完成</button></div>
    </div>`;
    document.body.appendChild(mask);

    mask.addEventListener('click', ev => {
      if (ev.target === mask) { closeSettings(); return; }
      const btn = ev.target.closest('[data-seg] button');
      if (btn) {
        const key = btn.parentElement.dataset.seg;
        DB.settings[key] = Number(btn.dataset.val);
        save();
        openSettings();
        toast(key === 'autoWrong'
          ? (Number(btn.dataset.val) ? '答错后 ' + speedLabel(Number(btn.dataset.val)) + '自动跳题' : '答错不再自动跳题')
          : '答对后 ' + speedLabel(Number(btn.dataset.val)) + '自动跳题');
      }
    });
  }
  function closeSettings() {
    const m = $('#setMask');
    if (m) m.remove();
  }

  function renderThemeBtn() {
    const b = $('#themeBtn');
    if (b) b.innerHTML = DB.settings.theme === 'dark' ? icon('sun') : icon('moon');
  }

  /* ---------------- 从知识手册跳转练习 ---------------- */
  // 支持 index.html?ids=b01,b02&title=补码与符号扩展
  function openFromQuery() {
    let p;
    try { p = new URLSearchParams(location.search); } catch (e) { return false; }
    const raw = p.get('ids') || '';
    const ids = Array.from(new Set(raw.split(',').map(x => x.trim()).filter(id => byId[id])));
    if (!ids.length) return false;
    startPractice(ids, 'chapter', p.get('title') || '专项练习');
    return true;
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    if (DB.settings.theme === 'dark') document.documentElement.dataset.theme = 'dark';
    renderThemeBtn();
    renderHome();
    if (!openFromQuery()) showView('home');
    if (syncConnected() && SYNC.auto) {
      setTimeout(() => { syncNow({ silent: true }); }, 1200);
    }

    // 首页按钮用 data-act，已在全局委托中处理
    timerHandle = setInterval(tick, 1000);
    window.addEventListener('beforeunload', () => { if (S && !S.finished) saveLast(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.finished) saveLast(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
