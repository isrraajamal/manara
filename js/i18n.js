/* Manara i18n: English / Arabic.
   The UI is written in English; when Arabic is selected every visible text node
   (and title/placeholder attributes) is translated from the dictionary in js/i18n-ar.js.
   Language is stored in localStorage and applied on page load (dir, lang, fonts). */
(function () {
  'use strict';
  var lang = 'en';
  try { lang = localStorage.getItem('teachhub.lang') === 'ar' ? 'ar' : 'en'; } catch (e) { /* ignore */ }
  var isAr = lang === 'ar';
  document.documentElement.lang = lang;
  document.documentElement.dir = isAr ? 'rtl' : 'ltr';
  if (isAr) { var fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&display=swap'; document.head.appendChild(fl); }

  var I18N = window.I18N = {
    lang: lang,
    isAr: isAr,
    T: {},            // exact strings   (filled by i18n-ar.js)
    R: [],            // [regex, fn]     (filled by i18n-ar.js)
    SUBJECTS: {},     // teacher subjects
    am: isAr ? 'ص' : 'AM',
    pm: isAr ? 'م' : 'PM',
    set: function (l) { try { localStorage.setItem('teachhub.lang', l); } catch (e) { /* ignore */ } location.reload(); }
  };
  window.LOC = isAr ? 'ar-EG-u-nu-latn' : undefined;   // Arabic month/day names with Latin digits

  if (!isAr) { I18N.tr = function (s) { return s; }; return; }

  function one(k) {
    if (Object.prototype.hasOwnProperty.call(I18N.T, k)) return I18N.T[k];
    for (var i = 0; i < I18N.R.length; i++) {
      var m = k.match(I18N.R[i][0]);
      if (m) { var out = I18N.R[i][1].apply(null, m); if (out != null) return out; }
    }
    return null;
  }
  /* translate a whole string: exact, regex, then " · "-separated parts */
  function tr(s) {
    if (s == null) return s;
    var str = String(s), k = str.trim();
    if (!k || !/[A-Za-z]/.test(k)) return str;
    var r = one(k);
    if (r == null && k.indexOf(' · ') > -1) {
      var parts = k.split(' · '), changed = false;
      var out = parts.map(function (p) { var t = one(p.trim()); if (t != null) { changed = true; return t; } return p; });
      if (changed) r = out.join(' · ');
    }
    return r == null ? str : str.replace(k, function () { return r; });
  }
  I18N.tr = tr;

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1, CODE: 1 };
  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  function node(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode; if (p && SKIP[p.nodeName]) return;
      var v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t;
    } else if (n.nodeType === 1) {
      if (SKIP[n.nodeName] && n.nodeName !== 'INPUT' && n.nodeName !== 'TEXTAREA') return;
      ATTRS.forEach(function (a) { if (n.hasAttribute && n.hasAttribute(a)) { var v = n.getAttribute(a), t = tr(v); if (t !== v) n.setAttribute(a, t); } });
      for (var c = n.firstChild; c; c = c.nextSibling) node(c);
    }
  }
  I18N.apply = function (root) { node(root || document.body); };

  function start() {
    document.title = tr(document.title);
    node(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === 'characterData') node(m.target);
        else if (m.type === 'attributes') { var a = m.attributeName, v = m.target.getAttribute(a), t = tr(v); if (t !== v) m.target.setAttribute(a, t); }
        else m.addedNodes.forEach(node);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  /* native dialogs */
  var _confirm = window.confirm.bind(window), _alert = window.alert.bind(window);
  window.confirm = function (m) { return _confirm(tr(m)); };
  window.alert = function (m) { return _alert(tr(m)); };
})();

document.addEventListener('DOMContentLoaded', function () {
  var b = document.getElementById('langToggle'); if (!b) return;
  b.dataset.lang = window.I18N.isAr ? 'en' : 'ar'; b.textContent = window.I18N.isAr ? 'English' : 'العربية';
});
