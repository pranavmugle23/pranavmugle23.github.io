/* Pranav Mugle — "The Ledger" · vanilla JS, no dependencies */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var clamp = function (n, a, b) { return Math.min(b, Math.max(a, n)); };

  /* ───────── Theme ───────── */
  var themeBtn = $('#theme');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('pm-theme', next); } catch (e) {}
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', next === 'dark' ? '#0f0e0c' : '#f3efe6');
  });

  /* ───────── Live clock (Pune) ───────── */
  var fmt;
  try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }); } catch (e) {}
  function tick() {
    if (!fmt) return;
    var t = fmt.format(new Date());
    var a = $('#clock'), b = $('#clock2');
    if (a) a.textContent = t;
    if (b) b.textContent = t;
  }
  tick(); setInterval(tick, 20000);
  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ───────── Header: scroll state, progress, menu, active link ───────── */
  var bar = $('#bar'), prog = $('.progress i'), sheet = $('#sheet'), burger = $('#burger');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || 0;
    var max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.classList.toggle('scrolled', y > 8);
    if (prog) prog.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
    wordsUpdate();
    ticking = false;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);

  function setMenu(open) {
    if (!sheet || !burger) return;
    sheet.classList.toggle('open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.firstElementChild.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (burger) burger.addEventListener('click', function () { setMenu(!sheet.classList.contains('open')); });
  $$('a', sheet).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  var links = $$('.nav a');
  var secIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(function (s) { secIO.observe(s); });

  /* ───────── Reveal on scroll ───────── */
  var rio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('[data-r]').forEach(function (el) { rio.observe(el); });

  /* ───────── Statement: words light up with scroll ───────── */
  var st = $('#statement'), words = [];
  if (st) {
    var walker = document.createTreeWalker(st, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var parts = t.nodeValue.split(/(\s+)/), f = document.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { f.appendChild(document.createTextNode(p)); return; }
        var s = document.createElement('span'); s.className = 'w'; s.textContent = p; f.appendChild(s); words.push(s);
      });
      t.parentNode.replaceChild(f, t);
    });
  }
  function wordsUpdate() {
    if (!words.length) return;
    if (reduce) { words.forEach(function (w) { w.classList.add('on'); }); return; }
    var r = st.getBoundingClientRect(), vh = innerHeight;
    var start = vh * .88, end = vh * .30;
    var p = clamp((start - r.top) / ((start - end) + r.height * .55), 0, 1);
    var cut = Math.round(p * words.length);
    for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < cut);
  }

  /* ───────── Count-up figures ───────── */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      var el = e.target, to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10);
      if (reduce) { el.textContent = to.toFixed(dec); return; }
      var t0 = performance.now(), dur = 1800;
      (function step(t) {
        var k = clamp((t - t0) / dur, 0, 1), v = to * (1 - Math.pow(1 - k, 4));
        el.textContent = v.toFixed(dec);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: .6 });
  $$('[data-count]').forEach(function (el) { el.textContent = (0).toFixed(parseInt(el.dataset.dec || '0', 10)); cio.observe(el); });

  /* ───────── Skills bars ───────── */
  var sl = $('#skill-list');
  if (sl) {
    $$('li', sl).forEach(function (li, i) { li.querySelector('.s-bar i').style.setProperty('--sd', (i * .09) + 's'); });
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) { if (e.isIntersecting) { sl.classList.add('in'); o.disconnect(); } });
    }, { threshold: .25 }).observe(sl);
  }

  /* ───────── Hero role roller ───────── */
  var track = $('.roller-track');
  if (track && !reduce) {
    var i = 0, count = track.children.length - 1;
    var step = function () {
      i++;
      track.style.transform = 'translateY(' + (-i * 1.2) + 'em)';
      if (i === count) {
        setTimeout(function () {
          track.style.transition = 'none'; i = 0; track.style.transform = 'translateY(0)';
          void track.offsetHeight; track.style.transition = '';
        }, 950);
      }
    };
    setInterval(step, 2800);
  }

  /* ───────── Cursor ring + hero spotlight (fine pointers only) ───────── */
  var cur = $('.cursor'), hero = $('.hero');
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    root.classList.add('has-cursor');
    var cx = 0, cy = 0, tx = 0, ty = 0, raf = 0;
    var loop = function () {
      cx += (tx - cx) * .2; cy += (ty - cy) * .2;
      cur.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > .1) ? requestAnimationFrame(loop) : 0;
    };
    addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
      if (hero) {
        var r = hero.getBoundingClientRect();
        if (r.bottom > 0) { hero.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
      }
    }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      cur.classList.toggle('hot', !!e.target.closest('a, button, summary, .pt, input, textarea'));
    });
  }

  /* ───────── Journey chart ───────── */
  var MS = [
    { y: 2016, v: .06, tag: 'Foundation', title: 'SSC — 97.8%', text: 'Keshavraj Vidyalaya, Latur. Where the habit of getting numbers right began.' },
    { y: 2018, v: .17, tag: 'Foundation', title: 'HSC — 83.02%', text: 'Dayanand Science College, Latur.' },
    { y: 2019, v: .31, tag: 'VNIT, Nagpur', title: 'Civil Engineering begins', text: 'Started the B.Tech. Managed logistics for “Aarohi”, VNIT’s biggest cultural event, and won the Inter-Department Lawn Tennis Tournament.' },
    { y: 2022, v: .55, tag: 'On court & on site', title: 'Inter-NIT runner-up', text: 'Captained VNIT to runner-up at the Inter-NIT Lawn Tennis Championship, and interned at MHADA, Pune on estimating and costing.' },
    { y: 2023, v: .66, tag: 'DAR, Pune', title: 'Structural Design Engineer', text: 'Worked on Aramco, PFBF Football Stadiums and the Energy Centre Building. Awarded “Best Fresher”.' },
    { y: 2024, v: .57, tag: 'The pivot', title: 'From structures to finance', text: 'Closed the engineering chapter in February, and scored 99.74 %ile in Quantitative Aptitude in CAT ’24.' },
    { y: 2025, v: .81, tag: 'COEP Tech, Pune', title: 'MBA begins', text: 'Started the MBA in General Management. Taught Quants to 45+ CAT aspirants at Catalyst Group, and joined the Training & Placement Committee.' },
    { y: 2027, v: .96, tag: 'Next', title: 'A financial analysis role', text: 'The MBA completes, and the line keeps climbing. Seeking a challenging role where structure meets numbers.', future: true }
  ];

  var chart = $('#chart');
  if (chart) {
    var NS = 'http://www.w3.org/2000/svg';
    var X0 = 2015.55, X1 = 2027.45;
    var active = 0, userTouched = false, timer = null, inView = false, svg, glide, guide, labels = [], pts = [];
    var dYear = $('#d-year'), dTag = $('#d-tag'), dTitle = $('#d-title'), dText = $('#d-text'), dCount = $('#d-count'), detail = $('#detail');

    function el(name, attrs, parent) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(n);
      return n;
    }

    function layout() {
      var W = chart.clientWidth, H = chart.clientHeight;
      var small = W < 560;
      var m = { l: 14, r: small ? 22 : 34, t: 34, b: 46 };
      var iw = W - m.l - m.r, ih = H - m.t - m.b;
      return {
        W: W, H: H, m: m, small: small,
        px: function (y) { return m.l + (y - X0) / (X1 - X0) * iw; },
        py: function (v) { return m.t + (1 - v) * ih; },
        base: m.t + ih
      };
    }

    function bez(P, i) { /* Catmull-Rom → cubic Bézier for segment i→i+1 */
      var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      return 'C' + (p1.x + (p2.x - p0.x) / 6) + ',' + (p1.y + (p2.y - p0.y) / 6) + ' ' +
                   (p2.x - (p3.x - p1.x) / 6) + ',' + (p2.y - (p3.y - p1.y) / 6) + ' ' + p2.x + ',' + p2.y;
    }

    function draw() {
      var L = layout();
      chart.innerHTML = '';
      svg = el('svg', { viewBox: '0 0 ' + L.W + ' ' + L.H, role: 'presentation' }, chart);
      var defs = el('defs', {}, svg);
      var g = el('linearGradient', { id: 'fillG', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      el('stop', { offset: '0', 'stop-color': 'currentColor', 'stop-opacity': '.11' }, g);
      el('stop', { offset: '1', 'stop-color': 'currentColor', 'stop-opacity': '0' }, g);

      [.25, .5, .75].forEach(function (v) { el('line', { class: 'grid', x1: L.m.l, x2: L.W - L.m.r + 8, y1: L.py(v), y2: L.py(v) }, svg); });
      el('line', { class: 'axis', x1: L.m.l, x2: L.W - L.m.r + 8, y1: L.base, y2: L.base }, svg);

      var P = MS.map(function (d) { return { x: L.px(d.y), y: L.py(d.v) }; });
      var last = P.length - 1;
      var dSolid = 'M' + P[0].x + ',' + P[0].y;
      for (var i = 0; i < last - 1; i++) dSolid += bez(P, i);
      var dFut = 'M' + P[last - 1].x + ',' + P[last - 1].y + bez(P, last - 1);

      el('path', { class: 'area', d: dSolid + 'L' + P[last - 1].x + ',' + L.base + 'L' + P[0].x + ',' + L.base + 'Z' }, svg);
      el('path', { class: 'line', d: dSolid, pathLength: 1 }, svg);
      el('path', { class: 'future', d: dFut }, svg);

      guide = el('line', { class: 'guide glide', x1: 0, x2: 0, y1: 0, y2: L.base }, svg);
      glide = el('g', { class: 'glide' }, svg);
      el('circle', { class: 'ring', r: 9, cx: 0, cy: 0 }, glide);

      labels = []; pts = [];
      MS.forEach(function (d, i) {
        el('line', { class: 'tick', x1: P[i].x, x2: P[i].x, y1: L.base, y2: L.base + 6 }, svg);
        var lab = el('text', { x: P[i].x, y: L.base + 24, 'text-anchor': 'middle' }, svg);
        lab.textContent = L.small ? '’' + String(d.y).slice(2) : d.y;
        labels.push(lab);

        var pg = el('g', { class: 'pt' + (d.future ? ' future' : ''), tabindex: 0, role: 'button', 'aria-label': d.y + ' — ' + d.title, style: '--pd:' + (0.15 + (P[i].x / L.W) * 2.1) + 's' }, svg);
        el('circle', { class: 'hit', cx: P[i].x, cy: P[i].y, r: 18 }, pg);
        el('circle', { class: 'c', cx: P[i].x, cy: P[i].y, r: 4.5 }, pg);
        pg.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { userTouched = true; select(i); } });
        pg.addEventListener('click', function () { userTouched = true; select(i); });
        pg.addEventListener('focus', function () { userTouched = true; select(i, true); });
        pg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); userTouched = true; select(i); } });
        pts.push(pg);
      });
      chart._P = P; chart._L = L;
      place(true);
      if (chart.classList.contains('in')) { /* already revealed — keep it */ }
    }

    function place(instant) {
      var P = chart._P, L = chart._L; if (!P) return;
      var p = P[active];
      [glide, guide].forEach(function (n) {
        if (instant) n.style.transition = 'none';
        n.style.transform = 'translate(' + p.x + 'px,' + (n === glide ? p.y : 0) + 'px)';
      });
      if (guide) { guide.setAttribute('y1', p.y); guide.setAttribute('y2', L.base); }
      if (instant) { void glide.getBoundingClientRect(); glide.style.transition = ''; guide.style.transition = ''; }
      pts.forEach(function (n, i) { n.classList.toggle('on', i === active); });
      labels.forEach(function (n, i) { n.classList.toggle('on', i === active); });
    }

    function render() {
      var d = MS[active];
      dYear.textContent = d.y; dTag.textContent = d.tag; dTitle.textContent = d.title; dText.textContent = d.text;
      dCount.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(MS.length).padStart(2, '0');
      [dYear, $('.d-body', detail)].forEach(function (n) { n.style.animation = 'none'; void n.offsetHeight; n.style.animation = ''; });
    }

    function select(i, noRender) {
      i = (i + MS.length) % MS.length;
      if (i === active && noRender) return;
      active = i; place(false); render();
    }

    $('#prev').addEventListener('click', function () { userTouched = true; select(active - 1); });
    $('#next').addEventListener('click', function () { userTouched = true; select(active + 1); });
    chart.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { userTouched = true; select(active + 1); pts[active].focus({ preventScroll: true }); }
      if (e.key === 'ArrowLeft') { userTouched = true; select(active - 1); pts[active].focus({ preventScroll: true }); }
    });

    function auto() {
      clearInterval(timer);
      if (reduce) return;
      timer = setInterval(function () {
        if (userTouched || !inView) return;
        if (active < MS.length - 1) select(active + 1); else clearInterval(timer);
      }, 3600);
    }

    draw(); render();
    var ro = new ResizeObserver(function () { clearTimeout(chart._t); chart._t = setTimeout(draw, 80); });
    ro.observe(chart);

    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        inView = e.isIntersecting;
        if (e.isIntersecting && !chart.classList.contains('in')) {
          chart.classList.add('in');
          setTimeout(auto, reduce ? 0 : 2600);
        }
      });
    }, { threshold: .35 }).observe(chart);
  }

  /* ───────── Contact form → opens a pre-filled email ───────── */
  var form = $('#form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = { n: $('#f-name'), e: $('#f-email'), s: $('#f-subject'), m: $('#f-msg') };
    var ok = true;
    Object.keys(f).forEach(function (k) {
      var bad = !f[k].value.trim() || (k === 'e' && !/^\S+@\S+\.\S+$/.test(f[k].value.trim()));
      f[k].classList.toggle('bad', bad); if (bad) ok = false;
    });
    var note = $('#f-note');
    if (!ok) { note.textContent = 'Please complete every field.'; return; }
    var body = f.m.value.trim() + '\n\n— ' + f.n.value.trim() + '\n' + f.e.value.trim();
    var url = 'mailto:psmugle@gmail.com?subject=' + encodeURIComponent(f.s.value.trim()) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Opening your email app… if nothing happens, write to psmugle@gmail.com.';
    location.href = url;
  });

  /* print: open every entry */
  addEventListener('beforeprint', function () { $$('details.entry').forEach(function (d) { d.setAttribute('open', ''); }); });

  onScroll();
})();
