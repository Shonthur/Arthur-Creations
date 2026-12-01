/* Which client a design belongs to, and the order of designs inside a client.
   Shared by the Graphics page, the owner edit tool and the review links. */
(function () {
  'use strict';
  /* Clients shown first, in this order. Everyone else follows, newest work first. */
  var PIN = ['Epic Foods', 'Herman Properties'];
  var WORDS = 'calendars?|flyers?|fliers?|posters?|brochures?|brocures?|business\\s*cards?|receipts?|invoices?|letter\\s*heads?|banners?|logos?|designs?|graduation\\s*cards?|cards?|v\\d+|new|final|improved|20\\d\\d';
  var TAIL = new RegExp('\\s+(' + WORDS + ')$', 'i');
  var ONLY = new RegExp('^(' + WORDS + '|untitled)$', 'i');

  function derive(title) {
    var x = String(title || '').trim(), prev;
    do { prev = x; x = x.replace(TAIL, ''); } while (x !== prev);
    return x.trim();
  }
  function titleCase(t) { return t.replace(/\b\w/g, function (m) { return m.toUpperCase(); }); }

  /* build(projects) -> { clientOf(p), clients: [names in display order] } */
  function build(projects) {
    var canon = {};
    projects.forEach(function (p) { if (p.client) canon[p.client.toLowerCase()] = p.client; });
    PIN.forEach(function (n) { canon[n.toLowerCase()] = n; });
    function clientOf(p) {
      if (!p.client) {
        /* a title that starts with a client we already know belongs to that client */
        var t = String(p.title || '').trim().toLowerCase(), best = '';
        Object.keys(canon).forEach(function (k) { if ((t === k || t.indexOf(k + ' ') === 0) && k.length > best.length) best = k; });
        if (best) return canon[best];
      }
      var c = p.client || derive(p.title);
      if (!p.client && ONLY.test(String(p.title || '').trim())) return 'More designs';
      if (!c) return 'More designs';
      var k = c.toLowerCase();
      if (!canon[k]) canon[k] = titleCase(c);
      return canon[k];
    }
    var seen = {}, newest = {}, count = {};
    projects.forEach(function (p) {
      var c = clientOf(p); seen[c] = 1; count[c] = (count[c] || 0) + 1;
      if ((p.added || '') > (newest[c] || '')) newest[c] = p.added || '';
    });
    var names = Object.keys(seen).sort(function (a, b) {
      if (a === 'More designs') return 1; if (b === 'More designs') return -1;
      var ia = PIN.indexOf(a), ib = PIN.indexOf(b);
      if (ia > -1 || ib > -1) return (ia > -1 ? ia : 99) - (ib > -1 ? ib : 99);
      return (newest[b] || '').localeCompare(newest[a] || '') || count[b] - count[a];
    });
    return { clientOf: clientOf, clients: names };
  }

  /* inside a client: calendar, design/poster, brochure, business card, receipt, letterhead last */
  function rank(p) {
    var t = (p.title + ' ' + p.slug).toLowerCase(), c = String(p.category || '').toLowerCase(), a = c + ' ' + t;
    if (/letter\s*-?head/.test(t)) return 9;
    if (/calendar/.test(a)) return 1;
    if (/receipt|invoice/.test(a)) return 8;
    if (/business/.test(a)) return 6;
    if (/brochure|brocure/.test(a)) return 4;
    if (/banner|flyer|flier|poster|design/.test(a)) return 2;
    return 7;
  }
  /* Match approved reviews to designs. A review belongs to a client group when its project is exactly the
     client name. Otherwise it goes to the design with the same name (or an earlier name / slug), or the one
     whose name, slug and description contain all the words of the review's project. */
  function norm(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  var STOP = { the: 1, and: 1, of: 1, for: 1, a: 1, an: 1 };
  function toks(t) { return norm(t).split(' ').filter(function (w) { return w && !STOP[w]; }); }
  function assign(reviews, projects, clients) {
    var bySlug = {}, byGroup = {}, cn = {};
    clients.forEach(function (c) { cn[norm(c)] = c; });
    reviews.forEach(function (r) {
      var pn = norm(r.project);
      if (cn[pn]) { (byGroup[cn[pn]] = byGroup[cn[pn]] || []).push(r); return; }
      var best = null, bs = 0;
      projects.forEach(function (p) {
        var al = p.aliases || [], names = [p.title, p.slug].concat(al).map(norm), sc = 0;
        if (names.indexOf(pn) > -1) sc = 1000;
        else {
          var hay = ' ' + norm([p.title, p.slug, al.join(' '), p.description].join(' ')) + ' ', t = toks(r.project);
          if (t.length >= 2 && t.every(function (w) { return hay.indexOf(w) > -1; })) sc = t.length;
        }
        if (sc > bs) { bs = sc; best = p; }
      });
      if (best) (bySlug[best.slug] = bySlug[best.slug] || []).push(r);
    });
    return { bySlug: bySlug, byGroup: byGroup };
  }
  window.GXClients = { build: build, rank: rank, derive: derive, assign: assign, PIN: PIN };
})();
