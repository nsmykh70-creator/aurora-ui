/* Aurora UI 5.4.0 — ядро: утилиты, иконки, тосты, модальные окна, рейтинг, табы */
(function (root, factory) {
  var Aurora = factory();
  if (typeof module === 'object' && module.exports) { module.exports = Aurora; }
  else { root.Aurora = Aurora; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var Aurora = { version: '5.4.0' };

  /* ---------- утилиты ---------- */

  Aurora.escapeHtml = function (value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  Aurora.uid = function (prefix) {
    return (prefix || 'aur') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  };

  Aurora.debounce = function (fn, wait) {
    var t = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, wait);
    };
  };

  Aurora.formatNumber = function (value) {
    var n = Number(value);
    if (!isFinite(n)) return String(value);
    try { return n.toLocaleString('ru-RU'); } catch (e) { return String(n); }
  };

  /* ---------- иконки (inline SVG, без внешних CDN) ---------- */

  var ICON_PATHS = {
    star: '<path d="M12 2.6l2.9 5.9 6.5 1-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-1z" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pencil: '<path d="M4 20l4.2-1.1L19.4 7.7a2.1 2.1 0 0 0-3-3L5.2 15.9 4 20z"/><path d="M13.6 7.2l3.2 3.2"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6.5 7l1 12.2A2 2 0 0 0 9.5 21h5a2 2 0 0 0 2-1.8L17.5 7M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    'chevron-left': '<path d="M15 6l-6 6 6 6"/>',
    'chevron-right': '<path d="M9 6l6 6-6 6"/>',
    refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/>',
    pin: '<path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    cart: '<circle cx="9.5" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2.2l2.3 11.3a1.6 1.6 0 0 0 1.6 1.2h7.3a1.6 1.6 0 0 0 1.6-1.2L20 8H6"/>',
    user: '<circle cx="12" cy="8.2" r="3.8"/><path d="M4.5 20.5c.6-3.9 3.7-6 7.5-6s6.9 2.1 7.5 6"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4.5 7.5L12 13l7.5-5.5"/>',
    quote: '<path d="M10.5 8H7a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1.6L6.8 19h3.2l2-4.5V9.5A1.5 1.5 0 0 0 10.5 8z" fill="currentColor" stroke="none"/><path d="M18.5 8H15a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1.6l-1.8 4h3.2l2-4.5V9.5A1.5 1.5 0 0 0 18.5 8z" fill="currentColor" stroke="none"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    warning: '<path d="M12 3.5L22 20H2z"/><path d="M12 10v4M12 16.8h.01"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13"/><path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
    schema: '<rect x="3" y="3.5" width="8" height="6.5" rx="1.5"/><rect x="13" y="14" width="8" height="6.5" rx="1.5"/><path d="M7 10v4.5a3 3 0 0 0 3 3h3"/>'
  };

  Aurora.icon = function (name, size) {
    var p = ICON_PATHS[name];
    if (!p) return '';
    size = size || 18;
    return '<svg class="aur-ic" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  };

  /* ---------- тосты ---------- */

  Aurora.toast = function (message, type) {
    if (typeof document === 'undefined') return null;
    type = type || 'info';
    var rootEl = document.getElementById('aur-toasts');
    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = 'aur-toasts';
      document.body.appendChild(rootEl);
    }
    var el = document.createElement('div');
    el.className = 'aur-toast aur-toast--' + type;
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="aur-toast__dot"></span><span class="aur-toast__msg">' + Aurora.escapeHtml(message) + '</span>';
    rootEl.appendChild(el);
    var closed = false;
    var close = function () {
      if (closed) return;
      closed = true;
      if (el.parentNode) el.parentNode.removeChild(el);
    };
    el.addEventListener('click', close);
    setTimeout(close, 4000);
    return el;
  };

  /* ---------- модальные окна ---------- */

  Aurora.modal = function (options) {
    if (typeof document === 'undefined') return { close: function () {} };
    options = options || {};
    var overlay = document.createElement('div');
    overlay.className = 'aur-modal-overlay';
    var panel = document.createElement('div');
    panel.className = 'aur-modal';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    if (options.width) panel.style.maxWidth = options.width + 'px';
    panel.innerHTML =
      '<div class="aur-modal__head">' +
      '<h3 class="aur-modal__title">' + Aurora.escapeHtml(options.title || '') + '</h3>' +
      '<button type="button" class="aur-modal__close" aria-label="Закрыть">' + Aurora.icon('close', 18) + '</button>' +
      '</div>';
    if (options.content) panel.appendChild(options.content);
    if (options.footer) {
      var f = document.createElement('div');
      f.className = 'aur-modal__footer';
      f.appendChild(options.footer);
      panel.appendChild(f);
    }
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    var onClose = options.onClose || null;
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      document.removeEventListener('keydown', onKey);
      if (onClose) onClose();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
    panel.querySelector('.aur-modal__close').addEventListener('click', close);
    document.addEventListener('keydown', onKey);

    var focusable = panel.querySelector('input, select, textarea, button:not(.aur-modal__close)');
    if (focusable) focusable.focus();
    return { el: panel, close: close };
  };

  Aurora.confirm = function (options) {
    options = options || {};
    return new Promise(function (resolve) {
      var settled = false;
      function settle(v) { if (!settled) { settled = true; resolve(v); } }
      var content = document.createElement('div');
      content.innerHTML = '<p class="aur-modal__text">' + Aurora.escapeHtml(options.message || '') + '</p>';
      var footer = document.createElement('div');
      footer.className = 'u-flex u-gap-8';
      var cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'aur-btn aur-btn--ghost';
      cancel.textContent = options.cancelLabel || 'Отмена';
      var ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'aur-btn ' + (options.danger ? 'aur-btn--danger' : 'aur-btn--primary');
      ok.textContent = options.okLabel || 'Подтвердить';
      footer.appendChild(cancel);
      footer.appendChild(ok);
      var m = Aurora.modal({
        title: options.title || 'Подтверждение',
        content: content,
        footer: footer,
        onClose: function () { settle(false); }
      });
      cancel.addEventListener('click', function () { settle(false); m.close(); });
      ok.addEventListener('click', function () { settle(true); m.close(); });
    });
  };

  /* ---------- рейтинг ---------- */

  Aurora.rating = function (container, value, options) {
    options = options || {};
    var el = typeof container === 'string' ? document.querySelector(container) : container;
    if (!el) return null;
    var current = Math.max(0, Math.min(5, Number(value) || 0));
    var wrap = document.createElement('div');
    wrap.className = 'aur-rating' + (options.readOnly ? ' aur-rating--readonly' : '');
    wrap.setAttribute('aria-label', 'Оценка: ' + current + ' из 5');
    function render() {
      wrap.innerHTML = '';
      for (var i = 1; i <= 5; i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'aur-rating__star' + (i <= current ? ' is-filled' : '');
        b.setAttribute('aria-label', i + ' из 5');
        b.innerHTML = Aurora.icon('star', 20);
        b.addEventListener('click', function (idx) {
          return function () {
            current = idx;
            wrap.setAttribute('aria-label', 'Оценка: ' + current + ' из 5');
            render();
            if (options.onUpdate) options.onUpdate(current);
          };
        }(i));
        wrap.appendChild(b);
      }
    }
    render();
    el.appendChild(wrap);
    return {
      get: function () { return current; },
      set: function (v) { current = Math.max(0, Math.min(5, Number(v) || 0)); render(); }
    };
  };

  /* ---------- табы ---------- */

  Aurora.tabs = function (container, items) {
    var el = typeof container === 'string' ? document.querySelector(container) : container;
    if (!el || !items || !items.length) return null;
    el.innerHTML = '';
    var bar = document.createElement('div');
    bar.className = 'aur-tabs__bar';
    var body = document.createElement('div');
    body.className = 'aur-tabs__body';
    el.appendChild(bar);
    el.appendChild(body);
    var buttons = [];
    var panes = [];
    items.forEach(function (item, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'aur-tabs__tab';
      btn.textContent = item.title;
      bar.appendChild(btn);
      buttons.push(btn);
      var pane = document.createElement('div');
      pane.className = 'aur-tabs__pane';
      if (typeof item.content === 'string') pane.innerHTML = item.content;
      else if (item.content) pane.appendChild(item.content);
      body.appendChild(pane);
      panes.push(pane);
      btn.addEventListener('click', function () { select(i); });
    });
    function select(idx) {
      buttons.forEach(function (b, i) { b.classList.toggle('is-active', i === idx); });
      panes.forEach(function (p, i) { p.classList.toggle('is-hidden', i !== idx); });
    }
    select(0);
    return { select: select };
  };

  return Aurora;
});
