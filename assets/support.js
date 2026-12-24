/* Yantra support chat. Answers come from an AI model through the Yantra server.
   The button appears only when the server says the bot is switched on. */
(function () {
  'use strict';
  if (window.__ykSupportUI) return; window.__ykSupportUI = 1;
  if (/\/workspace(\.html)?$/.test(location.pathname)) return;   // full-screen app: a floating button would cover its own chat box

  var API = 'https://api.aitklabs.in/app/support/';
  var MAIL = 'gettony3000@gmail.com';
  var SORRY = 'I can\'t reach support right now. Please email ' + MAIL + '.';
  var QUICK = ['How do I add money?', 'I paid but got no credit', 'How do I get an API key?', 'Can I get a refund?'];

  function get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  var history = [];
  try { history = JSON.parse(get('yk.support') || '[]'); } catch (e) { history = []; }
  if (!Array.isArray(history)) history = [];

  var CSS = '' +
    '.yks-open{position:fixed;right:16px;bottom:16px;z-index:250;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px;border:0;border-radius:24px;background:#005fa8;color:#fff;font:600 15px/1 "Instrument Sans",system-ui,sans-serif;box-shadow:0 8px 24px rgba(15,40,90,.28);cursor:pointer}' +
    '.yks-open:hover{background:#004f8c}' +
    '.yks-open svg{width:20px;height:20px}' +
    '.yks-panel{position:fixed;right:16px;bottom:16px;z-index:260;width:370px;height:560px;max-height:calc(100vh - 100px);display:flex;flex-direction:column;background:#fff;color:#0f1e33;border:1px solid rgba(15,40,90,.18);border-radius:16px;box-shadow:0 20px 60px rgba(15,40,90,.25);overflow:hidden;font:400 14.5px/1.5 "Instrument Sans",system-ui,sans-serif;text-align:left}' +
    '.yks-panel[hidden],.yks-open[hidden]{display:none}' +
    '.yks-panel *{box-sizing:border-box;letter-spacing:normal;text-transform:none}' +
    '.yks-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 12px 12px 16px;background:#0f1e33;color:#fff}' +
    '.yks-head b{display:block;font:700 16px/1.3 "Bricolage Grotesque",system-ui,sans-serif}' +
    '.yks-head span{display:block;font-size:12.5px;color:#c3d2ea}' +
    '.yks-x{width:40px;height:40px;flex:none;border:0;border-radius:10px;background:transparent;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:0}' +
    '.yks-x:hover{background:rgba(255,255,255,.12)}' +
    '.yks-log{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px;background:#f4f7fc;display:flex;flex-direction:column;gap:10px}' +
    '.yks-msg{flex:none;max-width:88%;padding:10px 13px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.yks-bot{align-self:flex-start;background:#fff;border:1px solid rgba(15,40,90,.12);border-bottom-left-radius:4px}' +
    '.yks-me{align-self:flex-end;background:#005fa8;color:#fff;border-bottom-right-radius:4px}' +
    '.yks-err{align-self:flex-start;background:#fff4e5;border:1px solid #f1cf97;color:#6b4300}' +
    '.yks-msg a{color:#005fa8;text-decoration:underline}' +
    '.yks-msg pre{margin:6px 0;padding:9px;border-radius:8px;background:#0f1e33;color:#e8eefb;font:12px/1.5 "JetBrains Mono",monospace;overflow-x:auto;white-space:pre}' +
    '.yks-quick{display:flex;flex-wrap:wrap;gap:8px}' +
    '.yks-quick button{border:1px solid rgba(0,95,168,.35);border-radius:18px;background:#fff;color:#005fa8;font:600 13px/1.3 inherit;font-family:inherit;padding:8px 12px;cursor:pointer}' +
    '.yks-form{display:flex;align-items:flex-end;gap:8px;padding:10px 10px 6px;border-top:1px solid rgba(15,40,90,.12);background:#fff}' +
    '.yks-form textarea{flex:1;min-width:0;height:44px;max-height:110px;resize:none;border:1px solid rgba(15,40,90,.26);border-radius:12px;padding:10px 12px;font:400 16px/1.4 "Instrument Sans",system-ui,sans-serif;color:#0f1e33;background:#fff;margin:0}' +
    '.yks-send{height:44px;border:0;border-radius:12px;background:#005fa8;color:#fff;font:600 14px/1 "Instrument Sans",system-ui,sans-serif;padding:0 16px;cursor:pointer}' +
    '.yks-send:disabled{opacity:.5;cursor:default}' +
    '.yks-note{margin:0;padding:0 14px 10px;background:#fff;color:#566680;font-size:11.5px;line-height:1.45}' +
    '.yks-note a{color:#005fa8}' +
    '.yks-panel button:focus-visible,.yks-panel textarea:focus-visible,.yks-panel a:focus-visible,.yks-open:focus-visible{outline:3px solid #ff9f1c;outline-offset:2px}' +
    '@media (max-width:600px){.yks-panel{left:0;right:0;top:0;bottom:auto;width:auto;height:100vh;height:100dvh;max-height:none;border:0;border-radius:0;z-index:10000}.yks-open{width:48px;padding:0;justify-content:center}.yks-open em{display:none}}' +
    '@media print{.yks-open,.yks-panel{display:none}}';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* Model text is only ever added as text. Links are made for apikeys.in and the support email, nothing else. */
  function linkify(node, text) {
    var re = /(https:\/\/(?:www\.)?apikeys\.in(?:\/[A-Za-z0-9_\-./#?=&]*[A-Za-z0-9_\-/#=])?)|(gettony3000@gmail\.com)/g, last = 0, m;
    while ((m = re.exec(text))) {
      node.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = el('a', '', m[0]);
      a.href = m[2] ? 'mailto:' + m[2] : m[1];
      node.appendChild(a);
      last = re.lastIndex;
    }
    node.appendChild(document.createTextNode(text.slice(last)));
  }
  function render(node, text) {
    String(text).split('```').forEach(function (part, i) {
      if (i % 2) node.appendChild(el('pre', '', part.replace(/^[a-z]*\n/i, '').replace(/\n$/, '')));
      else linkify(node, part.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`\n]+)`/g, '$1').replace(/^#+\s*/gm, ''));
    });
  }

  function build() {
    var style = el('style', '', CSS); document.head.appendChild(style);

    var open = el('button', 'yks-open');
    open.type = 'button';
    open.setAttribute('aria-label', 'Open Yantra support chat');
    open.setAttribute('aria-haspopup', 'dialog');
    open.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><em style="font-style:normal">Help</em>';

    var panel = el('div', 'yks-panel');
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Yantra support chat');

    var head = el('div', 'yks-head'), title = el('div');
    title.appendChild(el('b', '', 'Yantra support'));
    title.appendChild(el('span', '', 'AI assistant, replies in your language'));
    var close = el('button', 'yks-x', '\u00d7'); close.type = 'button'; close.setAttribute('aria-label', 'Close chat');
    head.appendChild(title); head.appendChild(close);

    var log = el('div', 'yks-log'); log.setAttribute('aria-live', 'polite');
    var form = el('form', 'yks-form');
    var box = el('textarea'); box.maxLength = 800; box.rows = 1;
    box.placeholder = 'Type your question'; box.setAttribute('aria-label', 'Your question');
    var send = el('button', 'yks-send', 'Send'); send.type = 'submit';
    form.appendChild(box); form.appendChild(send);

    var note = el('p', 'yks-note');
    note.appendChild(document.createTextNode('Answered by AI (DeepSeek) and can be wrong. Never share your API key or password. Human help: '));
    var mail = el('a', '', MAIL); mail.href = 'mailto:' + MAIL; note.appendChild(mail);

    panel.appendChild(head); panel.appendChild(log); panel.appendChild(form); panel.appendChild(note);
    document.body.appendChild(open); document.body.appendChild(panel);

    var quick = null, busy = false;

    function add(kind, text) {
      var n = el('div', 'yks-msg ' + kind);
      render(n, text);
      log.appendChild(n);
      // show the start of a long reply, not its end
      log.scrollTop = kind === 'yks-bot' ? Math.max(0, n.offsetTop - log.offsetTop - 14) : log.scrollHeight;
      return n;
    }

    function start() {
      if (log.firstChild) return;
      add('yks-bot', 'Hi! Ask me about payments, API keys, models, GPU rental or errors.');
      if (history.length) {
        history.forEach(function (m) { add(m.role === 'user' ? 'yks-me' : 'yks-bot', m.content); });
        return;
      }
      quick = el('div', 'yks-quick');
      QUICK.forEach(function (q) {
        var b = el('button', '', q); b.type = 'button';
        b.onclick = function () { ask(q); };
        quick.appendChild(b);
      });
      log.appendChild(quick);
    }

    function ask(text) {
      text = String(text).trim();
      if (!text || busy) return;
      busy = true; send.disabled = true;
      if (quick) { quick.remove(); quick = null; }
      add('yks-me', text);
      var wait = add('yks-bot', 'Typing\u2026');
      var messages = history.slice(-8).concat({ role: 'user', content: text });
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 35000);
      fetch(API + 'chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: messages }), signal: ctl ? ctl.signal : undefined })
        .then(function (r) {
          return r.json().then(function (d) {
            if (r.ok && d && d.reply) return d.reply;
            throw new Error((d && d.error && typeof d.error.message === 'string' && d.error.message) || SORRY);
          }, function () { throw new Error(SORRY); });
        })
        .then(function (reply) {
          wait.remove();
          add('yks-bot', reply);
          history = history.concat({ role: 'user', content: text }, { role: 'assistant', content: reply }).slice(-8);
          set('yk.support', JSON.stringify(history));
        }, function (e) {
          wait.remove();
          var known = e && e.message && e.name === 'Error';
          add('yks-err', known ? e.message : SORRY);
          if (!box.value) box.value = text;   // keep the question so it can be sent again
        })
        .then(function () { clearTimeout(timer); busy = false; send.disabled = false; });
    }

    var phone = window.matchMedia('(max-width:600px)');

    // Keep the button above the phone tab bar, and off the playground's message box and Send button.
    function place() {
      var bar = document.querySelector('.mob-tabs');
      var bottom = 16 + (bar && getComputedStyle(bar).display !== 'none' ? bar.offsetHeight : 0);
      var row = document.querySelector('.pg-input-row');
      if (row) {
        var r = row.getBoundingClientRect(), h = window.innerHeight;
        if (r.height && r.bottom > h - bottom - 48 && r.top < h - bottom && r.right > window.innerWidth - 80) bottom = h - r.top + 8;
      }
      open.style.bottom = bottom + 'px';
    }
    // Keep the input visible when the phone keyboard opens.
    function fit() {
      var v = window.visualViewport;
      if (!v || panel.hidden || !phone.matches) { panel.style.height = ''; panel.style.top = ''; return; }
      panel.style.height = v.height + 'px';
      panel.style.top = v.offsetTop + 'px';
    }

    function show(on) {
      panel.hidden = !on; open.hidden = on;
      if (on) { start(); fit(); if (!phone.matches) box.focus(); }
      else { fit(); open.focus(); }
    }

    open.onclick = function () { show(true); };
    close.onclick = function () { show(false); };
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') show(false); });
    form.onsubmit = function (e) {
      e.preventDefault();
      var t = box.value;
      if (!t.trim() || busy) return;
      box.value = '';
      ask(t);
    };
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : send.click(); }
    });
    window.addEventListener('resize', function () { place(); fit(); });
    window.addEventListener('scroll', place, { passive: true });
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
    place();
  }

  function begin() {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
  }

  if (get('yk.support.on') === '1') { begin(); return; }
  fetch(API + 'status')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.enabled === true) { set('yk.support.on', '1'); begin(); } })
    .catch(function () { /* server not reachable: no button */ });
})();
