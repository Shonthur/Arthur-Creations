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
})();
