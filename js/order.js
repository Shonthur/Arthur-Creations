/* One combo order form: pick designs and websites, see the best offer, send to WhatsApp. */
(function () {
  'use strict';
  var form = document.getElementById('od-form'); if (!form) return;
  var DESIGN = 25000, WA = '256745652778';
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return 'UGX ' + Math.round(n).toLocaleString('en-US'); };
  function picked() { return Array.prototype.map.call(form.querySelectorAll('input[name=design]:checked'), function (i) { return i.value; }); }
  function calc(d, w, price) {
    var sub = d * DESIGN + w * price, best = { save: 0, name: '' };
    function offer(save, name) { if (save > best.save) best = { save: save, name: name }; }
    if (d >= 4) offer(sub * 0.15, '15% off for 4 or more designs');
    if (d >= 2 && w >= 1) offer(sub * 0.15, '15% off for 2 or more designs with a website');
    if (w >= 2 && d >= 1) offer(Math.min(d, 3) * DESIGN, Math.min(d, 3) + ' design' + (Math.min(d, 3) > 1 ? 's' : '') + ' free with 2 websites');
    return { sub: sub, save: best.save, name: best.name, total: sub - best.save };
  }
  var last = '';
  function update() {
    var ds = picked(), w = +form.elements.websites.value, price = +form.elements.package.value;
    form.elements.package.disabled = w === 0;
    var r = calc(ds.length, w, w ? price : 0), L = [];
    if (ds.length) L.push(ds.length + ' design' + (ds.length > 1 ? 's' : '') + ': ' + fmt(ds.length * DESIGN));
    if (w) L.push(w + ' website' + (w > 1 ? 's' : '') + ': ' + fmt(w * price) + (price === 300000 ? ' (Pro, from price)' : ''));
    if (r.save) L.push('Offer: ' + r.name + ' (you save ' + fmt(r.save) + ')');
    else if (ds.length && ds.length < 4) L.push('Add ' + (4 - ds.length) + ' more design' + (4 - ds.length > 1 ? 's' : '') + ' to get 15% off.');
    $('od-sum').textContent = fmt(r.total);
    var p = $('od-lines'); p.textContent = '';
    if (!L.length) p.textContent = 'Choose what you need.';
    L.forEach(function (t, i) { if (i) p.appendChild(document.createElement('br')); p.appendChild(document.createTextNode(t)); });
    last = JSON.stringify([ds, w, price]);
    return { ds: ds, w: w, price: price, r: r };
  }
  form.addEventListener('change', update);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var o = update(), f = form.elements, name = f.name.value.trim();
    var st = $('od-status');
    if (!o.ds.length && !o.w) { st.textContent = 'Please choose at least one design or website.'; return; }
    if (!name) { st.textContent = 'Please type your name.'; f.name.focus(); return; }
    st.textContent = '';
    var lines = ['Hello Avalon Corporate Solutions, I would like to place an order.', 'Name: ' + name];
    if (f.phone.value.trim()) lines.push('Phone: ' + f.phone.value.trim());
    if (o.ds.length) lines.push('Designs (' + o.ds.length + '): ' + o.ds.join(', '));
    if (o.w) lines.push('Websites: ' + o.w + ' (' + (o.price === 300000 ? 'Pro' : 'Express') + ')');
    if (o.r.save) lines.push('Offer: ' + o.r.name);
    lines.push('Estimated total: ' + fmt(o.r.total));
    if (f.details.value.trim()) lines.push('Details: ' + f.details.value.trim());
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    st.textContent = 'WhatsApp is opening with your order. Please press send there.';
  });
  var pre = new URLSearchParams(location.search).get('d');
  if (pre) pre.split(',').forEach(function (v) { var i = form.querySelector('input[name=design][value="' + v.replace(/"/g, '') + '"]'); if (i) i.checked = true; });
  update();
})();
