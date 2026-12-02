/* Private project status page: status.html?c=CODE (read only) */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var R = window.AVReviews;
  var code = (new URLSearchParams(location.search).get('c') || '').trim();
  var STEPS = ['Brief received', 'Designing', 'Revisions', 'Delivered', 'Review'];
  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function lock(msg) { $('st-load').hidden = true; $('st-lock').hidden = false; if (msg) $('st-lock').querySelector('p').textContent = msg; }
  if (!R || !R.enabled() || !/^[A-Za-z0-9_-]{8,}$/.test(code)) { lock('This page needs the private link that was sent to you.'); return; }
  R.status(code).then(function (d) {
    if (!d) { lock('This link is not valid, or the project page was removed. Please ask for a new link.'); return; }
    var stage = Math.max(0, Math.min(4, +d.stage || 0));
    $('st-name').textContent = d.name ? 'Hello ' + d.name : 'Your project';
    $('st-project').textContent = d.project || '';
    $('st-steps').innerHTML = STEPS.map(function (s, i) {
      return '<li class="' + (i < stage ? 'done' : i === stage ? 'now' : '') + '">' + esc(s) + '</li>';
    }).join('');
    var note = $('st-note');
    if (d.note) { note.textContent = d.note; note.hidden = false; }
    if (stage === 3 || stage === 4) { $('st-after').hidden = false; }
    var t = d.updated && d.updated.toMillis ? new Date(d.updated.toMillis()) : null;
    if (t) $('st-upd').textContent = 'Last update: ' + t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    $('st-load').hidden = true; $('st-main').hidden = false;
  }).catch(function () { lock('The status could not load. Please check your internet and try again.'); });
})();
