/* Owner tool: choose designs and download every page as a JPG (one file, or one ZIP for several). */
(function () {
  'use strict';
  var panel = document.getElementById('gd-panel');
  if (!panel) return;
  var $ = function (id) { return document.getElementById(id); };
  var projects = [];
  function say(t, bad) { var m = $('gd-msg'); m.textContent = t; m.style.color = bad ? '#e11d48' : ''; }
  function slugify(t) { return String(t || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'design'; }

  /* webp (or any image) -> full-size JPG blob, on a white background */
  function toJpg(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('convert')); }, 'image/jpeg', 0.95);
      };
      img.onerror = function () { rej(new Error('load ' + src)); };
      img.src = src;
    });
  }

  /* tiny ZIP writer (no compression; JPGs are already compressed) */
  var CRC = (function () { var t = [], n, k, c; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0, d = new Date();
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    files.forEach(function (f) {
      var name = enc.encode(f.name), crc = crc32(f.data), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true);
      h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(h.buffer, name, f.data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true);
      c.setUint32(24, f.data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(c.buffer, name);
      offset += 30 + name.length + f.data.length;
    });
    var size = 0; central.forEach(function (p) { size += p.byteLength !== undefined ? p.byteLength : p.length; });
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [e.buffer]), { type: 'application/zip' });
  }
  function save(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  function render() {
    var box = $('gd-list'); box.textContent = '';
    projects.forEach(function (p, i) {
      var l = document.createElement('label'); l.className = 'od-pick';
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.value = String(i);
      var s = document.createElement('span'); s.textContent = p.title;
      var sm = document.createElement('small'); sm.textContent = (p.client || p.category || '') + ' - ' + (p.pages || []).length + ' page' + ((p.pages || []).length === 1 ? '' : 's');
      s.appendChild(sm); l.appendChild(cb); l.appendChild(s); box.appendChild(l);
    });
  }
  function chosen() { return Array.prototype.map.call($('gd-list').querySelectorAll('input:checked'), function (c) { return projects[+c.value]; }); }

  $('gd-all').addEventListener('click', function () {
    var boxes = $('gd-list').querySelectorAll('input'), all = Array.prototype.every.call(boxes, function (b) { return b.checked; });
    Array.prototype.forEach.call(boxes, function (b) { b.checked = !all; });
  });
  $('gd-go').addEventListener('click', function () {
    var sel = chosen(); if (!sel.length) { say('Please tick at least one design.', true); return; }
    var jobs = [];
    sel.forEach(function (p) {
      var many = p.pages.length > 1;
      p.pages.forEach(function (pg, k) {
        jobs.push({ src: '../assets/graphics/' + p.slug + '/' + pg.full, name: slugify(p.title) + (many ? '-page-' + (k + 1) : '') + '.jpg' });
      });
    });
    var btn = $('gd-go'); btn.disabled = true; var done = 0, files = [];
    say('Preparing 0 of ' + jobs.length + '...');
    jobs.reduce(function (chain, j) {
      return chain.then(function () {
        return toJpg(j.src).then(function (b) { return b.arrayBuffer(); }).then(function (buf) {
          files.push({ name: j.name, data: new Uint8Array(buf) }); done++; say('Preparing ' + done + ' of ' + jobs.length + '...');
        });
      });
    }, Promise.resolve()).then(function () {
      if (files.length === 1) save(new Blob([files[0].data], { type: 'image/jpeg' }), files[0].name);
      else save(zip(files), 'avalon-designs-jpg.zip');
      say('Done. ' + files.length + ' JPG file' + (files.length > 1 ? 's' : '') + (files.length > 1 ? ' saved in one ZIP.' : ' saved.'));
    }).catch(function () { say('Something failed while preparing the images. Please try again.', true); })
      .then(function () { btn.disabled = false; });
  });

  function load() {
    fetch('../assets/graphics/projects.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      projects = (d.projects || []).filter(function (p) { return p.pages && p.pages.length; }); render(); say('');
    }).catch(function () { say('Could not load your designs.', true); });
  }
  document.addEventListener('gx-connected', function () { panel.hidden = false; load(); });
  document.addEventListener('gx-disconnected', function () { panel.hidden = true; });
  if (window.GX_TOKEN) { panel.hidden = false; load(); }
})();
