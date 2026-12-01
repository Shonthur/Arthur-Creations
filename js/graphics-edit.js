/* Owner tool: edit a design that is already on the Graphics page
   (name, client, category, year, tools, description, cover page). Saved in assets/graphics/projects.json.
   Works after you connect on this page with your GitHub token. */
(function () {
  'use strict';
  var OWNER = 'Shonthur', REPO = 'Arthur-Creations', BRANCH = 'main', FILE = 'assets/graphics/projects.json';
  var panel = document.getElementById('ge-panel');
  if (!panel) return;
  var $ = function (id) { return document.getElementById(id); };
  var data = { projects: [] }, sha = null, cur = -1;

  function say(t, bad) { var m = $('ge-msg'); m.textContent = t; m.style.color = bad ? '#e11d48' : ''; }
  function url() { return 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/' + FILE; }
  function headers() { return { 'Authorization': 'Bearer ' + window.GX_TOKEN, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' }; }
  function b64(text) { var b = new TextEncoder().encode(text), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
  function unb64(t) { var bin = atob(t.replace(/\s/g, '')), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new TextDecoder().decode(a); }
  function opt(sel, value, text) { var o = document.createElement('option'); o.value = value; o.textContent = text; sel.appendChild(o); }
  function datalist(id, values) {
    var dl = $(id); dl.textContent = '';
    values.filter(function (v, i, a) { return v && a.indexOf(v) === i; }).sort().forEach(function (v) { var o = document.createElement('option'); o.value = v; dl.appendChild(o); });
  }

  function fillList() {
    var sel = $('ge-pick'); sel.textContent = ''; opt(sel, '', 'Choose a design to edit...');
    data.projects.forEach(function (p, i) { opt(sel, String(i), p.title + '  (' + (p.client || p.category) + ')'); });
    datalist('ge-cats', data.projects.map(function (p) { return p.category; }));
    datalist('ge-clients', data.projects.map(function (p) { return p.client; }));
  }
  function show(i) {
    cur = i;
    $('ge-form').hidden = i < 0;
    if (i < 0) return;
    var p = data.projects[i];
    $('ge-title').value = p.title || ''; $('ge-client').value = p.client || ''; $('ge-cat').value = p.category || '';
    $('ge-year').value = p.year || ''; $('ge-tools').value = (p.tools || []).join(', '); $('ge-desc').value = p.description || '';
    var cv = $('ge-cover'); cv.textContent = '';
    (p.pages || []).forEach(function (pg, k) { opt(cv, String(k), k === 0 ? 'Page 1 (current cover)' : 'Page ' + (k + 1)); });
    cv.value = '0';
  }
  function load() {
    say('Loading...');
    return fetch(url() + '?ref=' + BRANCH + '&t=' + Date.now(), { headers: headers() }).then(function (r) {
      if (!r.ok) throw new Error('GitHub answered ' + r.status);
      return r.json();
    }).then(function (j) { sha = j.sha; data = JSON.parse(unb64(j.content)); if (!data.projects) data.projects = []; fillList(); show(-1); say(''); })
      .catch(function (e) { say('Could not load: ' + e.message, true); });
  }
  function save(okText) {
    say('Saving...');
    var body = { message: 'Edit design details', branch: BRANCH, content: b64(JSON.stringify(data, null, 2) + '\n'), sha: sha };
    return fetch(url(), { method: 'PUT', headers: headers(), body: JSON.stringify(body) }).then(function (r) {
      if (!r.ok) throw new Error('GitHub answered ' + r.status);
      return r.json();
    }).then(function (j) { sha = j.content.sha; var keep = cur; fillList(); $('ge-pick').value = String(keep); show(keep); say(okText + ' It shows on the website in about a minute.'); })
      .catch(function (e) { say('Could not save: ' + e.message, true); load(); });
  }

  $('ge-pick').addEventListener('change', function () { show($('ge-pick').value === '' ? -1 : +$('ge-pick').value); say(''); });
  $('ge-save').addEventListener('click', function () {
    if (cur < 0) return;
    var p = data.projects[cur], title = $('ge-title').value.trim();
    if (!title) { say('The name cannot be empty.', true); return; }
    if (p.title && p.title !== title) { p.aliases = p.aliases || []; if (p.aliases.indexOf(p.title) < 0) p.aliases.push(p.title); }
    p.title = title;
    var c = $('ge-client').value.trim(); if (c) p.client = c; else delete p.client;
    p.category = $('ge-cat').value.trim() || p.category;
    p.year = $('ge-year').value.trim();
    p.tools = $('ge-tools').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    p.description = $('ge-desc').value.trim();
    var k = +$('ge-cover').value;
    if (k > 0 && p.pages && p.pages[k]) p.pages = [p.pages[k]].concat(p.pages.slice(0, k), p.pages.slice(k + 1));
    save('Saved.');
  });

  document.addEventListener('gx-connected', function () { panel.hidden = false; load(); });
  document.addEventListener('gx-disconnected', function () { panel.hidden = true; });
})();
