/* Aurora UI 4.1 — accessible interaction layer */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var focusable = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  // Theme: explicit preference wins; otherwise follow the OS until user changes it.
  function setTheme(theme, persist) {
    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    if (persist !== false) { try { localStorage.setItem('aurora-theme', theme); } catch (_) {} }
    $$('[data-a-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(theme === 'dark'));
      b.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    });
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem('aurora-theme'); } catch (_) {}
  if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme, false);
  else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) setTheme('dark', false);
  doc.addEventListener('click', function (e) {
    var toggle = e.target.closest('[data-a-theme-toggle]');
    if (toggle) setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  // Modal focus management, focus return and keyboard trap.
  var modalState = new WeakMap();
  function activateModal(m) {
    if (!m || modalState.has(m)) return;
    var previous = doc.activeElement;
    modalState.set(m, previous);
    var items = $$(focusable, m).filter(function (el) { return el.offsetParent !== null; });
    (items[0] || m).focus();
    m.setAttribute('aria-hidden', 'false');
  }
  function deactivateModal(m) {
    if (!m || !modalState.has(m)) return;
    var previous = modalState.get(m); modalState.delete(m);
    m.setAttribute('aria-hidden', 'true');
    if (previous && previous.isConnected && previous.focus) previous.focus();
  }
  var modalObserver = new MutationObserver(function (records) {
    records.forEach(function (r) {
      var m = r.target;
      if (!m.matches || !m.matches('.a-modal')) return;
      if (m.classList.contains('is-open')) activateModal(m); else deactivateModal(m);
    });
  });
  $$('.a-modal').forEach(function (m) {
    m.setAttribute('aria-hidden', m.classList.contains('is-open') ? 'false' : 'true');
    modalObserver.observe(m, { attributes: true, attributeFilter: ['class'] });
    if (m.classList.contains('is-open')) activateModal(m);
  });
  doc.addEventListener('keydown', function (e) {
    var m = $('.a-modal.is-open');
    if (!m || e.key !== 'Tab') return;
    var items = $$(focusable, m).filter(function (el) { return el.offsetParent !== null; });
    if (!items.length) { e.preventDefault(); m.focus(); return; }
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // Tabs: roving tabindex and arrow/Home/End navigation.
  $$('[data-a-tabs]').forEach(function (group) {
    var tabs = $$('.a-tab', group);
    tabs.forEach(function (tab, i) {
      tab.setAttribute('role', 'tab');
      tab.setAttribute('tabindex', tab.classList.contains('is-active') ? '0' : '-1');
      tab.setAttribute('aria-selected', String(tab.classList.contains('is-active')));
      var name = tab.getAttribute('data-tab');
      var panel = $('.a-tab-panel[data-panel="' + CSS.escape(name || '') + '"]', group);
      if (panel) { panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-hidden', String(!tab.classList.contains('is-active'))); }
    });
    group.addEventListener('keydown', function (e) {
      var current = e.target.closest('.a-tab'); if (!current) return;
      var i = tabs.indexOf(current), next = i;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      else return;
      e.preventDefault(); tabs[next].focus(); tabs[next].click();
    });
    group.addEventListener('click', function (e) {
      var active = e.target.closest('.a-tab'); if (!active) return;
      tabs.forEach(function (tab) {
        var selected = tab === active;
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        var panel = $('.a-tab-panel[data-panel="' + CSS.escape(tab.getAttribute('data-tab') || '') + '"]', group);
        if (panel) panel.setAttribute('aria-hidden', String(!selected));
      });
    });
  });

  // Accessible disclosure/accordion primitive.
  $$('[data-a-accordion]').forEach(function (group) {
    $$('[data-a-accordion-trigger]', group).forEach(function (trigger) {
      var panelId = trigger.getAttribute('aria-controls');
      var panel = panelId ? doc.getElementById(panelId) : trigger.nextElementSibling;
      var expanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(expanded));
      if (panel) panel.hidden = !expanded;
      trigger.addEventListener('click', function () {
        var next = trigger.getAttribute('aria-expanded') !== 'true';
        if (group.hasAttribute('data-a-accordion-single') && next) {
          $$('[data-a-accordion-trigger]', group).forEach(function (other) {
            if (other === trigger) return;
            other.setAttribute('aria-expanded', 'false');
            var p = other.getAttribute('aria-controls') ? doc.getElementById(other.getAttribute('aria-controls')) : other.nextElementSibling;
            if (p) p.hidden = true;
          });
        }
        trigger.setAttribute('aria-expanded', String(next)); if (panel) panel.hidden = !next;
      });
    });
  });

  // Copy-to-clipboard controls.
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-a-copy]'); if (!btn) return;
    var value = btn.getAttribute('data-a-copy');
    if (value === 'target') { var target = $(btn.getAttribute('data-a-copy-target')); value = target ? target.value || target.textContent : ''; }
    if (!navigator.clipboard || !navigator.clipboard.writeText) return;
    navigator.clipboard.writeText(value || '').then(function () {
      btn.setAttribute('data-a-copied', 'true');
      if (window.aToast) window.aToast('success', 'Скопировано', 'Текст помещён в буфер обмена.');
      window.setTimeout(function () { btn.removeAttribute('data-a-copied'); }, 1600);
    }).catch(function () { if (window.aToast) window.aToast('warning', 'Не удалось скопировать', 'Проверьте разрешение браузера.'); });
  });

  // Password visibility.
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-a-password-toggle]'); if (!btn) return;
    var input = $(btn.getAttribute('data-a-password-toggle'));
    if (!input) return;
    var visible = input.type === 'password'; input.type = visible ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(visible));
    btn.setAttribute('aria-label', visible ? 'Скрыть пароль' : 'Показать пароль');
  });

  // Command palette: attach to an authored dialog with [data-a-command].
  var command = $('[data-a-command]');
  function openCommand() {
    if (!command) return;
    command.hidden = false; command.setAttribute('aria-hidden', 'false');
    var input = $('input[type="search"],input', command); if (input) input.focus();
  }
  function closeCommand() { if (command) { command.hidden = true; command.setAttribute('aria-hidden', 'true'); } }
  doc.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCommand(); }
    if (e.key === 'Escape') closeCommand();
  });
  doc.addEventListener('click', function (e) {
    if (e.target.closest('[data-a-command-open]')) openCommand();
    if (e.target.closest('[data-a-command-close]')) closeCommand();
  });
  if (command) command.addEventListener('click', function (e) { if (e.target === command) closeCommand(); });

  // Mobile navigation toggle.
  doc.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-a-nav-toggle]'); if (!trigger) return;
    var target = $(trigger.getAttribute('data-a-nav-toggle')); if (!target) return;
    var open = trigger.getAttribute('aria-expanded') !== 'true';
    trigger.setAttribute('aria-expanded', String(open)); target.classList.toggle('is-open', open);
  });

  // Native form validation feedback, no custom validation rules imposed.
  $$('form[data-a-validate]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!form.checkValidity()) { e.preventDefault(); form.classList.add('a-form--invalid'); form.reportValidity(); }
      else form.classList.remove('a-form--invalid');
    });
  });

  // Segmented controls: buttons select matching panels without requiring a framework.
  $$('[data-a-segmented]').forEach(function (group) {
    var buttons = $$('[data-a-segment]', group);
    function activate(button, moveFocus) {
      var value = button.getAttribute('data-a-segment');
      buttons.forEach(function (item) {
        var selected = item === button;
        item.setAttribute('aria-pressed', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      var scope = group.getAttribute('data-a-segment-scope');
      var panels = scope ? $$(scope) : [];
      panels.forEach(function (panel) {
        panel.hidden = panel.getAttribute('data-a-segment-panel') !== value;
      });
      if (moveFocus) button.focus();
    }
    buttons.forEach(function (button, index) {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') === 'true'));
      button.tabIndex = button.getAttribute('aria-pressed') === 'true' ? 0 : -1;
      button.addEventListener('click', function () { activate(button, false); });
      button.addEventListener('keydown', function (e) {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
        e.preventDefault();
        var current = buttons.indexOf(button), next = current;
        if (e.key === 'ArrowLeft') next = (current - 1 + buttons.length) % buttons.length;
        if (e.key === 'ArrowRight') next = (current + 1) % buttons.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = buttons.length - 1;
        activate(buttons[next], true);
      });
    });
    var initial = buttons.find(function (b) { return b.getAttribute('aria-pressed') === 'true'; }) || buttons[0];
    if (initial) activate(initial, false);
  });

  // Lightweight client-side table filtering and sorting for small, already-rendered datasets.
  $$('[data-a-table-filter]').forEach(function (input) {
    var table = $(input.getAttribute('data-a-table-filter'));
    if (!table || !table.tBodies.length) return;
    var rows = Array.prototype.slice.call(table.tBodies[0].rows);
    var countTarget = input.getAttribute('data-a-table-count');
    var count = countTarget ? $(countTarget) : null;
    var emptyTarget = input.getAttribute('data-a-table-empty');
    var empty = emptyTarget ? $(emptyTarget) : null;
    function filterRows() {
      var query = input.value.trim().toLocaleLowerCase();
      var visible = 0;
      rows.forEach(function (row) {
        var match = !query || row.textContent.toLocaleLowerCase().indexOf(query) !== -1;
        row.hidden = !match;
        if (match) visible++;
      });
      if (count) count.textContent = visible + ' из ' + rows.length;
      if (empty) empty.hidden = visible !== 0;
    }
    input.addEventListener('input', filterRows);
    filterRows();
  });
  $$('table[data-a-sortable]').forEach(function (table) {
    var body = table.tBodies[0]; if (!body) return;
    $$('thead [data-a-sort-key]', table).forEach(function (header) {
      var button = header.matches('button') ? header : header.querySelector('button');
      if (!button) return;
      button.classList.add('a-sort-button');
      button.addEventListener('click', function () {
        var key = header.getAttribute('data-a-sort-key');
        var index = Array.prototype.indexOf.call(header.parentElement.children, header);
        var direction = header.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
        var rows = Array.prototype.slice.call(body.rows);
        rows.sort(function (a, b) {
          var av = (a.cells[index] && (a.cells[index].getAttribute('data-sort-value') || a.cells[index].textContent) || '').trim();
          var bv = (b.cells[index] && (b.cells[index].getAttribute('data-sort-value') || b.cells[index].textContent) || '').trim();
          var an = Number(av.replace(/\s/g,'').replace(',','.'));
          var bn = Number(bv.replace(/\s/g,'').replace(',','.'));
          var result = av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)
            ? an - bn : av.localeCompare(bv, undefined, {numeric:true,sensitivity:'base'});
          return direction === 'ascending' ? result : -result;
        });
        rows.forEach(function (row) { body.appendChild(row); });
        $$('thead [data-a-sort-key]', table).forEach(function (h) { h.setAttribute('aria-sort', h === header ? direction : 'none'); });
      });
    });
  });

  // Expose a tiny documented API without leaking private helpers.
  window.Aurora = window.Aurora || {};
  window.Aurora.version = '4.8.0';
  window.Aurora.setTheme = setTheme;
  window.Aurora.toast = function (message, type) { if (window.aToast) window.aToast(type || 'info', 'Aurora UI', message); };
})();
