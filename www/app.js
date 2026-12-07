(() => {
  'use strict';

  /* ---------- 공통 도구 ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad = n => String(n).padStart(2, '0');

  const store = {
    get(k, d) { try { const v = localStorage.getItem('w11.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('w11.' + k, JSON.stringify(v)); } catch (e) { /* 저장 공간이 없으면 무시 */ } },
  };

  // 한 번 눌러 확인 후 두 번째 누르면 실행 (confirm 창을 쓰지 않으려고)
  function sure(btn, fn) {
    if (btn.dataset.armed) {
      clearTimeout(Number(btn.dataset.armed));
      btn.removeAttribute('data-armed');
      btn.textContent = btn.dataset.label;
      return fn();
    }
    btn.dataset.label = btn.textContent;
    btn.textContent = '한 번 더 누르면 지워요';
    btn.dataset.armed = String(setTimeout(() => {
      btn.textContent = btn.dataset.label;
      btn.removeAttribute('data-armed');
    }, 3000));
  }

  const COARSE = matchMedia('(pointer: coarse)').matches;
  const isSmall = () => innerWidth < 700;

  /* ---------- 데이터 ---------- */
  const ACCENTS = ['#0067c0', '#8764b8', '#e3008c', '#ca5010', '#107c10', '#008272'];
  const WALLS = { blue: '파랑', purple: '보라', green: '초록' };
  // Windows 11 풍 선 아이콘 (SVG)
  const svg = (body, c) => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const SVG_ICON = {
    memo: svg('<rect x="4.5" y="3" width="15" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>', '#0078d4'),
    calc: svg('<rect x="5" y="3" width="14" height="18" rx="2.2"/><rect x="8" y="6" width="8" height="3" rx=".6"/><path d="M9 13.5h.01M12 13.5h.01M15 13.5h.01M9 17.5h.01M12 17.5h.01M15 17.5h.01" stroke-width="2.6"/>', '#107c10'),
    paint: svg('<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.4-1.3-.2-.4-.3-.8-.3-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="10" r="1.1"/><circle cx="11" cy="7.2" r="1.1"/><circle cx="15.5" cy="8" r="1.1"/>', '#e3008c'),
    files: svg('<path d="M3 7a2 2 0 0 1 2-2h4.2l2 2.2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="#ffd66b" stroke="#d89b00"/>', '#d89b00'),
    settings: svg('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>', '#5d5d5d'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', '#0078d4'),
    trash: svg('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5"/>', '#5d6d7e'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.8" r=".7" fill="currentColor"/>', '#0078d4'),
    txt: svg('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 15h6M9 18h4"/>', '#0078d4'),
    img: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.6"/><path d="M4 17l5-4.5 3.5 3 2.5-2 5 4"/>', '#107c10'),
    browser: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>', '#0078d4'),
    link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', '#0078d4'),
  };
  const CAP = {
    min: '<svg viewBox="0 0 10 10"><path d="M0 5h10" stroke="currentColor"/></svg>',
    max: '<svg viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9" fill="none" stroke="currentColor"/></svg>',
    restore: '<svg viewBox="0 0 10 10"><path d="M2.5 .5h7v7M.5 2.5h7v7h-7z" fill="none" stroke="currentColor"/></svg>',
    close: '<svg viewBox="0 0 10 10"><path d="M0 0l10 10M10 0L0 10" stroke="currentColor"/></svg>',
  };
  const ICON_OF = { txt: SVG_ICON.txt, img: SVG_ICON.img, folder: SVG_ICON.files, link: SVG_ICON.link };
  const DEFAULT_FS = {
    '바탕 화면': [
      { n: '메모장 바로가기', t: 'link', app: 'memo' },
      { n: '계산기 바로가기', t: 'link', app: 'calc' },
    ],
    '문서': [
      { n: '읽기 연습.txt', t: 'txt', b: '오늘은 맑은 날입니다.\n교실에서 친구들과 즐겁게 공부했습니다.' },
      { n: '할 일 목록.txt', t: 'txt', b: '1. 준비물 챙기기\n2. 숙제 하기\n3. 책 읽기' },
    ],
    '사진': [
      { n: '풍경.png', t: 'img' },
      { n: '우리 교실.jpg', t: 'img' },
    ],
    '다운로드': [
      { n: '안내문.txt', t: 'txt', b: '이 화면은 컴퓨터 사용법을 익히기 위한 연습용 모의 화면입니다.\n실제 컴퓨터 파일과 연결되지 않아요.' },
    ],
  };
  const KEYS = ['C', '⌫', '÷', '×', '7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', '=', '0', '.'];
  const PAINT_COLORS = ['#1b1b1b', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#ffffff'];

  /* ---------- 앱 목록 ---------- */
  const APPS = {
    memo: { name: '메모장', icon: SVG_ICON.memo, w: 620, h: 440, open: openMemo },
    calc: { name: '계산기', icon: SVG_ICON.calc, w: 340, h: 500, open: openCalc },
    paint: { name: '그림판', icon: SVG_ICON.paint, w: 720, h: 560, open: openPaint },
    files: { name: '파일 탐색기', icon: SVG_ICON.files, w: 800, h: 520, open: openFiles },
    settings: { name: '설정', icon: SVG_ICON.settings, w: 660, h: 480, open: openSettings },
    clock: { name: '시계', icon: SVG_ICON.clock, w: 420, h: 330, open: openClock },
    trash: { name: '휴지통', icon: SVG_ICON.trash, w: 560, h: 400, open: openTrash },
    info: { name: '이 화면 정보', icon: SVG_ICON.info, w: 460, h: 300, open: openInfo },
    browser: { name: '인터넷 브라우저', icon: SVG_ICON.browser, w: 900, h: 600, open: openBrowser },
  };
  // 사용자가 바꾸기 전의 기본 이름·아이콘
  const BASE = Object.fromEntries(Object.entries(APPS).map(([id, a]) => [id, { name: a.name, icon: a.icon }]));

  // 앱 이름·아이콘을 사용자 설정으로 덮어쓰기
  function applyMeta() {
    const meta = store.get('appmeta', {});
    for (const id of Object.keys(BASE)) {
      APPS[id].name = meta[id]?.name || BASE[id].name;
      APPS[id].icon = meta[id]?.icon || BASE[id].icon;
    }
    for (const w of wins.values()) {
      $('.wt', w.el).textContent = APPS[w.appId].name;
      $('.wi', w.el).textContent = APPS[w.appId].icon;
    }
    renderDesktopIcons();
    renderTaskbar();
  }

  // Alt+Tab: 다음 창으로 전환
  function cycleWin() {
    const list = [...wins.values()];
    if (list.length < 2) return;
    const idx = list.findIndex(w => w.id === activeId);
    const next = list[(idx + 1) % list.length];
    if (next.min) setMin(next, false); else focus(next);
  }

  const SCALES = [0.8, 1, 1.25];
  const ICON_CHOICES = ['📘', '🧭', '🎵', '🧩', '🌟', '🐧', '🖊️', '🎯', '📷', '🗺️', '🏠', '🧪'];
  const VERSION = '1.3.0';

  let SET = { dark: false, accent: ACCENTS[0], wall: 'blue', scale: 1, ...store.get('set', {}) };
  let recent = store.get('recent', []);
  const wins = new Map();
  let seq = 0, zTop = 100, activeId = null;

  const desk = $('#desktop');
  const layer = $('#windows');
  const startEl = $('#start');
  const ctx = $('#ctx');

  function getFS() { return store.get('fs', null) || JSON.parse(JSON.stringify(DEFAULT_FS)); }

  /* ---------- 설정 적용 ---------- */
  function applySet() {
    document.body.classList.toggle('dark', !!SET.dark);
    document.documentElement.style.setProperty('--accent', SET.accent);
    document.body.style.zoom = SET.scale; // 화면 배율
    for (const el of [desk, $('#lock')]) {
      Object.keys(WALLS).forEach(k => el.classList.remove('wp-' + k));
      el.classList.add('wp-' + SET.wall);
    }
  }

  /* ---------- 창 관리 ---------- */
  function rememberRecent(id) {
    recent = [id, ...recent.filter(x => x !== id)].slice(0, 8);
    store.set('recent', recent);
  }

  function placeRect(w) {
    Object.assign(w.el.style, {
      left: w.rect.left + 'px', top: w.rect.top + 'px',
      width: w.rect.width + 'px', height: w.rect.height + 'px',
    });
  }

  function openApp(id) {
    const app = APPS[id];
    if (!app) return;
    rememberRecent(id);
    for (const w of wins.values()) {
      if (w.appId === id) { if (w.min) setMin(w, false); else focus(w); return; }
    }
    const el = document.createElement('section');
    el.className = 'win';
    el.innerHTML = `<header class="win-bar"><span class="wi">${app.icon}</span><span class="wt">${esc(app.name)}</span>
      <div class="ctrls"><button data-c="min" title="최소화">${CAP.min}</button><button data-c="max" title="최대화">${CAP.max}</button><button data-c="close" class="cls" title="닫기">${CAP.close}</button></div></header>
      <div class="win-body"></div>`;
    layer.appendChild(el);
    const w = { id: ++seq, appId: id, el, min: false, max: false, rect: null };
    wins.set(w.id, w);
    if (isSmall()) {
      w.max = true;
      el.classList.add('max');
    } else {
      const n = wins.size - 1;
      const W = clamp(app.w, 300, layer.clientWidth - 40);
      const H = clamp(app.h, 240, layer.clientHeight - 40);
      w.rect = { left: 40 + (n * 30) % 240, top: 20 + (n * 30) % 160, width: W, height: H };
      placeRect(w);
    }
    app.open($('.win-body', el), w);
    bindWin(w);
    focus(w);
    return w;
  }

  function bindWin(w) {
    const bar = $('.win-bar', w.el);
    w.el.addEventListener('pointerdown', () => focus(w), true);
    $('.ctrls', w.el).addEventListener('click', e => {
      const c = e.target.closest('button');
      if (!c) return;
      if (c.dataset.c === 'min') setMin(w, true);
      else if (c.dataset.c === 'max') toggleMax(w);
      else closeWin(w);
    });
    bar.addEventListener('dblclick', e => { if (!e.target.closest('button')) toggleMax(w); });

    // 오른쪽 아래 모서리를 끌어 창 크기 바꾸기
    const grip = document.createElement('div');
    grip.className = 'grip';
    w.el.appendChild(grip);
    grip.addEventListener('pointerdown', e => {
      if (w.max || isSmall()) return;
      e.preventDefault();
      e.stopPropagation();
      focus(w);
      const sx = e.clientX, sy = e.clientY, sw = w.rect.width, sh = w.rect.height;
      const lr = layer.getBoundingClientRect();
      const move = ev => {
        w.rect.width = clamp(sw + ev.clientX - sx, 280, lr.width - w.rect.left);
        w.rect.height = clamp(sh + ev.clientY - sy, 200, lr.height - w.rect.top);
        placeRect(w);
      };
      const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    });
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || w.max || isSmall()) return;
      e.preventDefault();
      const r = w.el.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      const lr = layer.getBoundingClientRect();
      const move = ev => {
        w.rect.left = clamp(ev.clientX - dx - lr.left, -r.width + 120, lr.width - 120);
        w.rect.top = clamp(ev.clientY - dy - lr.top, 0, lr.height - 40);
        placeRect(w);
      };
      const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    });
  }

  function focus(w) {
    if (w.min) return;
    activeId = w.id;
    zTop += 1;
    w.el.style.zIndex = zTop;
    for (const x of wins.values()) x.el.classList.toggle('inactive', x !== w);
    renderTaskbar();
  }

  function setMin(w, on) {
    w.min = on;
    w.el.classList.toggle('hidden', on);
    if (on && activeId === w.id) activeId = null;
    if (on) renderTaskbar(); else focus(w);
  }

  function toggleMax(w) {
    if (isSmall()) return;
    w.max = !w.max;
    w.el.classList.toggle('max', w.max);
    $('[data-c=max]', w.el).innerHTML = w.max ? CAP.restore : CAP.max;
  }

  function closeWin(w) {
    w.el.remove();
    wins.delete(w.id);
    if (activeId === w.id) activeId = null;
    renderTaskbar();
  }

  function renderTaskbar() {
    $('#tb-apps').innerHTML = [...wins.values()].map(w => {
      const a = APPS[w.appId];
      const cls = ['tb-btn', w.id === activeId ? 'on' : '', w.min ? '' : 'open'].join(' ');
      return `<button class="${cls}" data-win="${w.id}" title="${esc(a.name)}"><span class="ii">${a.icon}</span></button>`;
    }).join('');
  }

  $('#tb-apps').addEventListener('click', e => {
    const b = e.target.closest('[data-win]');
    if (!b) return;
    const w = wins.get(Number(b.dataset.win));
    if (!w) return;
    if (w.min) setMin(w, false);
    else if (w.id === activeId) setMin(w, true);
    else focus(w);
  });

  /* ---------- 바탕 화면 ---------- */
  function renderDesktopIcons() {
    $('#icons').innerHTML = Object.entries(APPS).map(([id, a]) =>
      `<button class="icon" data-app="${id}"><span class="ii">${a.icon}</span><span>${esc(a.name)}</span></button>`).join('');
  }

  $('#icons').addEventListener('click', e => {
    const b = e.target.closest('.icon');
    if (!b) return;
    $$('.icon.sel').forEach(x => x.classList.remove('sel'));
    b.classList.add('sel');
    if (COARSE) openApp(b.dataset.app);
  });
  $('#icons').addEventListener('dblclick', e => {
    const b = e.target.closest('.icon');
    if (b && !COARSE) openApp(b.dataset.app);
  });
  desk.addEventListener('pointerdown', e => {
    if (!e.target.closest('.icon')) $$('.icon.sel').forEach(x => x.classList.remove('sel'));
  });

  const CTX = {
    memo: () => openApp('memo'),
    refresh: () => renderDesktopIcons(),
    settings: () => openApp('settings'),
    trash: () => openApp('trash'),
  };
  const CTX_ITEMS = [['memo', '새 메모장'], ['refresh', '바탕 화면 새로 고침'], null, ['settings', '개인 설정'], ['trash', '휴지통 열기']];

  function showCtx(x, y) {
    ctx.innerHTML = CTX_ITEMS.map(it => it ? `<button data-cx="${it[0]}">${it[1]}</button>` : '<hr>').join('');
    ctx.classList.remove('hidden');
    const r = ctx.getBoundingClientRect();
    ctx.style.left = clamp(x, 4, innerWidth - r.width - 4) + 'px';
    ctx.style.top = clamp(y, 4, innerHeight - r.height - 60) + 'px';
  }

  desk.addEventListener('contextmenu', e => {
    if (e.target.closest('.win')) return;
    e.preventDefault();
    showCtx(e.clientX, e.clientY);
  });
  ctx.addEventListener('click', e => {
    const b = e.target.closest('[data-cx]');
    if (!b) return;
    ctx.classList.add('hidden');
    CTX[b.dataset.cx]?.();
  });

  /* ---------- 시작 메뉴 · 전원 ---------- */
  function renderStart(q) {
    const s = q.trim().toLowerCase();
    const list = Object.entries(APPS).filter(([, a]) => !s || a.name.toLowerCase().includes(s));
    $('#start-pinned').innerHTML = list.map(([id, a]) =>
      `<button class="sg" data-app="${id}"><span class="ii">${a.icon}</span><span>${esc(a.name)}</span></button>`).join('')
      || '<p class="muted pad">검색 결과가 없어요</p>';
    const rec = recent.filter(id => APPS[id]).slice(0, 5);
    $('#start-recent').innerHTML = s ? '' : (rec.length
      ? rec.map(id => `<button class="sl" data-app="${id}"><span class="ii">${APPS[id].icon}</span><span>${esc(APPS[id].name)}</span></button>`).join('')
      : '<p class="muted pad">아직 연 앱이 없어요</p>');
  }

  function toggleStart(force) {
    const open = force ?? startEl.classList.contains('hidden');
    startEl.classList.toggle('hidden', !open);
    $('#pmenu').classList.add('hidden');
    if (open) {
      $('#start-q').value = '';
      renderStart('');
      if (!COARSE) setTimeout(() => $('#start-q').focus(), 60);
    }
  }

  $('#btn-start').addEventListener('click', () => toggleStart());
  $('#clock').addEventListener('click', () => openApp('clock'));
  $('#start-q').addEventListener('input', e => renderStart(e.target.value));
  $('#start-q').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const first = $('#start-pinned [data-app]');
    if (first) { openApp(first.dataset.app); toggleStart(false); }
  });
  startEl.addEventListener('click', e => {
    const b = e.target.closest('[data-app]');
    if (b) { openApp(b.dataset.app); toggleStart(false); return; }
    const p = e.target.closest('[data-pw]');
    if (p) {
      toggleStart(false);
      if (p.dataset.pw === 'lock') lockScreen(); else restart();
    }
  });
  $('#power').addEventListener('click', () => $('#pmenu').classList.toggle('hidden'));

  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#ctx')) ctx.classList.add('hidden');
    if (!e.target.closest('#start,#btn-start')) startEl.classList.add('hidden');
    if (!e.target.closest('#pmenu,#power')) $('#pmenu').classList.add('hidden');
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      ctx.classList.add('hidden');
      startEl.classList.add('hidden');
      $('#pmenu').classList.add('hidden');
    } else if (e.altKey && e.key === 'F4') {
      e.preventDefault();
      const w = wins.get(activeId);
      if (w) closeWin(w);
    } else if (e.altKey && e.key === 'Tab') {
      e.preventDefault();
      cycleWin();
    }
  });

  function bootScreen(ms) {
    const b = $('#boot');
    b.classList.remove('hidden');
    setTimeout(() => b.classList.add('hidden'), ms);
  }
  function restart() {
    for (const w of [...wins.values()]) closeWin(w);
    bootScreen(2200);
  }
  function lockScreen() {
    $('#lock').classList.remove('hidden');
    tick();
  }
  $('#lock').addEventListener('pointerdown', () => $('#lock').classList.add('hidden'));

  /* ---------- 시계 ---------- */
  const DATE_OPTS = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
  function tick() {
    const d = new Date(), h = d.getHours();
    const ap = h < 12 ? '오전' : '오후', h12 = h % 12 || 12;
    const hm = `${ap} ${h12}:${pad(d.getMinutes())}`;
    $('#clock').innerHTML = `<b>${hm}</b><span>${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}</span>`;
    $('#lock-time').textContent = hm;
    $('#lock-date').textContent = d.toLocaleDateString('ko-KR', DATE_OPTS);
    $$('[data-live=clock]').forEach(el => {
      el.querySelector('.big').textContent = `${pad(h)}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      el.querySelector('.dt').textContent = d.toLocaleDateString('ko-KR', DATE_OPTS);
    });
  }

  /* ---------- 앱: 메모장 ---------- */
  function openMemo(body) {
    body.innerHTML = `<div class="app">
      <div class="tools"><button class="btn" data-m="new">새로 만들기</button><button class="btn primary" data-m="save">저장</button><span class="status" id="m-st">입력하면 자동으로 저장돼요</span></div>
      <textarea class="memo" id="m-txt" spellcheck="false" placeholder="여기에 입력하세요"></textarea>
      <div class="sbar" id="m-cnt"></div></div>`;
    const ta = $('#m-txt', body), st = $('#m-st', body), cnt = $('#m-cnt', body);
    ta.value = store.get('memo', '');
    let timer = 0;
    const count = () => { cnt.textContent = `글자 수 ${ta.value.length}`; };
    const save = msg => { store.set('memo', ta.value); st.textContent = msg; };
    ta.addEventListener('input', () => {
      count();
      clearTimeout(timer);
      timer = setTimeout(() => save('자동 저장됨'), 600);
    });
    count();
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      if (b.dataset.m === 'save') save('저장했어요');
      if (b.dataset.m === 'new') sure(b, () => { ta.value = ''; count(); save('새 메모'); });
    });
  }

  /* ---------- 앱: 계산기 ---------- */
  function calcExpr(s) {
    const toks = (s.match(/\d+\.?\d*|\.\d+|[−+×÷\-]/g) || []).map(x => ({ '−': '-', '×': '*', '÷': '/' }[x] || x));
    if (toks[0] === '-') toks.unshift('0');
    while (toks.length && /^[+\-*/]$/.test(toks[toks.length - 1])) toks.pop();
    if (!toks.length) return null;
    const P = { '+': 1, '-': 1, '*': 2, '/': 2 }, out = [], ops = [];
    for (const t of toks) {
      if (P[t]) {
        while (ops.length && P[ops[ops.length - 1]] >= P[t]) out.push(ops.pop());
        ops.push(t);
      } else out.push(parseFloat(t));
    }
    while (ops.length) out.push(ops.pop());
    const st = [];
    for (const t of out) {
      if (typeof t === 'number') { st.push(t); continue; }
      if (st.length < 2) return null;
      const b = st.pop(), a = st.pop();
      st.push(t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : a / b);
    }
    return st.length === 1 && isFinite(st[0]) ? st[0] : null;
  }
  const fmt = v => Number.isInteger(v) ? v.toLocaleString('ko-KR') : String(Number(v.toFixed(8)));

  function openCalc(body) {
    body.innerHTML = `<div class="app calc">
      <div class="calc-exp" id="c-exp"></div>
      <div class="calc-res" id="c-res">0</div>
      <div class="keys">${KEYS.map(k => `<button class="key${'+−×÷='.includes(k) ? ' op' : ''}${k === '=' ? ' eq' : ''}${k === '0' ? ' wide' : ''}" data-k="${k}">${k}</button>`).join('')}</div>
    </div>`;
    let expr = '', show = '0', hist = '', fresh = false;
    const draw = () => {
      $('#c-exp', body).textContent = fresh ? hist : expr;
      $('#c-res', body).textContent = show;
    };
    function press(k) {
      if (k === 'C') { expr = ''; show = '0'; hist = ''; fresh = false; }
      else if (k === '⌫') { expr = fresh ? '' : expr.slice(0, -1); fresh = false; }
      else if (k === '=') {
        if (!expr) return;
        const v = calcExpr(expr);
        hist = expr + ' =';
        if (v == null) { show = '오류'; expr = ''; }
        else { show = fmt(v); expr = String(v); }
        fresh = true;
        return draw();
      }
      else if ('+−×÷'.includes(k)) {
        if (!expr) { if (k !== '−') return; expr = '0'; }
        expr = /[+−×÷\-]$/.test(expr) ? expr.slice(0, -1) + k : expr + k;
        fresh = false;
      }
      else if (k === '.') {
        if (fresh) { expr = ''; fresh = false; }
        const last = expr.split(/[+−×÷\-]/).pop();
        if (last.includes('.')) return draw();
        expr += last === '' ? '0.' : '.';
      }
      else { // 숫자
        if (fresh) { expr = ''; fresh = false; }
        expr += k;
      }
      const v = expr ? calcExpr(expr) : null;
      show = v == null ? (expr || '0') : fmt(v);
      draw();
    }
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-k]');
      if (b) press(b.dataset.k);
    });
  }

  /* ---------- 앱: 그림판 ---------- */
  function openPaint(body) {
    body.innerHTML = `<div class="app">
      <div class="paint-tools">${PAINT_COLORS.map((c, i) => `<button class="sw${i === 0 ? ' on' : ''}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('')}
        <label class="status">굵기 <input type="range" id="p-size" min="1" max="40" value="6"></label>
        <button class="btn" data-p="eraser">지우개</button>
        <button class="btn" data-p="clear">전체 지우기</button>
        <button class="btn primary" data-p="save">저장</button><span class="status" id="p-st"></span></div>
      <canvas id="cv" width="960" height="600"></canvas></div>`;
    const cv = $('#cv', body), g = cv.getContext('2d');
    const blank = () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); };
    blank();
    const saved = store.get('paint', null);
    if (saved) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0); im.src = saved; }
    let color = PAINT_COLORS[0], erase = false, drawing = false, last = null;
    const size = () => Number($('#p-size', body).value);
    const pos = e => {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
    };
    const stroke = (a, b) => {
      g.strokeStyle = g.fillStyle = erase ? '#ffffff' : color;
      g.lineWidth = size() * (erase ? 2 : 1);
      g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    };
    cv.addEventListener('pointerdown', e => {
      drawing = true;
      cv.setPointerCapture(e.pointerId);
      last = pos(e);
      stroke(last, last);
    });
    cv.addEventListener('pointermove', e => {
      if (!drawing) return;
      const p = pos(e);
      stroke(last, p);
      last = p;
    });
    const end = () => { drawing = false; last = null; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);

    body.addEventListener('click', e => {
      const c = e.target.closest('[data-c]');
      if (c) {
        color = c.dataset.c; erase = false;
        $$('.sw', body).forEach(x => x.classList.toggle('on', x === c));
        return;
      }
      const p = e.target.closest('[data-p]');
      if (!p) return;
      if (p.dataset.p === 'eraser') { erase = !erase; p.classList.toggle('primary', erase); }
      if (p.dataset.p === 'clear') sure(p, () => { blank(); store.set('paint', null); });
      if (p.dataset.p === 'save') {
        store.set('paint', cv.toDataURL('image/png'));
        $('#p-st', body).textContent = '저장했어요 (이 기기에 남아요)';
      }
    });
  }

  /* ---------- 앱: 파일 탐색기 ---------- */
  function openFiles(body) {
    let cur = '문서', sel = -1;
    body.innerHTML = `<div class="fx">
      <nav class="fx-nav">${Object.keys(DEFAULT_FS).map(f => `<button class="nav" data-f="${esc(f)}">${esc(f)}</button>`).join('')}</nav>
      <div class="fx-main">
        <div class="tools"><b id="fx-path"></b><span style="flex:1"></span><button class="btn" data-x="newtxt">새 텍스트 파일</button><button class="btn" data-x="newdir">새 폴더</button><button class="btn" data-x="del">휴지통으로 보내기</button></div>
        <div class="fx-list" id="fx-list"></div>
        <div class="fx-prev" id="fx-prev">파일을 누르면 내용이 보여요.</div>
      </div></div>`;
    const render = () => {
      const items = getFS()[cur] || [];
      $$('.nav', body).forEach(b => b.classList.toggle('on', b.dataset.f === cur));
      $('#fx-path', body).textContent = '📁 ' + cur;
      $('#fx-list', body).innerHTML = items.length
        ? items.map((it, i) => `<div class="fx-item ${i === sel ? 'sel' : ''}" data-i="${i}"><span class="fi">${ICON_OF[it.t] || '📄'}</span><span>${esc(it.n)}</span></div>`).join('')
        : '<p class="muted pad">비어 있어요</p>';
    };
    const preview = text => { $('#fx-prev', body).textContent = text; };
    render();
    body.addEventListener('click', e => {
      const n = e.target.closest('.nav');
      if (n) { cur = n.dataset.f; sel = -1; preview('파일을 누르면 내용이 보여요.'); return render(); }
      const it = e.target.closest('.fx-item');
      if (it) {
        sel = Number(it.dataset.i);
        const f = (getFS()[cur] || [])[sel];
        if (f.t === 'link') openApp(f.app);
        else if (f.t === 'txt') preview(f.b || '');
        else if (f.t === 'img') preview('🖼️ 그림 파일이에요. (연습용이라 그림은 보이지 않아요)');
        else preview('📁 폴더예요.');
        return render();
      }
      const xb = e.target.closest('[data-x]');
      if (xb && (xb.dataset.x === 'newtxt' || xb.dataset.x === 'newdir')) {
        const fs = getFS();
        const list = (fs[cur] ||= []);
        const isTxt = xb.dataset.x === 'newtxt';
        const base = isTxt ? '새 텍스트 파일' : '새 폴더';
        let n = 1;
        while (list.some(f => f.n === (isTxt ? `${base} ${n}.txt` : `${base} ${n}`))) n++;
        list.push(isTxt ? { n: `${base} ${n}.txt`, t: 'txt', b: '' } : { n: `${base} ${n}`, t: 'folder' });
        store.set('fs', fs);
        sel = list.length - 1;
        preview(isTxt ? '새 텍스트 파일을 만들었어요. 내용은 아직 비어 있어요.' : '새 폴더를 만들었어요.');
        return render();
      }
      if (xb && xb.dataset.x === 'del' && sel >= 0) {
        const fs = getFS();
        const [item] = fs[cur].splice(sel, 1);
        item.from = cur;
        const trash = store.get('trash', []);
        trash.push(item);
        store.set('fs', fs);
        store.set('trash', trash);
        sel = -1;
        preview('휴지통으로 보냈어요. 휴지통 앱에서 되돌릴 수 있어요.');
        render();
      }
    });
  }

  /* ---------- 앱: 설정 ---------- */
  function openSettings(body) {
    let editId = Object.keys(BASE)[0];
    let editIcon = null;
    const draw = () => {
      const meta = store.get('appmeta', {});
      const cur = meta[editId] || {};
      body.innerHTML = `<div class="app set" style="gap:8px;overflow:auto">
        <div class="set-row"><div><b>다크 모드</b><div class="muted">어두운 창 색으로 바꿔요</div></div>
          <button class="toggle ${SET.dark ? 'on' : ''}" data-s="dark" title="다크 모드"><i></i></button></div>
        <div class="set-row"><div><b>화면 배율</b><div class="muted">글자와 아이콘 크기</div></div>
          <div class="swatches">${SCALES.map(s => `<button class="btn ${s === SET.scale ? 'primary' : ''}" data-scale="${s}">${Math.round(s * 100)}%</button>`).join('')}</div></div>
        <div class="set-row"><div><b>강조 색</b></div>
          <div class="swatches">${ACCENTS.map(c => `<button class="sw ${c === SET.accent ? 'on' : ''}" data-acc="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div></div>
        <div class="set-row"><div><b>바탕 화면</b></div>
          <div class="swatches">${Object.keys(WALLS).map(k => `<button class="sw wide wp-${k} ${k === SET.wall ? 'on' : ''}" data-wall="${k}" title="${WALLS[k]}"></button>`).join('')}</div></div>
        <div class="set-row" style="flex-direction:column;align-items:stretch">
          <div><b>앱 이름과 아이콘 바꾸기</b><div class="muted">바탕 화면·시작 메뉴·작업 표시줄에 바로 반영돼요</div></div>
          <div class="tools">
            <select id="ap-sel" class="search" style="width:auto">${Object.keys(BASE).map(id => `<option value="${id}" ${id === editId ? 'selected' : ''}>${esc(BASE[id].name)}</option>`).join('')}</select>
            <input id="ap-name" class="search" style="flex:1;min-width:120px" maxlength="12" placeholder="${esc(BASE[editId].name)}" value="${esc(cur.name || '')}">
          </div>
          <div class="swatches" id="ap-icons">${ICON_CHOICES.map(i => `<button class="sw-ic ${i === (editIcon || cur.icon) ? 'on' : ''}" data-ic="${i}">${i}</button>`).join('')}</div>
          <div class="tools">
            <button class="btn primary" data-ap="save">적용</button>
            <button class="btn" data-ap="reset">기본값으로</button>
            <span class="status" id="ap-st"></span>
          </div>
        </div>
        <div class="set-row"><div><b>시스템 정보</b><div class="muted">화면 ${innerWidth}×${innerHeight} · 열린 창 ${wins.size}개 · 연습용 버전 ${VERSION}</div></div></div>
        <p class="muted">설정은 이 기기에 저장돼요.</p>
      </div>`;
    };
    draw();
    body.addEventListener('change', e => {
      if (e.target.id === 'ap-sel') {
        editId = e.target.value;
        editIcon = null;
        draw();
      }
    });
    body.addEventListener('click', e => {
      const t = e.target.closest('[data-s],[data-acc],[data-wall],[data-scale],[data-ic],[data-ap]');
      if (!t) return;
      if (t.dataset.s) SET.dark = !SET.dark;
      else if (t.dataset.acc) SET.accent = t.dataset.acc;
      else if (t.dataset.wall) SET.wall = t.dataset.wall;
      else if (t.dataset.scale) SET.scale = Number(t.dataset.scale);
      else if (t.dataset.ic) {
        editIcon = t.dataset.ic;
        $$('[data-ic]', body).forEach(b => b.classList.toggle('on', b === t));
        return;
      } else if (t.dataset.ap) {
        const meta = store.get('appmeta', {});
        if (t.dataset.ap === 'save') {
          const name = $('#ap-name', body).value.trim();
          const icon = editIcon || (meta[editId] || {}).icon;
          meta[editId] = {};
          if (name) meta[editId].name = name;
          if (icon) meta[editId].icon = icon;
          store.set('appmeta', meta);
          applyMeta();
          $('#ap-st', body).textContent = '적용했어요';
          return;
        }
        delete meta[editId];
        store.set('appmeta', meta);
        editIcon = null;
        applyMeta();
        return draw();
      }
      store.set('set', SET);
      applySet();
      draw();
    });
  }

  /* ---------- 앱: 시계 · 휴지통 · 정보 ---------- */
  function openClock(body) {
    body.innerHTML = `<div class="app clk" data-live="clock"><div class="big"></div><div class="dt"></div></div>`;
    tick();
  }

  function openTrash(body) {
    const draw = () => {
      const t = store.get('trash', []);
      body.innerHTML = `<div class="app">
        <div class="tools"><span class="muted">${t.length ? t.length + '개 항목' : '휴지통이 비어 있어요'}</span><span style="flex:1"></span>
          <button class="btn" data-t="empty" ${t.length ? '' : 'disabled'}>모두 비우기</button></div>
        <div class="fx-list">${t.map((x, i) => `<div class="fx-item"><span class="fi">${ICON_OF[x.t] || '📄'}</span>
          <span style="flex:1">${esc(x.n)} <span class="muted">· ${esc(x.from)}</span></span>
          <button class="btn" data-r="${i}">복원</button></div>`).join('')}</div></div>`;
    };
    draw();
    body.addEventListener('click', e => {
      const r = e.target.closest('[data-r]');
      if (r) {
        const t = store.get('trash', []);
        const [item] = t.splice(Number(r.dataset.r), 1);
        if (item) {
          const fs = getFS();
          const from = item.from || '문서';
          delete item.from;
          (fs[from] ||= []).push(item);
          store.set('fs', fs);
        }
        store.set('trash', t);
        draw();
        return;
      }
      const em = e.target.closest('[data-t=empty]');
      if (em) sure(em, () => { store.set('trash', []); draw(); });
    });
  }

  function openInfo(body) {
    body.innerHTML = `<div class="app info">
      <h2>Windows 11 (연습용 모의 화면)</h2>
      <p>이 화면은 컴퓨터 사용법을 익히기 위해 만든 <b>흉내 낸 화면</b>이에요. 실제 운영체제가 아니고, 실제 컴퓨터의 파일에 접근하지 않아요.</p>
      <p class="muted">버전 ${VERSION} · 창 크기 조절(오른쪽 아래 모서리), 화면 배율, 앱 이름·아이콘 바꾸기, Alt+Tab·Alt+F4 지원</p>
      <p class="muted">메모장·계산기·그림판·파일 탐색기·설정은 이 기기 안에서만 작동하고, 저장한 내용도 이 기기에만 남아요.</p>
    </div>`;
  }


  /* ---------- 앱: 인터넷 브라우저 (연습용 · 실제 인터넷에 연결하지 않음) ---------- */
  const SITE_TITLE = {
    'practice.home': '새 탭',
    'news.practice': '연습 뉴스',
    'wiki.practice': '연습 백과',
    'shop.practice': '연습 쇼핑',
    'map.practice': '연습 지도',
  };
  const BR_ICON = {
    back: '<path d="M10 4L4 10l6 6M4 10h12"/>',
    fwd: '<path d="M10 4l6 6-6 6M16 10H4"/>',
    reload: '<path d="M16 6.5A6.5 6.5 0 1 0 16.5 11M16.5 3v3.5H13"/>',
    home: '<path d="M3.5 9.5L10 4l6.5 5.5V16h-4v-4h-5v4h-4z"/>',
    star: '<path d="M10 3.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 14l-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z"/>',
    starOn: '<path d="M10 3.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 14l-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" fill="#f5c04a" stroke="#f5c04a"/>',
    plus: '<path d="M10 4v12M4 10h12"/>',
    close: '<path d="M5 5l10 10M15 5L5 15"/>',
    lock: '<rect x="4.5" y="9" width="11" height="8" rx="1.5"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/>',
  };
  const brIc = (k, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${BR_ICON[k]}</svg>`;

  const NEWS = [
    { t: '학교 도서관 이용 안내 (연습 기사)', s: '책을 빌리는 방법과 반납 날짜를 알아봅니다.' },
    { t: '우리 동네 공원 산책로 공사 (연습 기사)', s: '공사 기간 동안 이용할 수 있는 길을 소개합니다.' },
    { t: '인터넷 안전하게 쓰는 법 (연습 기사)', s: '비밀번호와 개인 정보를 지키는 기본 습관을 정리했습니다.' },
  ];
  const SHOP = ['연습용 공책', '연습용 연필 세트', '연습용 색종이', '연습용 자 (30cm)', '연습용 가위', '연습용 풀'];

  function brPage(key, tab) {
    const fav = store.get('fav', []);
    if (key === 'practice.home') {
      return `<div class="pg pg-home">
        <div class="pg-logo">인터넷 브라우저</div>
        <div class="pg-search"><span class="pg-sicon">${brIc('lock', 14)}</span><input id="br-q" placeholder="검색어를 입력하거나 주소를 쓰세요" spellcheck="false"></div>
        <div class="pg-tiles">${Object.entries(SITE_TITLE).filter(([k]) => k !== 'practice.home').map(([k, t]) =>
          `<button class="tile" data-go="${k}"><span class="tile-ic">${t.slice(0, 1)}</span><span>${t}</span><small>${k}</small></button>`).join('')}</div>
        <h4>즐겨찾기</h4>
        ${fav.length ? `<div class="pg-list">${fav.map(f => `<button class="pg-link" data-go="${esc(f)}">${esc(SITE_TITLE[f] || f)}</button>`).join('')}</div>` : '<p class="muted">별(☆)을 누르면 즐겨찾기에 추가돼요.</p>'}
      </div>`;
    }
    if (key === 'news.practice') {
      return `<div class="pg"><h2>연습 뉴스</h2>${NEWS.map((n, i) =>
        `<button class="card" data-go="wiki.practice" data-n="${i}"><b>${esc(n.t)}</b><span class="muted">${esc(n.s)}</span></button>`).join('')}</div>`;
    }
    if (key === 'wiki.practice') {
      return `<article class="pg pg-article"><h2>인터넷 사용 예절</h2>
        <p>인터넷에서는 얼굴을 보지 않고 글을 주고받기 때문에 말을 더 조심해서 써야 합니다.</p>
        <p>낯선 사이트에서 개인 정보를 입력하기 전에 주소가 맞는지 확인하고, 비밀번호는 다른 사람과 나누지 않습니다.</p>
        <p>출처가 불분명한 내용은 한 번 더 확인하고, 다른 사람의 글과 사진을 쓸 때는 허락을 구합니다.</p></article>`;
    }
    if (key === 'shop.practice') {
      return `<div class="pg"><h2>연습 쇼핑</h2><p class="muted">실제 결제는 할 수 없는 연습용 목록이에요.</p>
        <div class="grid">${SHOP.map(n => `<div class="prod"><div class="prod-img"></div><b>${n}</b><span class="muted">연습용 상품</span></div>`).join('')}</div></div>`;
    }
    if (key === 'map.practice') {
      return `<div class="pg"><h2>연습 지도</h2>
        <svg class="map" viewBox="0 0 640 360"><rect width="640" height="360" rx="10" fill="#e9f3e6"/>
          <path d="M0 220 C 160 180, 260 260, 420 210 S 600 150, 640 170" stroke="#9ecbf5" stroke-width="18" fill="none"/>
          <path d="M120 0 L160 360 M380 0 L340 360 M0 90 L640 110" stroke="#fff" stroke-width="10" fill="none"/>
          <g transform="translate(260,150)"><circle r="10" fill="#e53935"/><circle r="4" fill="#fff"/></g>
          <text x="280" y="140" font-size="14" fill="#333">우리 학교 (연습 위치)</text></svg></div>`;
    }
    if (key.startsWith('search:')) {
      const q = key.slice(7);
      return `<div class="pg"><p class="muted">‘${esc(q)}’ 검색 결과 (연습용)</p>${[1, 2, 3, 4].map(i =>
        `<button class="card" data-go="wiki.practice"><b>${esc(q)} 알아보기 ${i}</b><span class="muted">연습용으로 만든 가짜 검색 결과예요. 클릭하면 연습 백과가 열려요.</span></button>`).join('')}</div>`;
    }
    if (key.startsWith('err:')) {
      const host = key.slice(4);
      return `<div class="pg pg-err"><div class="err-ic">${brIc('close', 40)}</div><h2>이 사이트를 열 수 없어요</h2>
        <p><b>${esc(host)}</b> 에 연결할 수 없어요.</p>
        <p class="muted">이 연습 화면은 실제 인터넷에 연결되지 않아요. 아래 연습용 주소를 입력해 보세요.</p>
        <div class="pg-list">${Object.keys(SITE_TITLE).filter(k => k !== 'practice.home').map(k => `<button class="pg-link" data-go="${k}">${k}</button>`).join('')}</div></div>`;
    }
    return '';
  }

  function brNormalize(raw) {
    const t = raw.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '').toLowerCase();
    if (!t) return 'practice.home';
    if (SITE_TITLE[t]) return t;
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(t)) return 'err:' + t;
    return 'search:' + raw.trim();
  }
  const brTitle = k => k.startsWith('search:') ? '검색: ' + k.slice(7) : k.startsWith('err:') ? '연결할 수 없음' : SITE_TITLE[k];
  const brShow = k => k.startsWith('search:') ? k.slice(7) : k.startsWith('err:') ? k.slice(4) : k;

  function openBrowser(body) {
    const tabs = [{ url: 'practice.home', hist: ['practice.home'], idx: 0 }];
    let cur = 0;
    body.innerHTML = `<div class="br">
      <div class="br-tabs"><div class="br-tablist" id="br-tabs"></div><button class="br-ic" data-b="newtab" title="새 탭">${brIc('plus')}</button></div>
      <div class="br-nav">
        <button class="br-ic" data-b="back" title="뒤로">${brIc('back')}</button>
        <button class="br-ic" data-b="fwd" title="앞으로">${brIc('fwd')}</button>
        <button class="br-ic" data-b="reload" title="새로 고침">${brIc('reload')}</button>
        <button class="br-ic" data-b="home" title="홈">${brIc('home')}</button>
        <div class="addr"><span class="addr-ic">${brIc('lock', 14)}</span><input id="br-url" spellcheck="false" autocomplete="off" placeholder="주소 또는 검색어"></div>
        <button class="br-ic" data-b="star" title="즐겨찾기">${brIc('star')}</button>
      </div>
      <div class="br-view" id="br-view"></div></div>`;

    const tab = () => tabs[cur];
    function draw() {
      const t = tab();
      const fav = store.get('fav', []);
      $('#br-tabs', body).innerHTML = tabs.map((x, i) => `<div class="br-tab ${i === cur ? 'on' : ''}" data-tab="${i}">
        <span class="br-tt">${esc(brTitle(x.url))}</span><button class="br-x" data-close="${i}" title="탭 닫기">${brIc('close', 12)}</button></div>`).join('');
      $('#br-url', body).value = brShow(t.url);
      $('#br-view', body).innerHTML = brPage(t.url, t);
      body.querySelector('[data-b=back]').disabled = t.idx <= 0;
      body.querySelector('[data-b=fwd]').disabled = t.idx >= t.hist.length - 1;
      const starBtn = body.querySelector('[data-b=star]');
      const isFav = fav.includes(t.url);
      starBtn.innerHTML = brIc(isFav ? 'starOn' : 'star');
      starBtn.classList.toggle('on', isFav);
    }
    function go(url, push = true) {
      const t = tab();
      if (push) {
        t.hist = t.hist.slice(0, t.idx + 1);
        t.hist.push(url);
        t.idx = t.hist.length - 1;
      }
      t.url = url;
      draw();
    }

    body.addEventListener('click', e => {
      const tabEl = e.target.closest('[data-tab]');
      const closeEl = e.target.closest('[data-close]');
      if (closeEl) {
        e.stopPropagation();
        const i = Number(closeEl.dataset.close);
        tabs.splice(i, 1);
        if (!tabs.length) tabs.push({ url: 'practice.home', hist: ['practice.home'], idx: 0 });
        cur = Math.min(cur, tabs.length - 1);
        return draw();
      }
      if (tabEl) { cur = Number(tabEl.dataset.tab); return draw(); }
      const b = e.target.closest('[data-b]');
      if (b) {
        const t = tab();
        const k = b.dataset.b;
        if (k === 'newtab') { tabs.push({ url: 'practice.home', hist: ['practice.home'], idx: 0 }); cur = tabs.length - 1; return draw(); }
        if (k === 'back' && t.idx > 0) { t.idx--; t.url = t.hist[t.idx]; return draw(); }
        if (k === 'fwd' && t.idx < t.hist.length - 1) { t.idx++; t.url = t.hist[t.idx]; return draw(); }
        if (k === 'reload') return draw();
        if (k === 'home') return go('practice.home');
        if (k === 'star') {
          const fav = store.get('fav', []);
          const next = fav.includes(t.url) ? fav.filter(x => x !== t.url) : [...fav, t.url];
          store.set('fav', next);
          return draw();
        }
        return;
      }
      const g = e.target.closest('[data-go]');
      if (g) go(g.dataset.go);
    });
    body.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      if (e.target.id === 'br-url') go(brNormalize(e.target.value));
      if (e.target.id === 'br-q') go(brNormalize(e.target.value));
    });
    draw();
  }

  /* ---------- 시작 ---------- */
  function layoutMode() {
    document.body.classList.toggle('small', isSmall());
    if (isSmall()) for (const w of wins.values()) {
      if (!w.max) { w.max = true; w.el.classList.add('max'); }
    }
  }
  addEventListener('resize', layoutMode);

  applySet();
  applyMeta();
  renderDesktopIcons();
  renderTaskbar();
  layoutMode();
  setInterval(tick, 1000);
  tick();
  bootScreen(1800);
})();
