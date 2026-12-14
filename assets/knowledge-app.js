/* ===========================================================
   知识手册页面逻辑
   - 读取 window.QBANK（题库）与 window.KBANK（知识点卡片）
   - 只读 localStorage 中的练习记录，用于显示已练/答对/错题状态
   - 不修改答题、计分、错题本等任何主应用逻辑
   =========================================================== */
(function () {
  'use strict';

  const KEY = 'hw_ic_quiz_v1';
  const LETTER = 'ABCDEF';
  const KB = window.KBANK || { cards: [], modules: [], qmeta: {} };
  const BANK = window.QBANK || [];
  const TYPE_NAME = { single: '单选题', multi: '多选题', judge: '判断题', essay: '主观题' };
  const TYPE_CLASS = { single: 'type-single', multi: 'type-multi', judge: 'type-judge', essay: 'type-essay' };

  const MOD = {};
  (KB.modules || []).forEach(m => { MOD[m.id] = m; });
  const QBY = {};
  BANK.forEach(q => { QBY[q.id] = q; });

  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const strip = s => String(s == null ? '' : s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const enc = s => encodeURIComponent(s);
  const uniq = arr => Array.from(new Set(arr));

  /* ---------------- 读取本机练习记录（只读） ---------------- */
  function loadDB() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  let DB = loadDB();
  let answers = (DB && DB.answers) || {};
  let wrongs = (DB && DB.wrong) || {};
  let favs = new Set((DB && DB.fav) || []);

  function reloadDB() {
    DB = loadDB();
    answers = (DB && DB.answers) || {};
    wrongs = (DB && DB.wrong) || {};
    favs = new Set((DB && DB.fav) || []);
  }

  /* ---------------- 主题 ---------------- */
  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';

  function applyTheme() {
    const dark = !!(DB && DB.settings && DB.settings.theme === 'dark');
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const b = $('#themeBtn');
    if (b) b.innerHTML = dark ? SUN : MOON;
  }

  function toggleTheme() {
    let d = {};
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) d = JSON.parse(raw) || {};
    } catch (e) { d = {}; }
    d.settings = Object.assign({}, d.settings || {});
    d.settings.theme = d.settings.theme === 'dark' ? 'light' : 'dark';
    d.settings.autoV = 2;
    if (d.settings.autoCorrect == null) d.settings.autoCorrect = 0;
    if (d.settings.autoWrong == null) d.settings.autoWrong = 0;
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    DB = d;
    applyTheme();
  }

  /* ---------------- 搜索与筛选状态 ---------------- */
  const state = { m: 'all', tag1: 'all', kw: '' };
  try {
    const p = new URLSearchParams(location.search);
    if (p.get('m') && MOD[p.get('m')]) state.m = p.get('m');
    if (p.get('tag')) state.tag1 = p.get('tag');
    if (p.get('q')) state.kw = p.get('q');
  } catch (e) {}

  const hashId = (location.hash || '').replace(/^#/, '');
  if (hashId) {
    const hit = (KB.cards || []).filter(c => 'k-' + c.id === hashId)[0];
    if (hit) { state.m = hit.m; state.tag1 = hit.tag1; }
  }

  function syncUrl() {
    try {
      const p = new URLSearchParams();
      if (state.m !== 'all') p.set('m', state.m);
      if (state.tag1 !== 'all') p.set('tag', state.tag1);
      if (state.kw.trim()) p.set('q', state.kw.trim());
      const qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    } catch (e) {}
  }

  /* ---------------- 统计 ---------------- */
  function cardStat(c) {
    let prac = 0, ok = 0, wrong = 0;
    const ids = c.qids || [];
    ids.forEach(id => {
      if (answers[id]) { prac++; if (answers[id].ok) ok++; }
      if (wrongs[id]) wrong++;
    });
    return { prac: prac, ok: ok, wrong: wrong, total: ids.length };
  }

  function pageStat() {
    let pracCards = 0;
    const seen = {};
    (KB.cards || []).forEach(c => {
      const s = cardStat(c);
      if (s.prac) pracCards++;
      (c.qids || []).forEach(id => { if (answers[id]) seen[id] = 1; });
    });
    let answered = 0, correct = 0;
    BANK.forEach(q => {
      if (q.t === 'essay') return;
      if (answers[q.id]) { answered++; if (answers[q.id].ok) correct++; }
    });
    return {
      cards: (KB.cards || []).length,
      covered: Object.keys(seen).length,
      pracCards: pracCards,
      answered: answered,
      correct: correct,
      accuracy: answered ? Math.round(correct / answered * 100) : 0
    };
  }

  /* ---------------- 卡片搜索索引 ---------------- */
  const HAY = {};
  function cardHay(c) {
    if (HAY[c.id]) return HAY[c.id];
    let s = [c.tag1, c.tag2, c.title || '', (c.points || []).join(' '), (c.pitfalls || []).join(' '), c.mnemonic || ''].join(' ');
    (c.qids || []).forEach(id => {
      const q = QBY[id];
      if (!q) return;
      s += ' ' + strip(q.q) + ' ' + (q.o || []).map(strip).join(' ') + ' ' + strip(q.e || '');
      const m = (KB.qmeta || {})[id];
      if (m) s += ' ' + m.join(' ');
    });
    HAY[c.id] = s.toLowerCase();
    return HAY[c.id];
  }

  function filtered() {
    const kw = (state.kw || '').trim().toLowerCase();
    return (KB.cards || []).filter(c => {
      if (state.m !== 'all' && c.m !== state.m) return false;
      if (state.tag1 !== 'all' && c.tag1 !== state.tag1) return false;
      if (kw && cardHay(c).indexOf(kw) < 0) return false;
      return true;
    });
  }

  /* ---------------- 结论渲染 ---------------- */
  function conclusionHTML(q) {
    if (q.t === 'essay') {
      const pts = Array.isArray(q.a) ? q.a : (q.a ? [q.a] : []);
      return '<ul class="kb-ans-list">' + pts.map(p => '<li>' + p + '</li>').join('') + '</ul>';
    }
    if (q.t === 'judge') return q.a === 0 ? '正确' : '错误';
    const idx = q.t === 'multi' ? (q.a || []) : [Number(q.a)];
    return idx.map(i => '<span class="kb-ans-item"><b>' + LETTER[i] + '</b>' + (q.o[i] == null ? '' : q.o[i]) + '</span>').join('');
  }

  function qHTML(id) {
    const q = QBY[id];
    if (!q) return '';
    const rec = answers[id];
    let stat = '未练', cls = 'none';
    if (rec) {
      if (q.t === 'essay') { stat = '已作答'; cls = 'done'; }
      else { stat = rec.ok ? '答对' : '答错'; cls = rec.ok ? 'ok' : 'bad'; }
    }
    if (wrongs[id]) stat += ' · 错题本';
    if (favs.has(id)) stat += ' · ★';
    const meta = (KB.qmeta || {})[id] || [];
    return '<div class="kb-q">' +
      '<div class="kb-q-head">' +
        '<span class="tag ' + (TYPE_CLASS[q.t] || '') + '">' + (TYPE_NAME[q.t] || q.t) + '</span>' +
        '<span class="kb-q-stat ' + cls + '">' + stat + '</span>' +
        '<a class="kb-q-link" href="index.html?ids=' + enc(id) + '&amp;title=' + enc('单题回看 · ' + q.id) + '">单题</a>' +
      '</div>' +
      '<div class="kb-q-text">' + q.q + '</div>' +
      '<div class="kb-q-meta">' +
        (meta[0] ? '<span><b>考点</b>' + esc(meta[0]) + '</span>' : '') +
        (meta[1] ? '<span><b>易错</b>' + esc(meta[1]) + '</span>' : '') +
      '</div>' +
      '<div class="kb-q-ans"><b>正确结论</b>' + conclusionHTML(q) + '</div>' +
    '</div>';
  }

  function cardHTML(c) {
    const m = MOD[c.m] || { name: c.m, icon: '', color: 'var(--brand-3)' };
    const s = cardStat(c);
    const qids = (c.qids || []).join(',');
    const href = 'index.html?ids=' + enc(qids) + '&amp;title=' + enc('知识手册 · ' + c.tag2);
    const pct = s.total ? Math.round(s.prac / s.total * 100) : 0;
    return '<article class="kb-card" id="k-' + c.id + '" style="--mc:' + m.color + '">' +
      '<div class="kb-card-top">' +
        '<div class="kb-tags">' +
          '<span class="tag">' + (m.icon || '') + ' ' + esc(m.name) + '</span>' +
          '<span class="tag kb-tag1">' + esc(c.tag1) + '</span>' +
        '</div>' +
        '<span class="kb-qcount">' + s.total + ' 题</span>' +
      '</div>' +
      '<h3 class="kb-title">' + esc(c.tag2) + '</h3>' +
      (c.title && c.title !== c.tag2 ? '<div class="kb-subtitle">' + esc(c.title) + '</div>' : '') +
      '<div class="kb-sec">' +
        '<div class="kb-sec-h">核心结论</div>' +
        '<ul>' + (c.points || []).map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>' +
      '</div>' +
      '<div class="kb-sec kb-pit">' +
        '<div class="kb-sec-h">易错点</div>' +
        '<ul>' + (c.pitfalls || []).map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>' +
      '</div>' +
      (c.mnemonic ? '<div class="kb-mnemonic"><b>记忆</b>' + esc(c.mnemonic) + '</div>' : '') +
      '<div class="kb-card-foot">' +
        '<div class="kb-progress">' +
          '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
          '<span>已练 ' + s.prac + '/' + s.total + (s.prac ? ' · 答对 ' + s.ok : '') + (s.wrong ? ' · 错题本 ' + s.wrong : '') + '</span>' +
        '</div>' +
        '<div class="kb-actions">' +
          '<button class="btn btn-line" data-kbtoggle="' + c.id + '">展开题目与答案</button>' +
          '<a class="btn btn-solid" href="' + href + '">专项练习</a>' +
        '</div>' +
      '</div>' +
      '<div class="kb-qlist" id="qlist-' + c.id + '" hidden>' + (c.qids || []).map(qHTML).join('') + '</div>' +
    '</article>';
  }

  /* ---------------- 渲染 ---------------- */
  function renderHero() {
    const s = pageStat();
    const el = $('#kbHero');
    if (!el) return;
    const sub = $('.brand-txt span');
    if (sub) sub.textContent = s.cards + ' 个知识点 · 覆盖 ' + BANK.length + ' 题 · 按模块与两级标签浏览';
    el.innerHTML =
      '<div class="hero-badge">📚 知识手册 · ' + s.cards + ' 个知识点 · 覆盖 ' + BANK.length + ' 题</div>' +
      '<h1>把 ' + BANK.length + ' 道题，串成可复习的知识体系</h1>' +
      '<p>按「模块 → 一级标签 → 二级知识点」三层浏览。每张卡片给出核心结论、典型易错点和对应题目，可一键进入专项练习；已练状态直接读取本机记录。</p>' +
      '<div class="kb-hero-stats">' +
        '<div class="hero-stat"><b>' + s.cards + '</b><span>知识点</span></div>' +
        '<div class="hero-stat"><b>' + BANK.length + '</b><span>覆盖题目</span></div>' +
        '<div class="hero-stat"><b>' + s.answered + '</b><span>已作答</span></div>' +
        '<div class="hero-stat"><b>' + s.accuracy + '%</b><span>客观题正确率</span></div>' +
        '<div class="hero-stat"><b>' + s.pracCards + '</b><span>已练知识点</span></div>' +
      '</div>' +
      '<div class="hero-cta">' +
        '<a class="btn btn-primary" href="index.html">去刷题</a>' +
        '<a class="btn btn-ghost" href="#kbList" data-kbjumplist>浏览知识点</a>' +
      '</div>';
  }

  function renderChips() {
    const mods = [{ id: 'all', name: '全部模块', icon: '🗂' }].concat(KB.modules || []);
    const mc = $('#modChips');
    if (mc) {
      mc.innerHTML = mods.map(m => {
        const n = m.id === 'all' ? (KB.cards || []).length : (KB.cards || []).filter(c => c.m === m.id).length;
        return '<button class="kb-chip' + (state.m === m.id ? ' on' : '') + '" data-modfilter="' + m.id + '">' +
          (m.icon ? '<span class="kb-chip-ico">' + m.icon + '</span>' : '') + esc(m.name) + '<i>' + n + '</i></button>';
      }).join('');
    }
    const tc = $('#tagChips');
    if (!tc) return;
    if (state.m === 'all') {
      tc.innerHTML = '<span class="kb-hint">选择具体模块后，可按一级标签进一步筛选</span>';
      return;
    }
    const cards = (KB.cards || []).filter(c => c.m === state.m);
    const tags = uniq(cards.map(c => c.tag1));
    if (state.tag1 !== 'all' && tags.indexOf(state.tag1) < 0) state.tag1 = 'all';
    tc.innerHTML = '<button class="kb-chip' + (state.tag1 === 'all' ? ' on' : '') + '" data-tagfilter="all">全部标签<i>' + cards.length + '</i></button>' +
      tags.map(t => {
        const n = cards.filter(c => c.tag1 === t).length;
        return '<button class="kb-chip' + (state.tag1 === t ? ' on' : '') + '" data-tagfilter="' + esc(t) + '">' + esc(t) + '<i>' + n + '</i></button>';
      }).join('');
  }

  function renderList() {
    const cards = filtered();
    const list = $('#kbList');
    const empty = $('#kbEmpty');
    const result = $('#kbResult');
    if (!list) return;
    if (!cards.length) {
      list.innerHTML = '';
      if (result) result.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        empty.innerHTML = '<div class="ico">🔍</div><div>没有匹配的知识点，换个关键词或清空筛选试试</div>' +
          '<div style="margin-top:16px"><button class="btn btn-line" data-kbclear>清空筛选</button></div>';
      }
      return;
    }
    if (empty) empty.hidden = true;

    const qCount = cards.reduce((n, c) => n + (c.qids || []).length, 0);
    if (result) {
      const parts = ['共 <b>' + cards.length + '</b> 个知识点', '<b>' + qCount + '</b> 道题'];
      if (state.m !== 'all' && MOD[state.m]) parts.push('模块：' + esc(MOD[state.m].name));
      if (state.tag1 !== 'all') parts.push('标签：' + esc(state.tag1));
      if (state.kw.trim()) parts.push('关键词：' + esc(state.kw.trim()));
      result.innerHTML = parts.join(' · ');
    }

    const groups = [];
    const map = {};
    cards.forEach(c => {
      const mid = state.m === 'all' ? c.m : state.m;
      if (!map[mid]) { map[mid] = []; groups.push(mid); }
      map[mid].push(c);
    });

    list.innerHTML = groups.map(mid => {
      const m = MOD[mid] || { name: mid, icon: '', color: 'var(--brand-3)' };
      const mc = map[mid];
      const allIds = mc.reduce((a, c) => a.concat(c.qids || []), []);
      const tag1s = uniq(mc.map(c => c.tag1));
      const head = state.m === 'all'
        ? '<div class="kb-mod-head" style="--mc:' + m.color + '">' +
            '<div class="kb-mod-ico">' + (m.icon || '') + '</div>' +
            '<div class="kb-mod-txt"><h2>' + esc(m.name) + '</h2><span>' + mc.length + ' 个知识点 · ' + allIds.length + ' 题</span></div>' +
            '<a class="kb-mod-link" href="index.html?ids=' + enc(allIds.join(',')) + '&amp;title=' + enc(m.name) + '">练本模块</a>' +
          '</div>'
        : '';
      return '<section class="kb-module">' + head + tag1s.map(t => {
        const cs = mc.filter(c => c.tag1 === t);
        return '<div class="kb-group-head"><span>' + esc(t) + '</span><i>' + cs.length + ' 个知识点</i></div>' +
          '<div class="kb-cards">' + cs.map(cardHTML).join('') + '</div>';
      }).join('') + '</section>';
    }).join('');
  }

  function renderAll() {
    reloadDB();
    applyTheme();
    renderHero();
    renderChips();
    renderList();
  }

  /* ---------------- 跳转到锚点 ---------------- */
  function jumpToHash() {
    const id = (location.hash || '').replace(/^#/, '');
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList.add('kb-flash');
      setTimeout(() => el.classList.remove('kb-flash'), 1600);
    }, 100);
  }

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', e => {
    const modBtn = e.target.closest('[data-modfilter]');
    if (modBtn) {
      state.m = modBtn.dataset.modfilter;
      state.tag1 = 'all';
      syncUrl();
      renderChips();
      renderList();
      return;
    }
    const tagBtn = e.target.closest('[data-tagfilter]');
    if (tagBtn) {
      state.tag1 = tagBtn.dataset.tagfilter;
      syncUrl();
      renderChips();
      renderList();
      return;
    }
    const toggle = e.target.closest('[data-kbtoggle]');
    if (toggle) {
      const box = $('#qlist-' + toggle.dataset.kbtoggle);
      if (!box) return;
      const open = box.hidden;
      box.hidden = !open;
      toggle.textContent = open ? '收起题目与答案' : '展开题目与答案';
      return;
    }
    if (e.target.closest('[data-kbclear]')) {
      state.m = 'all';
      state.tag1 = 'all';
      state.kw = '';
      const inp = $('#kbSearch');
      if (inp) inp.value = '';
      syncUrl();
      renderChips();
      renderList();
      return;
    }
    if (e.target.closest('[data-kbjumplist]')) {
      const el = $('#kbList');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (e.target.closest('[data-act="theme"]')) {
      toggleTheme();
    }
  });

  const search = $('#kbSearch');
  if (search) {
    search.value = state.kw || '';
    let timer = null;
    search.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.kw = search.value;
        syncUrl();
        renderList();
      }, 180);
    });
  }

  // 从练习页返回时刷新已练状态
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      reloadDB();
      renderHero();
      renderList();
    }
  });

  applyTheme();
  renderHero();
  renderChips();
  renderList();
  jumpToHash();
})();
