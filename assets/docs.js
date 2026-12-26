/* Behaviour for docs.html only: code tabs, copy buttons, sidebar, scroll spy and search. No dependencies. */
(function () {
  'use strict';
  var page = document.getElementById('page-docs');
  if (!page) return;
  var $ = function (s, el) { return (el || page).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || page).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  /* ── code tabs ── the chosen language applies to every example on the page */
  var sets = $$('.dx-tabset');
  function select(set, key) {
    var tabs = $$('[role=tab]', set);
    if (!tabs.some(function (t) { return t.getAttribute('data-k') === key; })) return;
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-k') === key;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    $$('.dx-pane', set).forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-k') === key); });
  }
  function choose(tab) {
    var set = tab.closest('.dx-tabset'), group = set.getAttribute('data-group'), key = tab.getAttribute('data-k');
    var top = tab.getBoundingClientRect().top;
    sets.forEach(function (s) { if (s.getAttribute('data-group') === group) select(s, key); });
    window.scrollBy({ top: tab.getBoundingClientRect().top - top, behavior: 'instant' });   // keep the clicked tab in place
    if (group === 'lang') store.set('dx-lang', key);
  }
  sets.forEach(function (set) {
    var tabs = $$('[role=tab]', set);
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { choose(t); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (n === null) return;
        e.preventDefault();
        var next = tabs[(n + tabs.length) % tabs.length];
        next.focus(); choose(next);
      });
    });
  });
  var saved = store.get('dx-lang');
  if (saved) sets.forEach(function (s) { if (s.getAttribute('data-group') === 'lang') select(s, saved); });

  /* ── copy ── */
  var live = document.createElement('div');
  live.className = 'dx-sr'; live.setAttribute('aria-live', 'polite'); page.appendChild(live);
  function legacyCopy(text) {
    var t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    return legacyCopy(text);
  }
  $$('.dx-copy').forEach(function (b) {
    var timer;
    b.addEventListener('click', function () {
      var box = b.closest('.dx-code');
      var pre = box && ($('.dx-pane.on pre', box) || $('pre', box));
      var text = b.getAttribute('data-copy') || (pre ? pre.textContent : '');
      function done(ok) {
        b.textContent = ok ? 'Copied' : 'Press Ctrl+C';
        b.classList.toggle('ok', ok);
        live.textContent = ok ? 'Copied to clipboard' : 'Copy failed. Select the text and copy it.';
        if (!ok && pre) { var r = document.createRange(); r.selectNodeContents(pre); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
        clearTimeout(timer);
        timer = setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('ok'); live.textContent = ''; }, 1800);
      }
      copy(text).then(function () { done(true); }, function () { done(false); });
    });
  });

  /* ── sidebar ── */
  var side = $('#dx-side'), grid = $('#dx-grid'), menu = $('#dx-menu'), scrim = $('#dx-scrim');
  var narrow = window.matchMedia('(max-width:900px)');
  function drawer(open) {
    side.classList.toggle('open', open);
    scrim.hidden = !open;
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) { var a = $('a.on', side) || $('a', side); setTimeout(function () { a.focus(); }, 30); }
  }
  function collapse(off) {
    grid.classList.toggle('side-off', off);
    menu.setAttribute('aria-expanded', off ? 'false' : 'true');
  }
  function reset() {
    drawer(false);
    if (narrow.matches) { grid.classList.remove('side-off'); menu.setAttribute('aria-expanded', 'false'); }
    else collapse(store.get('dx-side') === 'off');
  }
  menu.addEventListener('click', function () {
    if (narrow.matches) { drawer(!side.classList.contains('open')); return; }
    var off = !grid.classList.contains('side-off');
    collapse(off); store.set('dx-side', off ? 'off' : 'on');
  });
  scrim.addEventListener('click', function () { drawer(false); menu.focus(); });
  side.addEventListener('click', function (e) { if (narrow.matches && e.target.closest('a')) drawer(false); });
  side.addEventListener('keydown', function (e) {
    if (!narrow.matches || !side.classList.contains('open')) return;
    if (e.key === 'Escape') { drawer(false); menu.focus(); return; }
    if (e.key !== 'Tab') return;                                   // keep focus inside the open drawer
    var f = $$('a,button', side).filter(function (x) { return x.offsetParent !== null; });
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
  if (narrow.addEventListener) narrow.addEventListener('change', reset);
  reset();
  $$('.dx-gbtn').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  });

  /* ── scroll spy and "On this page" ── */
  var secs = $$('.dx-sec'), sideLinks = $$('li a', side), toc = $('#dx-toc-list'), tocTitle = $('#dx-toc-t');
  var current = null, ticking = false;
  function title(h) { return h.firstChild.textContent.trim(); }
  function buildToc(sec) {
    toc.textContent = '';
    tocTitle.textContent = 'On this page';
    [$('h2', sec)].concat($$('h3', sec)).forEach(function (h) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + (h.id || sec.id); a.textContent = title(h);
      li.appendChild(a); toc.appendChild(li);
    });
    var next = secs[secs.indexOf(sec) + 1];
    if (next) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + next.id; a.className = 'dx-nextlink'; a.textContent = 'Next: ' + title($('h2', next));
      li.appendChild(a); toc.appendChild(li);
    }
  }
  function spy() {
    ticking = false;
    var line = 110, sec = secs[0];
    for (var i = 0; i < secs.length; i++) { if (secs[i].getBoundingClientRect().top <= line) sec = secs[i]; else break; }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) sec = secs[secs.length - 1];
    if (sec !== current) {
      current = sec;
      sideLinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + sec.id;
        a.classList.toggle('on', on);
        if (!on) { a.removeAttribute('aria-current'); return; }
        a.setAttribute('aria-current', 'location');
        var btn = a.closest('.dx-group').querySelector('.dx-gbtn');
        btn.setAttribute('aria-expanded', 'true');
        if (!narrow.matches) {
          var r = a.getBoundingClientRect(), s = side.getBoundingClientRect();
          if (r.top < s.top || r.bottom > s.bottom) side.scrollTop += r.top - s.top - s.height / 2;
        }
      });
      buildToc(sec);
    }
    var here = sec.id;
    $$('h3', sec).forEach(function (h) { if (h.getBoundingClientRect().top <= line) here = h.id; });
    $$('a', toc).forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + here); });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  spy();

  /* open a collapsed answer when a link or the URL points at it */
  function reveal() {
    var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView(); }
  }
  window.addEventListener('hashchange', reveal);
  reveal();

  /* ── search ── */
  var input = $('#dx-q'), box = $('#dx-results'), index = null, hits = [], sel = 0;
  // words people search for that a heading does not spell out
  var ALIAS = { authentication: 'api key token bearer secret', billing: 'price pricing cost upi razorpay pay payment credits top up wallet refund',
    'chat-completions': 'chat completion parameters', video: 'video generation', images: 'image generation', speech: 'tts voice audio',
    transcription: 'stt whisper audio', 'messages-api': 'anthropic claude', errors: 'status code', quickstart: 'getting started install setup' };
  function clean(s) { return s.replace(/\s+/g, ' ').trim(); }
  function textOf(nodes, prose) {
    return clean(nodes.map(function (n) {
      if (prose && n.classList.contains('dx-code')) return '';
      var c = n.cloneNode(true);
      $$('.dx-bar,.dx-anchor,.dx-nojs', c).forEach(function (x) { x.remove(); });
      $$('td,th,li,p,pre,.m', c).forEach(function (x) { x.appendChild(document.createTextNode(' ')); });
      return c.textContent;
    }).join(' '));
  }
  function build() {
    if (index) return;
    index = [];
    secs.forEach(function (sec) {
      var name = title($('h2', sec)), cur = { id: sec.id, title: name, group: name, nodes: [] };
      var list = [cur];
      [].slice.call(sec.children).forEach(function (n) {
        if (n.tagName === 'H2') return;
        if (n.tagName === 'H3') { cur = { id: n.id, title: title(n), group: name, nodes: [] }; list.push(cur); return; }
        if (n.tagName === 'DETAILS') { list.push({ id: n.id, title: clean(n.firstElementChild.textContent), group: name, nodes: [n.lastElementChild] }); return; }
        cur.nodes.push(n);
      });
      list.forEach(function (e) { e.text = textOf(e.nodes); e.lt = e.title.toLowerCase(); e.kw = ALIAS[e.id] || ''; e.lx = e.text.toLowerCase(); e.prose = textOf(e.nodes, true); delete e.nodes; index.push(e); });
    });
  }
  function marked(el, text, terms) {
    var low = text.toLowerCase(), i = 0;
    while (i < text.length) {
      var at = -1, len = 0;
      terms.forEach(function (t) { var p = low.indexOf(t, i); if (p > -1 && (at < 0 || p < at)) { at = p; len = t.length; } });
      if (at < 0) break;
      el.appendChild(document.createTextNode(text.slice(i, at)));
      var m = document.createElement('mark'); m.textContent = text.slice(at, at + len); el.appendChild(m);
      i = at + len;
    }
    el.appendChild(document.createTextNode(text.slice(i)));
  }
  function snippet(e, terms) {
    function find(s) { var low = s.toLowerCase(); for (var i = 0; i < terms.length; i++) { var p = low.indexOf(terms[i]); if (p > -1) return p; } return -1; }
    var src = e.prose, at = find(src);
    if (at < 0 && find(e.text) > -1) { src = e.text; at = find(src); }
    var from = Math.max(0, at - 30);
    return (from ? '…' : '') + src.slice(from, from + 110) + (src.length > from + 110 ? '…' : '');
  }
  function close() { box.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  function paint() {
    $$('a', box).forEach(function (a, i) {
      a.setAttribute('aria-selected', i === sel ? 'true' : 'false');
      if (i === sel) { input.setAttribute('aria-activedescendant', a.id); if (a.offsetTop < box.scrollTop || a.offsetTop + a.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = a.offsetTop - 6; }
    });
  }
  function search() {
    build();
    var q = clean(input.value.toLowerCase());
    if (!q) { close(); return; }
    var terms = q.split(' ');
    hits = index.map(function (e, n) {
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i], inT = e.lt.indexOf(t) > -1, inG = e.group.toLowerCase().indexOf(t) > -1, inX = e.lx.indexOf(t) > -1, inK = e.kw.indexOf(t) > -1;
        if (!inT && !inG && !inX && !inK) return null;
        score += (inT ? 20 : 0) + (inK ? 14 : 0) + (inG ? 4 : 0) + (inX ? 1 + Math.min(3, e.lx.split(t).length - 1) : 0);
      }
      if (e.lt === q) score += 50; else if (e.lt.indexOf(q) === 0) score += 15; else if (e.lx.indexOf(q) > -1) score += 5;
      if (e.group === 'Frequently asked questions') score -= 3;
      return { e: e, score: score, n: n };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score || a.n - b.n; }).slice(0, 8);
    box.textContent = '';
    if (!hits.length) {
      var p = document.createElement('p'); p.textContent = 'No results. Try a shorter word such as "stream", "402" or "voice".'; box.appendChild(p);
    }
    hits.forEach(function (h, i) {
      var a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span');
      a.href = '#' + h.e.id; a.id = 'dx-r' + i; a.setAttribute('role', 'option'); a.tabIndex = -1;
      marked(b, h.e.title, terms);
      if (h.e.group !== h.e.title) { var g = document.createElement('i'); g.textContent = h.e.group; b.appendChild(g); }
      marked(s, snippet(h.e, terms), terms);
      a.appendChild(b); a.appendChild(s); box.appendChild(a);
    });
    sel = 0; box.hidden = false; box.scrollTop = 0; input.setAttribute('aria-expanded', 'true');
    input.removeAttribute('aria-activedescendant'); paint();
  }
  function go(a) {
    var id = a.getAttribute('href');
    close(); input.value = ''; input.blur();
    if (location.hash === id) { var el = document.getElementById(id.slice(1)); if (el.tagName === 'DETAILS') el.open = true; el.scrollIntoView(); }
    else location.hash = id;
  }
  input.addEventListener('input', search);
  input.addEventListener('focus', function () { build(); if (input.value) search(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!box.hidden) { e.preventDefault(); close(); } else { input.value = ''; input.blur(); } return; }
    if (box.hidden || !hits.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % hits.length; paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + hits.length) % hits.length; paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); go($$('a', box)[sel]); }
  });
  box.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a) { e.preventDefault(); go(a); } });
  document.addEventListener('click', function (e) { if (!e.target.closest('.dx-search')) close(); });
  input.addEventListener('blur', function () { setTimeout(function () { if (!box.contains(document.activeElement)) close(); }, 150); });
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    var k = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
    if (k || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      e.preventDefault();
      if (side.classList.contains('open')) drawer(false);
      input.focus(); input.select();
    }
  });
})();
