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
  window.GXClients = { build: build, rank: rank, derive: derive, PIN: PIN };
})();
