/* More features: trust bar, "Trusted by" clients, payment details, install-as-app, English/Luganda switch. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function getJSON(url) { return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var WA = '256745652778';

  /* ---- 1. trust bar + "Trusted by" strip (home page) ---- */
  var bar = $('#tr-bar');
  if (bar) {
    var websites = parseInt(bar.getAttribute('data-websites'), 10) || 0;
    var projects = [], reviews = [];
    var pj = getJSON('../assets/graphics/projects.json').then(function (d) {
      projects = (d.projects || []).filter(function (p) { return p.pages && p.pages.length; });
    }).catch(function () {});
    var rv = (window.AVReviews && AVReviews.enabled()) ? AVReviews.approved().then(function (l) { reviews = l || []; }).catch(function () {}) : Promise.resolve();
    Promise.all([pj, rv]).then(function () {
      var parts = [];
      if (reviews.length) {
        var sum = 0; reviews.forEach(function (r) { sum += +r.rating || 0; });
        var avg = sum / reviews.length, names = {};
        reviews.forEach(function (r) { names[(r.name || '').toLowerCase()] = 1; });
        var n = Object.keys(names).length;
        var full = Math.round(avg);
        parts.push('<span class="tr-item"><span class="tr-stars" aria-hidden="true">' + '★'.repeat(full) + '<i>' + '★'.repeat(5 - full) + '</i></span><b>' + avg.toFixed(1) + '</b> from ' + n + ' client' + (n > 1 ? 's' : '') + '</span>');
      }
      if (projects.length) parts.push('<span class="tr-item"><b>' + projects.length + '</b> designs delivered</span>');
      if (websites) parts.push('<span class="tr-item"><b>' + websites + '</b> websites built</span>');
      if (!parts.length) return;
      bar.innerHTML = '<div class="sx-wrap">' + parts.join('<span class="tr-dot" aria-hidden="true"></span>') + '</div>';
      bar.hidden = false;
      var box = $('#tr-clients');
      if (box && window.GXClients && projects.length) {
        var names2 = GXClients.build(projects).clients.filter(function (c) { return c !== 'More designs'; });
        if (names2.length) {
          box.innerHTML = '<div class="sx-wrap"><span class="tr-label">Trusted by</span><ul>' + names2.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>';
          box.hidden = false;
        }
      }
    });
  }

  /* ---- 4. payment details (Services and Order pages) ---- */
  var pay = $('#pay-box');
  if (pay) {
    getJSON('../assets/payment.json').catch(function () { return {}; }).then(function (d) {
      var ms = (d.methods || []).filter(function (m) { return m && m.number; });
      var h = '';
      if (d.rule) h += '<p class="pay-rule">' + esc(d.rule) + '</p>';
      if (ms.length) {
        h += '<div class="pay-grid">' + ms.map(function (m) {
          return '<div class="pay-card"><b>' + esc(m.name) + '</b><span class="pay-num">' + esc(m.number) + '</span>' + (m.account_name ? '<small>Name: ' + esc(m.account_name) + '</small>' : '') + '</div>';
        }).join('') + '</div>';
      } else {
        h += '<p class="pay-ask">Ask me for the payment details on WhatsApp when you are ready to start. I will send them to you directly.</p>';
      }
      if (d.note) h += '<p class="ex-hint">' + esc(d.note) + '</p>';
      h += '<p><a class="sx-btn" target="_blank" rel="noopener" href="https://wa.me/' + WA + '?text=' + encodeURIComponent('Hello Avalon Corporate Solutions, I would like the payment details for my project.') + '">Ask for payment details</a></p>';
      pay.innerHTML = h;
    });
  }

  /* ---- 6. install as an app + service worker ---- */
  var host = document.createElement('div');
  host.className = 'mx-tools';
  var themeBtn = $('.sx-theme');
  if (themeBtn && themeBtn.parentNode) { host.className = 'mx-tools mx-inline'; themeBtn.parentNode.insertBefore(host, themeBtn); }
  else document.body.appendChild(host);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(new URL('../sw.js', location.href).href).catch(function () {});
    });
  }
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'mx-btn'; b.setAttribute('data-i18n-keep', ''); b.textContent = 'Install app';
    b.addEventListener('click', function () { deferred.prompt(); deferred.userChoice.finally(function () { b.remove(); deferred = null; }); });
    var ft = $('.sx-footer .sx-wrap') || $('.sx-footer');
    var box = document.createElement('div'); box.className = 'mx-install'; box.appendChild(b);
    if (ft) ft.appendChild(box); else host.appendChild(b);
  });

  /* ---- 7. English / Luganda ----
     Luganda uses the free Google website translator for EVERY sentence (reviews included).
     If that cannot load (blocked or offline), the small word list in assets/i18n-lg.json is used instead. */
  var dict = null, lang = store('av-lang') === 'lg' ? 'lg' : 'en';
  var orig = new WeakMap();
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1 };
  function norm(t) { return t.replace(/\s+/g, ' ').trim(); }
  function walk(root, toLg) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      if (!t.parentNode || SKIP[t.parentNode.nodeName]) return;
      if (toLg) {
        var src = orig.has(t) ? orig.get(t) : t.nodeValue, key = norm(src);
        if (key && dict[key]) {
          if (!orig.has(t)) orig.set(t, src);
          t.nodeValue = src.match(/^\s*/)[0] + dict[key] + src.match(/\s*$/)[0];
        }
      } else if (orig.has(t)) { t.nodeValue = orig.get(t); orig.delete(t); }
    });
  }
  function useDict() {
    getJSON('../assets/i18n-lg.json').then(function (d) {
      dict = d; walk(document.body, true); document.documentElement.lang = 'lg';
      if (window.MutationObserver) {
        var t; new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { walk(document.body, true); }, 150); })
          .observe(document.body, { childList: true, subtree: true });
      }
    }).catch(function () {});
  }
  function setCookie(v) {
    var host = location.hostname, exp = v ? '' : ';expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'googtrans=' + (v || '') + ';path=/' + exp;
    document.cookie = 'googtrans=' + (v || '') + ';path=/;domain=' + host + exp;
  }
  function startGoogle() {
    var holder = document.createElement('div'); holder.id = 'gt-el'; document.body.appendChild(holder);
    document.querySelectorAll('.sx-brand, .av-lock').forEach(function (e) { e.setAttribute('translate', 'no'); e.classList.add('notranslate'); });
    window.gtInit = function () {
      try { new google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: 'lg,en', autoDisplay: false }, 'gt-el'); } catch (e) { useDict(); }
    };
    var sc = document.createElement('script');
    sc.src = 'https://translate.google.com/translate_a/element.js?cb=gtInit';
    sc.onerror = useDict;
    document.head.appendChild(sc);
    setTimeout(function () { if (!window.google || !window.google.translate) useDict(); }, 6000);
  }
  var langBtn = document.createElement('button');
  langBtn.type = 'button'; langBtn.className = 'mx-btn'; langBtn.setAttribute('aria-label', 'Change language');
  langBtn.textContent = lang === 'lg' ? 'EN' : 'LG';
  langBtn.title = lang === 'lg' ? 'Switch to English' : 'Switch to Luganda';
  host.insertBefore(langBtn, host.firstChild);
  langBtn.addEventListener('click', function () {
    if (lang === 'lg') { store('av-lang', 'en'); setCookie(''); }
    else { store('av-lang', 'lg'); setCookie('/en/lg'); }
    location.reload();
  });
  if (lang === 'lg') { setCookie('/en/lg'); startGoogle(); }

  /* ---- 8. festive greeting: shows by itself 15 December to 5 January, then the site is normal again ---- */
  (function () {
    var now = new Date(), m = now.getMonth() + 1, d = now.getDate();
    var preview = /[?&]festive=1\b/.test(location.search);
    var season = (m === 12 && d >= 15) || (m === 1 && d <= 5);
    if (!season && !preview) return;
    var yr = (m === 1 ? now.getFullYear() - 1 : now.getFullYear());
    var keyBar = 'av-festive-bar-' + yr, keyCard = 'av-festive-card-' + yr;
    var xmas = (m === 12 && d <= 25) || (preview && !season), ny = m === 1;
    var head = xmas ? 'Merry Christmas' : ny ? 'Happy New Year' : 'Happy Holidays';
    var msg = xmas ? 'Wishing you and your loved ones joy, peace and good health this Christmas.'
      : ny ? 'May ' + now.getFullYear() + ' bring you growth, new opportunities and success in everything you do.'
      : 'Thank you for trusting Avalon Corporate Solutions this year. We wish you a restful season.';
    var short = xmas ? 'Merry Christmas from all of us at Avalon Corporate Solutions.'
      : ny ? 'Happy New Year! Avalon Corporate Solutions wishes you a bright and successful ' + now.getFullYear() + '.'
      : 'Happy holidays from Avalon Corporate Solutions. Thank you for your trust this year.';

    /* top bar */
    var bar = null;
    if (preview || store(keyBar) !== 'x') {
      bar = document.createElement('div');
      bar.className = 'fv-bar'; bar.setAttribute('role', 'status');
      bar.innerHTML = '<span class="fv-star" aria-hidden="true">\u2744</span><span class="fv-msg"></span><span class="fv-star" aria-hidden="true">\u2728</span><button type="button" class="fv-x" aria-label="Close greeting">\u00d7</button>';
      bar.querySelector('.fv-msg').textContent = short;
      document.body.insertBefore(bar, document.body.firstChild);
      bar.querySelector('.fv-x').addEventListener('click', function () {
        bar.classList.add('fv-out'); setTimeout(function () { bar.remove(); }, 350); store(keyBar, 'x');
      });
    }

    /* greeting card, shown once per visitor each season */
    function card() {
      var o = document.createElement('div');
      o.className = 'fv-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', head);
      o.innerHTML =
        '<div class="fv-card">' +
        '<button type="button" class="fv-cx" aria-label="Close">\u00d7</button>' +
        '<div class="fv-orn" aria-hidden="true"><svg viewBox="0 0 120 150" width="96" height="120"><defs><radialGradient id="fvg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff3c2"/><stop offset=".3" stop-color="#f6c453"/><stop offset=".7" stop-color="#c98a14"/><stop offset="1" stop-color="#7a4b06"/></radialGradient></defs>' +
        '<line x1="60" y1="0" x2="60" y2="28" stroke="#f6c453" stroke-width="2"/><rect x="50" y="26" width="20" height="14" rx="3" fill="#b5760f"/>' +
        '<circle cx="60" cy="88" r="48" fill="url(#fvg)"/><ellipse cx="42" cy="68" rx="14" ry="24" fill="#fff" opacity=".3" transform="rotate(25 42 68)"/>' +
        '<path d="M14 82 Q60 104 106 82 L106 94 Q60 116 14 94Z" fill="#f28c0f"/></svg></div>' +
        '<div class="fv-kick">AVALON CORPORATE SOLUTIONS</div>' +
        '<h2 class="fv-h"></h2><p class="fv-p"></p>' +
        '<button type="button" class="fv-btn">Thank you, and the same to you</button></div>';
      o.querySelector('.fv-h').textContent = head;
      o.querySelector('.fv-p').textContent = msg;
      document.body.appendChild(o);
      requestAnimationFrame(function () { o.classList.add('on'); });
      var close = function () { o.classList.remove('on'); setTimeout(function () { o.remove(); }, 400); store(keyCard, 'x'); document.removeEventListener('keydown', esc); };
      var esc = function (e) { if (e.key === 'Escape') close(); };
      document.addEventListener('keydown', esc);
      o.querySelector('.fv-btn').addEventListener('click', close);
      o.querySelector('.fv-cx').addEventListener('click', close);
      o.addEventListener('click', function (e) { if (e.target === o) close(); });
      o.querySelector('.fv-btn').focus();
    }
    if (preview || store(keyCard) !== 'x') setTimeout(card, 900);

    /* falling snow: round flakes and six-arm snowflakes; colour follows light or dark mode */
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cv = document.createElement('canvas'); cv.className = 'fv-snow'; document.body.appendChild(cv);
    var x = cv.getContext('2d'), W, H, flakes = [];
    var size = function () { W = cv.width = innerWidth; H = cv.height = innerHeight; };
    size(); window.addEventListener('resize', size);
    var count = innerWidth < 700 ? 26 : 55;
    for (var i = 0; i < count; i++) flakes.push({
      x: Math.random() * W, y: Math.random() * H, r: 2 + Math.random() * 6, v: 12 + Math.random() * 22,
      s: Math.random() * 6, a: Math.random() * 6, spin: (Math.random() - .5) * .6, crystal: Math.random() < .45
    });
    function crystal(f) {
      x.save(); x.translate(f.x, f.y); x.rotate(f.a); x.lineWidth = Math.max(1, f.r / 5); x.lineCap = 'round';
      x.beginPath();
      for (var k = 0; k < 6; k++) {
        x.save(); x.rotate(k * Math.PI / 3);
        x.moveTo(0, 0); x.lineTo(0, -f.r);
        x.moveTo(0, -f.r * .55); x.lineTo(f.r * .3, -f.r * .8);
        x.moveTo(0, -f.r * .55); x.lineTo(-f.r * .3, -f.r * .8);
        x.restore();
      }
      x.stroke(); x.restore();
    }
    var last = 0;
    (function tick(t) {
      var dt = last ? Math.min((t - last) / 1000, .1) : 0; last = t;
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      var col = dark ? 'rgba(255,255,255,.6)' : 'rgba(86,140,205,.7)';
      x.clearRect(0, 0, W, H); x.fillStyle = col; x.strokeStyle = col;
      flakes.forEach(function (f) {
        f.y += f.v * dt; f.s += .6 * dt; f.x += Math.sin(f.s) * 10 * dt; f.a += f.spin * dt;
        if (f.y > H + 10) { f.y = -10; f.x = Math.random() * W; }
        if (f.crystal) crystal(f); else { x.beginPath(); x.arc(f.x, f.y, f.r / 2.6, 0, 6.3); x.fill(); }
      });
      requestAnimationFrame(tick);
    })(0);
  })();
})();
