/* ============================================================
   Aurora UI — v5.5.0-alpha.1: компоненты новой партии
   Drawer, Popover, Context Menu, Tree View, Upload + хуки
   алертов. Единый API — Aurora.v55. Декларативные хуки:
   data-a55-drawer-open / data-a55-drawer-close, data-a55-popover,
   data-a55-menu, data-a55-tree, data-a55-upload,
   data-a55-alert-dismiss, data-a55-autofocus.
   Клавиатурная навигация и ARIA обязательны. Без внешних CDN.
   ============================================================ */
(function (window, document) {
  'use strict';

  var Aurora = window.Aurora = window.Aurora || {};
  var v55 = Aurora.v55 = Aurora.v55 || {};
  v55.version = '5.5.0-alpha.1';

  /* ---------- служебные ---------- */

  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  function focusableIn(container) {
    return Array.prototype.filter.call(container.querySelectorAll(FOCUSABLE), function (el) {
      return el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement;
    });
  }

  function trapTab(e, container) {
    var items = focusableIn(container);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- стек открытых слоёв: menu / popover / drawer ---------- */

  var stack = [];
  var suppressTrigger = null;
  var suppressUntil = 0;

  function top() { return stack.length ? stack[stack.length - 1] : null; }

  function push(type, el, trigger) { stack.push({ type: type, el: el, trigger: trigger || null }); }

  function removeEl(el) {
    for (var i = stack.length - 1; i >= 0; i--) {
      if (stack[i].el === el) return stack.splice(i, 1)[0];
    }
    return null;
  }

  function scrollLock() {
    var need = false;
    for (var i = 0; i < stack.length; i++) {
      if (stack[i].type === 'drawer') need = true;
    }
    document.body.classList.toggle('a55-scroll-lock', need);
  }

  function closeRec(rec) {
    if (rec.type === 'drawer') closeDrawer(rec.el);
    else if (rec.type === 'popover') closePopover(rec.el);
    else closeMenu(rec.el);
  }

  function closeTop() {
    var rec = top();
    if (!rec) return false;
    closeRec(rec);
    return true;
  }

  function closeAll(type) {
    for (var i = stack.length - 1; i >= 0; i--) {
      if (stack[i].type === type) closeRec(stack[i]);
    }
  }

  /* ---------- Drawer ---------- */

  function openDrawer(id, trigger) {
    var root = typeof id === 'string' ? document.getElementById(id) : id;
    if (!root || !root.classList.contains('a55-drawer') || root.classList.contains('is-open')) return root || null;
    root.classList.add('is-open');
    var panel = root.querySelector('.a55-drawer__panel');
    if (panel) {
      if (!panel.getAttribute('role')) panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      var title = panel.querySelector('.a55-drawer__title');
      if (title) {
        if (!title.id) title.id = 'a55-drawer-title-' + Math.random().toString(36).slice(2, 8);
        if (!panel.getAttribute('aria-labelledby')) panel.setAttribute('aria-labelledby', title.id);
      }
    }
    push('drawer', root, trigger && trigger.focus ? trigger : document.activeElement);
    scrollLock();
    if (panel) {
      /* панель не имеет visibility-перехода — фокус встаёт мгновенно; кнопки
         внутри несут transition:all и ~180мс остаются visibility:hidden */
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      panel.focus();
      var target = panel.querySelector('[data-a55-autofocus]') || focusableIn(panel)[0];
      window.setTimeout(function () {
        if (!root.classList.contains('is-open')) return;
        if (document.activeElement !== panel) return;
        if (target) target.focus();
      }, 250);
    }
    return root;
  }

  function closeDrawer(id) {
    var root = typeof id === 'string' ? document.getElementById(id) : id;
    if (!root || !root.classList.contains('a55-drawer')) return root || null;
    var rec = removeEl(root);
    if (!rec && !root.classList.contains('is-open')) return root;
    root.classList.remove('is-open');
    scrollLock();
    if (rec && rec.trigger && typeof rec.trigger.focus === 'function') rec.trigger.focus();
    return root;
  }

  v55.drawer = { open: openDrawer, close: closeDrawer };

  /* ---------- Popover ---------- */

  function positionPopover(pop, trigger) {
    pop.style.visibility = 'hidden';
    var rect = trigger.getBoundingClientRect();
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var topPos = rect.bottom + 8;
    if (topPos + h > window.innerHeight - 8 && rect.top - h - 8 > 8) topPos = rect.top - h - 8;
    var leftPos = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - w - 8));
    pop.style.top = topPos + 'px';
    pop.style.left = leftPos + 'px';
    pop.style.visibility = '';
  }

  function openPopover(trigger) {
    var pop = document.getElementById(trigger.getAttribute('data-a55-popover'));
    if (!pop) return null;
    if (pop.classList.contains('is-open')) { closePopover(pop); return pop; }
    closeAll('popover');
    pop.classList.add('is-open');
    positionPopover(pop, trigger);
    trigger.setAttribute('aria-expanded', 'true');
    push('popover', pop, trigger);
    var f = focusableIn(pop)[0];
    if (f) { f.focus(); }
    else { pop.setAttribute('tabindex', '-1'); pop.focus(); }
    return pop;
  }

  function closePopover(pop) {
    var rec = removeEl(pop);
    pop.classList.remove('is-open');
    if (rec && rec.trigger) rec.trigger.setAttribute('aria-expanded', 'false');
    return pop;
  }

  v55.popover = { open: openPopover, close: closePopover };

  /* ---------- Context Menu ---------- */

  function menuItems(menu) { return Array.prototype.slice.call(menu.querySelectorAll('.a55-menu__item')); }

  function openMenu(anchor, x, y) {
    var menu = document.getElementById(anchor.getAttribute('data-a55-menu'));
    if (!menu) return null;
    closeAll('menu');
    if (!menu.getAttribute('role')) menu.setAttribute('role', 'menu');
    Array.prototype.forEach.call(menu.querySelectorAll('.a55-menu__item'), function (it) {
      if (!it.getAttribute('role')) it.setAttribute('role', 'menuitem');
    });
    menu.classList.add('is-open');
    menu.style.left = '0px';
    menu.style.top = '0px';
    var w = menu.offsetWidth;
    var h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, window.innerHeight - h - 8)) + 'px';
    push('menu', menu, null);
    var items = menuItems(menu);
    if (items[0]) items[0].focus();
    return menu;
  }

  function closeMenu(menu) {
    if (!menu) return null;
    removeEl(menu);
    menu.classList.remove('is-open');
    return menu;
  }

  v55.menu = { open: openMenu, close: closeMenu };

  /* ---------- Tree View ---------- */

  function branchOf(item) {
    if (!item) return null;
    for (var i = 0; i < item.children.length; i++) {
      if (item.children[i].classList && item.children[i].classList.contains('a55-tree__branch')) return item.children[i];
    }
    return null;
  }

  function treeRows(root) {
    return Array.prototype.filter.call(root.querySelectorAll('.a55-tree__row'), function (r) {
      return r.offsetParent !== null;
    });
  }

  function markRoving(root, row) {
    Array.prototype.forEach.call(root.querySelectorAll('.a55-tree__row'), function (r) {
      r.setAttribute('tabindex', r === row ? '0' : '-1');
    });
  }

  function toggleBranch(row, item, branch, force) {
    var collapsed = branch.hasAttribute('hidden');
    var open = typeof force === 'boolean' ? force : collapsed;
    if (open) branch.removeAttribute('hidden');
    else branch.setAttribute('hidden', '');
    row.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function selectRow(row) {
    var root = row.closest('[data-a55-tree]');
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.a55-tree__row'), function (r) {
      r.classList.remove('is-active');
      r.setAttribute('aria-selected', 'false');
    });
    row.classList.add('is-active');
    row.setAttribute('aria-selected', 'true');
    markRoving(root, row);
  }

  function initTree(rootEl) {
    var root = rootEl && rootEl.matches && rootEl.matches('[data-a55-tree]')
      ? rootEl
      : (rootEl ? rootEl.querySelector('[data-a55-tree]') : null);
    if (!root || root.getAttribute('data-a55-ready') === '1') return root;
    root.setAttribute('data-a55-ready', '1');
    if (!root.getAttribute('role')) root.setAttribute('role', 'tree');
    Array.prototype.forEach.call(root.querySelectorAll('.a55-tree__row'), function (row) {
      row.setAttribute('role', 'treeitem');
      row.setAttribute('tabindex', '-1');
      row.setAttribute('aria-selected', 'false');
      var item = row.closest('.a55-tree__item');
      var branch = branchOf(item);
      if (branch) row.setAttribute('aria-expanded', branch.hasAttribute('hidden') ? 'false' : 'true');
      if (!row.querySelector('.a55-tree__caret')) {
        var caret = document.createElement('span');
        caret.className = 'a55-tree__caret a55-tree__caret--leaf';
        caret.setAttribute('aria-hidden', 'true');
        row.insertBefore(caret, row.firstChild);
      }
    });
    var first = root.querySelector('.a55-tree__row');
    if (first) first.setAttribute('tabindex', '0');

    root.addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('.a55-tree__row') : null;
      if (!row) return;
      selectRow(row);
      var item = row.closest('.a55-tree__item');
      var branch = branchOf(item);
      if (branch) toggleBranch(row, item, branch);
    });

    root.addEventListener('keydown', function (e) {
      var row = e.target.closest ? e.target.closest('.a55-tree__row') : null;
      if (!row) return;
      var rows = treeRows(root);
      var idx = rows.indexOf(row);
      var item = row.closest('.a55-tree__item');
      var branch = branchOf(item);
      var parentItem = item && item.parentElement ? item.parentElement.closest('.a55-tree__item') : null;
      var next = null;
      if (e.key === 'ArrowDown') next = rows[idx + 1] || row;
      else if (e.key === 'ArrowUp') next = rows[idx - 1] || row;
      else if (e.key === 'ArrowRight') {
        if (branch && row.getAttribute('aria-expanded') === 'false') {
          toggleBranch(row, item, branch, true);
          next = branch.querySelector('.a55-tree__row');
        } else {
          next = (branch && branch.querySelector('.a55-tree__row')) || row;
        }
      } else if (e.key === 'ArrowLeft') {
        if (branch && row.getAttribute('aria-expanded') === 'true') {
          toggleBranch(row, item, branch, false);
          next = row;
        } else if (parentItem) {
          next = parentItem.querySelector('.a55-tree__row');
        }
      } else if (e.key === 'Home') next = rows[0];
      else if (e.key === 'End') next = rows[rows.length - 1];
      if (next) {
        e.preventDefault();
        markRoving(root, next);
        next.focus();
      }
    });
    return root;
  }

  v55.tree = { init: initTree };

  /* ---------- Upload ---------- */

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' Б';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
    return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
  }

  function initUpload(rootEl) {
    var root = rootEl && rootEl.matches && rootEl.matches('[data-a55-upload]')
      ? rootEl
      : (rootEl ? rootEl.querySelector('[data-a55-upload]') : null);
    if (!root || root.getAttribute('data-a55-ready') === '1') return;
    var input = root.querySelector('input[type="file"]');
    var drop = root.querySelector('.a55-upload__drop');
    var list = root.querySelector('.a55-upload__list');
    var hint = root.querySelector('.a55-upload__hint');
    if (!input || !drop || !list) return;
    root.setAttribute('data-a55-ready', '1');

    var maxSize = parseInt(root.getAttribute('data-max-size') || '0', 10);
    var maxFiles = parseInt(root.getAttribute('data-max-files') || '0', 10);

    function showError(messages) {
      if (!hint) {
        if (Aurora && typeof Aurora.toast === 'function') Aurora.toast(messages.join(' · '), 'warning');
        return;
      }
      hint.textContent = messages.join(' · ');
      hint.hidden = false;
    }

    function clearError() {
      if (hint) { hint.textContent = ''; hint.hidden = true; }
    }

    function addFiles(fileList) {
      var messages = [];
      var files = Array.prototype.slice.call(fileList);
      var current = list.querySelectorAll('.a55-upload__file').length;
      files.forEach(function (file) {
        if (maxFiles && current >= maxFiles) {
          var msgFiles = 'Не больше ' + maxFiles + ' файлов';
          if (messages.indexOf(msgFiles) === -1) messages.push(msgFiles);
          return;
        }
        if (maxSize && file.size > maxSize) {
          messages.push('«' + file.name + '» больше лимита ' + fmtSize(maxSize));
          return;
        }
        current++;
        var row = document.createElement('li');
        row.className = 'a55-upload__file';
        var name = document.createElement('span');
        name.className = 'a55-upload__name';
        name.textContent = file.name;
        var size = document.createElement('span');
        size.className = 'a55-upload__size';
        size.textContent = fmtSize(file.size);
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'a55-upload__remove';
        remove.setAttribute('aria-label', 'Удалить файл ' + file.name);
        remove.textContent = '×';
        remove.addEventListener('click', function () { row.remove(); });
        row.appendChild(name);
        row.appendChild(size);
        row.appendChild(remove);
        list.appendChild(row);
      });
      if (messages.length) showError(messages);
      else clearError();
    }

    drop.addEventListener('click', function () { input.click(); });
    drop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); input.click(); }
    });
    input.addEventListener('change', function () {
      addFiles(input.files);
      input.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-drag'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-drag'); });
    });
    drop.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
    });
  }

  v55.upload = { init: initUpload };

  /* ---------- глобальные обработчики ---------- */

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-a55-drawer-open]') : null;
    if (t) { openDrawer(t.getAttribute('data-a55-drawer-open'), t); return; }
    t = e.target.closest ? e.target.closest('[data-a55-drawer-close]') : null;
    if (t) {
      closeDrawer(t.getAttribute('data-a55-drawer-close') || t.closest('.a55-drawer'));
      return;
    }
    t = e.target.closest ? e.target.closest('.a55-drawer__backdrop') : null;
    if (t) { closeDrawer(t.closest('.a55-drawer')); return; }
    t = e.target.closest ? e.target.closest('[data-a55-popover]') : null;
    if (t) {
      if (!(Date.now() < suppressUntil && suppressTrigger === t)) openPopover(t);
      return;
    }
    t = e.target.closest ? e.target.closest('.a55-menu__item') : null;
    if (t) {
      var menu = t.closest('.a55-menu');
      if (menu) closeMenu(menu);
      return;
    }
    t = e.target.closest ? e.target.closest('[data-a55-alert-dismiss]') : null;
    if (t) {
      var alert = t.closest('.a55-alert');
      if (alert) alert.hidden = true;
    }
  });

  document.addEventListener('contextmenu', function (e) {
    var anchor = e.target.closest ? e.target.closest('[data-a55-menu]') : null;
    if (!anchor) return;
    e.preventDefault();
    openMenu(anchor, e.clientX, e.clientY);
  });

  document.addEventListener('pointerdown', function (e) {
    var rec = top();
    if (!rec) return;
    if (rec.type === 'menu' && !rec.el.contains(e.target)) { closeMenu(rec.el); return; }
    if (rec.type === 'popover' && !rec.el.contains(e.target) && !(rec.trigger && rec.trigger.contains(e.target))) {
      suppressTrigger = rec.trigger;
      suppressUntil = Date.now() + 450;
      closePopover(rec.el);
    }
  });

  document.addEventListener('keydown', function (e) {
    var rec = top();
    if (e.key === 'Escape') {
      if (rec && closeTop()) e.preventDefault();
      return;
    }
    if (!rec) return;
    if (e.key === 'Tab' && rec.type === 'drawer') {
      var panel = rec.el.querySelector('.a55-drawer__panel');
      if (panel) trapTab(e, panel);
      return;
    }
    if (rec.type === 'menu') {
      var items = menuItems(rec.el);
      var idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (items[idx + 1] || items[0]).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (items[idx - 1] || items[items.length - 1]).focus(); }
      else if (e.key === 'Home') { e.preventDefault(); if (items[0]) items[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); if (items.length) items[items.length - 1].focus(); }
    }
  });

  window.addEventListener('resize', function () { closeAll('popover'); closeAll('menu'); });
  window.addEventListener('scroll', function () { closeAll('popover'); closeAll('menu'); }, true);

  /* ---------- инициализация ---------- */

  function init(scope) {
    var root = scope || document;
    Array.prototype.forEach.call(root.querySelectorAll('[data-a55-tree]'), initTree);
    Array.prototype.forEach.call(root.querySelectorAll('[data-a55-upload]'), initUpload);
    Array.prototype.forEach.call(root.querySelectorAll('[data-a55-popover]'), function (trigger) {
      trigger.setAttribute('aria-haspopup', 'true');
      if (!trigger.getAttribute('aria-expanded')) trigger.setAttribute('aria-expanded', 'false');
    });
  }

  v55.init = init;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }
})(window, document);
