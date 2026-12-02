/* Owner: create and update project status links (statuses/{code}). */
(function () {
  'use strict';
  var R = window.AVReviews; if (!R || !R.enabled()) return;
  var $ = function (id) { return document.getElementById(id); };
  var STEPS = ['Brief received', 'Designing', 'Revisions', 'Delivered', 'Review'];
  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function linkFor(code) { return new URL('status.html?c=' + code, location.href).href; }
  function copy(t) { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).catch(function () { window.prompt('Copy this link', t); }); window.prompt('Copy this link', t); }
  function msg(t, bad) { var m = $('ms-msg'); m.textContent = t || ''; m.style.color = bad ? '#b42318' : ''; }
  function opts(sel) { return STEPS.map(function (s, i) { return '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + s + '</option>'; }).join(''); }
  function load() {
    R.statuses().then(function (list) {
      var box = $('ms-list'); box.innerHTML = '';
      if (!list.length) { box.innerHTML = '<p class="ex-hint">No status links yet.</p>'; return; }
      list.forEach(function (s) {
        var row = document.createElement('div'); row.className = 'ms-row';
        row.innerHTML = '<b>' + esc(s.name) + ' - ' + esc(s.project) + '</b>' +
          '<div class="ex-send"><select class="ms-stage">' + opts(+s.stage || 0) + '</select></div>' +
          '<input type="text" class="ms-note" maxlength="400" placeholder="Short note for the client (optional)" value="' + esc(s.note || '').replace(/"/g, '&quot;') + '">' +
          '<div class="ex-send"><button type="button" class="sx-btn sx-btn-sm ms-save">Save update</button><button type="button" class="sx-btn sx-btn-sm sx-btn-ghost ms-copy">Copy link</button>' +
          '<a class="sx-btn sx-btn-sm sx-btn-ghost ms-wa" target="_blank" rel="noopener">Send on WhatsApp</a><button type="button" class="sx-btn sx-btn-sm sx-btn-ghost ms-del">Delete</button></div>';
        var wa = 'Hello ' + s.name + ', you can follow the progress of ' + s.project + ' here: ' + linkFor(s.id);
        row.querySelector('.ms-wa').href = 'https://wa.me/?text=' + encodeURIComponent(wa);
        row.querySelector('.ms-save').addEventListener('click', function () {
          R.saveStatus(s.id, { name: s.name, project: s.project, stage: row.querySelector('.ms-stage').value, note: row.querySelector('.ms-note').value })
            .then(function () { msg('Saved.'); }).catch(function () { msg('Could not save. Check the Firebase rules for statuses.', true); });
        });
        row.querySelector('.ms-copy').addEventListener('click', function () { copy(linkFor(s.id)); msg('Link copied.'); });
        row.querySelector('.ms-del').addEventListener('click', function () {
          if (!confirm('Delete this status link? The client will no longer see it.')) return;
          R.deleteStatus(s.id).then(load);
        });
        box.appendChild(row);
      });
    }).catch(function () { msg('Could not load status links. Add the statuses rule in Firebase (see FIREBASE-REVIEWS.md).', true); });
  }
  $('ms-make').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, name = f.elements.name.value.trim(), project = f.elements.project.value.trim();
    if (!name || !project) { msg('Please type the client name and the project.', true); return; }
    var code = R.newCode();
    R.saveStatus(code, { name: name, project: project, stage: 0, note: '' }).then(function () {
      f.reset(); msg('Link created.');
      $('ms-link').value = linkFor(code); $('ms-result').hidden = false;
      $('ms-wa').href = 'https://wa.me/?text=' + encodeURIComponent('Hello ' + name + ', you can follow the progress of ' + project + ' here: ' + linkFor(code));
      load();
    }).catch(function () { msg('Could not create the link. Add the statuses rule in Firebase (see FIREBASE-REVIEWS.md).', true); });
  });
  $('ms-copy').addEventListener('click', function () { copy($('ms-link').value); msg('Link copied.'); });
  R.onUser(function (u) {
    var owner = u && u.email && R.owners.indexOf(u.email.toLowerCase()) > -1;
    if (owner) load();
  });
})();
