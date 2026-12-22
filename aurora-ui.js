(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* Флаг наличия JS: [data-reveal] скрыт только когда JS работает */
  document.documentElement.classList.add('a-js');

  /* ---------- Тосты ---------- */
  var toastIcons = { success: 'i-check', danger: 'i-xc', warning: 'i-warn', info: 'i-info' };
  function aToast(type, title, text) {
    var wrap = $('.a-toasts');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'a-toast a-toast--' + (toastIcons[type] ? type : 'info');
    el.innerHTML =
      '<span class="a-toast__icon"><svg class="a-icon"><use href="#' + (toastIcons[type] || 'i-info') + '"/></svg></span>' +
      '<div class="a-toast__content"><div class="a-toast__title"></div><div class="a-toast__text"></div></div>' +
      '<button class="a-toast__close" aria-label="Закрыть"><svg class="a-icon a-icon--sm"><use href="#i-x"/></svg></button>';
    el.querySelector('.a-toast__title').textContent = title || '';
    el.querySelector('.a-toast__text').textContent = text || '';
    wrap.appendChild(el);
    var killed = false;
    function kill() {
      if (killed) return;
      killed = true;
      el.classList.add('is-leaving');
      setTimeout(function () { el.remove(); }, 220);
    }
    el.querySelector('.a-toast__close').addEventListener('click', kill);
    setTimeout(kill, 4200);
  }
  window.aToast = aToast;
  $$('[data-a-toast]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      aToast(btn.getAttribute('data-a-toast'), btn.getAttribute('data-a-toast-title') || '', btn.getAttribute('data-a-toast-text') || '');
    });
  });

  /* ---------- Модальные окна ---------- */
  function openModal(sel) {
    var m = $(sel);
    if (!m) return;
    m.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(m) {
    m.classList.remove('is-open');
    if (!$('.a-modal.is-open')) document.body.style.overflow = '';
  }
  $$('[data-a-modal-open]').forEach(function (btn) {
    btn.addEventListener('click', function () { openModal(btn.getAttribute('data-a-modal-open')); });
  });
  $$('.a-modal').forEach(function (m) {
    $$('[data-a-modal-close]', m).forEach(function (x) {
      x.addEventListener('click', function () { closeModal(m); });
    });
  });

  /* ---------- Выпадающие меню ---------- */
  function closeDropdowns() {
    $$('.a-dropdown.is-open').forEach(function (d) { d.classList.remove('is-open'); });
  }
  $$('.a-dropdown > button, .a-dropdown > .a-btn').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var d = btn.closest('.a-dropdown');
      var wasOpen = d.classList.contains('is-open');
      closeDropdowns();
      if (!wasOpen) d.classList.add('is-open');
    });
  });
  document.addEventListener('click', closeDropdowns);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeDropdowns();
    $$('.a-modal.is-open').forEach(closeModal);
  });

  /* ---------- Вкладки ---------- */
  $$('[data-a-tabs]').forEach(function (group) {
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('.a-tab');
      if (!btn) return;
      $$('.a-tab', group).forEach(function (t) { t.classList.toggle('is-active', t === btn); });
      var name = btn.getAttribute('data-tab');
      $$('.a-tab-panel', group).forEach(function (p) {
        p.classList.toggle('is-active', p.getAttribute('data-panel') === name);
      });
    });
  });
  /* Сегментный переключатель (День / Неделя / Месяц) */
  var pillTexts = {
    day: 'За день: 1 780 визитов, конверсия 3,9% — пик приходится на утренние часы.',
    week: 'За неделю: 12 480 визитов, конверсия 4,7% — лучший показатель за квартал.',
    month: 'За месяц: 51 340 визитов, конверсия 4,4% — рост на 8% к октябрю.'
  };
  var pillOut = $('#pillOutput');
  $$('[data-a-tabs-pill]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      $$('[data-a-tabs-pill]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      if (pillOut) pillOut.textContent = pillTexts[btn.getAttribute('data-a-tabs-pill')] || '';
    });
  });

  /* ---------- Слайдер ---------- */
  $$('.a-range').forEach(function (r) {
    var setFill = function () { r.style.setProperty('--a-fill', r.value + '%'); };
    r.addEventListener('input', function () {
      setFill();
      var out = r.getAttribute('data-output');
      if (out) { var o = $(out); if (o) o.textContent = r.value + '%'; }
    });
    setFill();
  });

  /* ---------- Чекбокс «выбраны все» (интермедиат) ---------- */
  var indet = $('#f-indet');
  if (indet) indet.indeterminate = true;

  /* ---------- Чипы: удаление ---------- */
  $$('.a-chip__remove').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var chip = btn.closest('.a-chip');
      if (chip) chip.remove();
    });
  });

  /* ---------- Алерты: закрытие ---------- */
  $$('.a-alert__close').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var alert = btn.closest('.a-alert');
      if (alert) alert.remove();
    });
  });

  /* ---------- Пагинация ---------- */
  $$('.a-pagination').forEach(function (pag) {
    pag.addEventListener('click', function (e) {
      var page = e.target.closest('.a-page');
      if (!page || page.classList.contains('is-disabled') || page.disabled) return;
      $$('.a-page', pag).forEach(function (p) { p.classList.toggle('is-active', p === page); });
    });
  });

  /* ---------- Scrollspy для бокового меню ---------- */
  var links = $$('.a-side-link');
  var byId = {};
  links.forEach(function (l) { byId[l.getAttribute('href').slice(1)] = l; });
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          links.forEach(function (l) { l.classList.remove('is-active'); });
          byId[en.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-25% 0px -65% 0px' });
    $$('.a-section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Избранное (товары и отели) ---------- */
  $$('.a-fav').forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.classList.toggle('is-active');
      var on = btn.classList.contains('is-active');
      if (typeof aToast === 'function' && btn.closest('.a-hotel')) {
        aToast(on ? 'success' : 'info', on ? 'Добавлено в избранное' : 'Убрано из избранного', 'Отель сохранён в вашем списке поездок.');
      }
    });
  });

  /* ---------- Счётчик количества ---------- */
  $$('.a-qty').forEach(function (q) {
    var val = q.querySelector('.a-qty__val');
    if (!val) return;
    q.querySelectorAll('.a-qty__btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = parseInt(val.textContent, 10) || 1;
        v = btn.hasAttribute('data-qty-minus') ? v - 1 : v + 1;
        if (v < 1) v = 1;
        val.textContent = v;
      });
    });
  });

  /* ---------- Чат ---------- */
  var chatLog = $('#chatLog'), chatInput = $('#chatInput'), chatSend = $('#chatSend');
  function chatSendMsg() {
    if (!chatLog || !chatInput || !chatInput.value.trim()) return;
    var text = chatInput.value.trim();
    var row = document.createElement('div');
    row.className = 'a-chat__row a-chat__row--me';
    row.innerHTML =
      '<span class="a-avatar a-avatar--sm a-avatar--blue">АК</span>' +
      '<div class="a-chat__bubble"></div>';
    row.querySelector('.a-chat__bubble').textContent = text;
    chatLog.appendChild(row);
    chatInput.value = '';
    setTimeout(function () {
      var reply = document.createElement('div');
      reply.className = 'a-chat__row';
      reply.innerHTML =
        '<span class="a-avatar a-avatar--sm a-avatar--grad">AU</span>' +
        '<div class="a-chat__bubble">Принято! Менеджер ответит в течение пары минут.<span class="a-chat__time">сейчас</span></div>';
      chatLog.appendChild(reply);
    }, 900);
  }
  if (chatSend) chatSend.addEventListener('click', chatSendMsg);
  if (chatInput) chatInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') chatSendMsg();
  });

  /* ---------- Появление при прокрутке (data-reveal) ---------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && revealEls.length) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-revealed');
          ro.unobserve(en.target);
        }
      });
    }, { threshold: .12 });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
  }

  /* ---------- Повтор анимаций (data-anim-replay) ---------- */
  $$('[data-anim-replay]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = btn.closest('[data-anim-box]');
      if (!box) return;
      var cls = null;
      box.classList.forEach(function (c) {
        if (c.indexOf('a-anim-') === 0 && c.indexOf('a-anim-delay') !== 0) cls = c;
      });
      if (!cls) return;
      box.classList.remove(cls);
      void box.offsetWidth;
      box.classList.add(cls);
    });
  });

  /* ---------- Интерактивный рейтинг (a-rate-input) ---------- */
  $$('.a-rate-input').forEach(function (ri) {
    var stars = $$('.a-rate-input__star', ri);
    var out = ri.querySelector('.a-rate-input__value');
    var val = parseInt(ri.getAttribute('data-rate-value') || '0', 10);
    function paint(n) {
      stars.forEach(function (s, i) { s.classList.toggle('is-on', i < n); });
    }
    function show() { if (out) out.textContent = val ? (val + ' / 5') : '—'; }
    paint(val); show();
    stars.forEach(function (s, i) {
      s.addEventListener('mouseenter', function () { paint(i + 1); });
      s.addEventListener('click', function () {
        val = i + 1;
        ri.setAttribute('data-rate-value', String(val));
        paint(val); show();
      });
    });
    ri.addEventListener('mouseleave', function () { paint(val); });
  });
})();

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


/* Aurora UI 4.4 — nested page builder, responsive styles, history and project export. */
(function () {
  'use strict';
  var root=document.querySelector('[data-a42-builder]'); if(!root)return;
  var canvas=root.querySelector('[data-a42-canvas]'), empty=root.querySelector('[data-a42-empty]');
  var color=root.querySelector('[data-a42-color]'), radius=root.querySelector('[data-a42-radius]'), radiusValue=root.querySelector('[data-a42-radius-value]'), surface=root.querySelector('[data-a42-surface]');
  var viewport='desktop', nodes=[], selected=null, sequence=0, history=[], historyIndex=-1, restoring=false, styleClipboard=null;
  var content={form:{label:'Форма',title:'Форма обратной связи',text:'Имя,Email'},repeat:{label:'Динамический список',title:'Список записей',text:'items'},table:{label:'Динамическая таблица',title:'Таблица данных',text:'items'},tabs:{label:'Вкладки',title:'Информация',text:'Обзор|Детали|Отзывы'},modal:{label:'Модальное окно',title:'Подробнее',text:'Окно с дополнительной информацией'},image:{label:'Изображение',title:'',text:''},svg:{label:'SVG',title:'',text:''},heading:{label:'Заголовок',title:'Ваш новый интерфейс',text:'Заголовок секции'},text:{label:'Описание',title:'',text:'Добавьте краткое описание вашего продукта или сервиса.'},button:{label:'Кнопка',title:'',text:'Начать работу'},card:{label:'Карточка',title:'Новая возможность',text:'Опишите преимущество или ключевую функцию вашего продукта.'},stats:{label:'Метрики',title:'Ключевые показатели',text:'24|48|98%'}};
  var layouts={section:{label:'Секция',children:true},container:{label:'Контейнер',children:true},columns:{label:'Колонки',children:true},grid:{label:'Сетка',children:true}};
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);});}
  function id(){sequence++;return 'node-'+sequence;}
  function make(type){var n={id:id(),type:type,title:content[type]?content[type].title:'',text:content[type]?content[type].text:'',style:{desktop:{},tablet:{},mobile:{}}};if(layouts[type]){n.children=[];if(type==='columns'){n.children=[make('container'),make('container')];}if(type==='grid'){n.children=[make('card'),make('card'),make('card')];}}return n;}
  function find(list,key,parent){for(var i=0;i<list.length;i++){if(list[i].id===key)return{node:list[i],list:list,index:i,parent:parent||null};if(list[i].children){var r=find(list[i].children,key,list[i]);if(r)return r;}}return null;}
  function contains(node,key){if(node.id===key)return true;return !!(node.children&&node.children.some(function(c){return contains(c,key);}));}
  function snapshot(){return JSON.stringify({nodes:nodes,selected:selected,theme:{primary:color.value,radius:Number(radius.value),surface:surface.value},viewport:viewport});}
  function commit(){if(restoring)return;var s=snapshot();if(history[historyIndex]===s)return;history=history.slice(0,historyIndex+1);history.push(s);if(history.length>80)history.shift();historyIndex=history.length-1;updateHistoryButtons();}
  function restore(s){restoring=true;var d=JSON.parse(s);nodes=d.nodes||[];selected=d.selected||null;color.value=d.theme.primary;radius.value=d.theme.radius;surface.value=d.theme.surface;viewport=d.viewport||'desktop';root.querySelector('.a42-color-control code').textContent=color.value.toUpperCase();radiusValue.textContent=radius.value+' px';setViewport();render();restoring=false;updateHistoryButtons();}
  function undo(){if(historyIndex>0){historyIndex--;restore(history[historyIndex]);}}
  function redo(){if(historyIndex<history.length-1){historyIndex++;restore(history[historyIndex]);}}
  function updateHistoryButtons(){var u=root.querySelector('[data-a44-undo]'),r=root.querySelector('[data-a44-redo]');if(u)u.disabled=historyIndex<=0;if(r)r.disabled=historyIndex>=history.length-1;}
  function add(type,target){var n=make(type),t=target?find(nodes,target):(selected?find(nodes,selected):null);if(t&&t.node.children)t.node.children.push(n);else nodes.push(n);selected=n.id;commit();render();}
  function remove(key){var f=find(nodes,key);if(!f)return;f.list.splice(f.index,1);if(selected===key)selected=null;commit();render();}
  function nodeBody(n,exportMode){var b='';if(n.type==='heading')b='<h2 '+(exportMode?'':'data-a44-edit="title"')+'>'+esc(n.title||'Заголовок')+'</h2>';
    if(n.type==='text')b='<p '+(exportMode?'':'data-a44-edit="text"')+'>'+esc(n.text)+'</p>';
    if(n.type==='button'){var act=n.action||{};var href=act.type==='url'&&/^https?:\/\//i.test(act.value||'')?act.value:'#';b='<a class="aurora-button" href="'+esc(href)+'" '+(exportMode?'':'data-a44-edit="text"')+' data-aurora-action="'+esc(act.type||'none')+'" data-aurora-value="'+esc(act.value||'')+'" data-aurora-target="'+esc(act.target||'')+'">'+esc(n.text)+'</a>';}
    if(n.type==='card')b='<article class="aurora-card"><h3 '+(exportMode?'':'data-a44-edit="title"')+'>'+esc(n.title)+'</h3><p '+(exportMode?'':'data-a44-edit="text"')+'>'+esc(n.text)+'</p></article>';
    if(n.type==='stats'){var a=(n.text||'24|48|98%').split('|');b='<div class="aurora-stats">'+a.slice(0,3).map(function(v,i){return '<div><b>'+esc(v)+'</b><span>'+['Проекты','Команда','Результат'][i]+'</span></div>';}).join('')+'</div>'; }
    if(n.type==='image'&&n.src)b='<img class="aurora-image" src="'+esc(n.src)+'" alt="'+esc(n.alt||'')+'" style="max-width:100%;height:auto">';
    if(n.type==='svg'&&n.svg)b='<div class="aurora-svg">'+safeSvg(n.svg)+'</div>';
    if(n.type==='form'){var fields=Array.isArray(n.schema&&n.schema.fields)?n.schema.fields:[];b='<form class="aurora-form" data-aurora-form data-aurora-collection="'+esc(n.schema&&n.schema.collection||'')+'"><h3>'+esc(n.title||'Форма')+'</h3>'+fields.slice(0,12).map(function(f){var t=['text','email','tel','number','date'].includes(f.type)?f.type:'text';return '<label>'+esc(f.label||f.name)+'<input name="'+esc(f.name)+'" type="'+t+'" '+(f.required?'required':'')+'></label>';}).join('')+'<button type="submit" class="aurora-button">'+esc(n.schema&&n.schema.submitLabel||'Отправить')+'</button></form>'; }
    if(n.type==='repeat'){b='<div class="aurora-repeat"><h3>'+esc(n.title||'Список')+'</h3><p>Источник данных: <code>'+esc(n.schema&&n.schema.source||n.text||'items')+'</code></p><div class="aurora-repeat-items"><article>Пример записи</article></div></div>'; }
    if(n.type==='table'){b='<div class="aurora-dynamic-table"><h3>'+esc(n.title||'Таблица')+'</h3><p>Источник данных: <code>'+esc(n.schema&&n.schema.source||n.text||'items')+'</code></p><table><thead><tr>'+((n.schema&&n.schema.columns)||['Название','Значение']).slice(0,8).map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr></thead><tbody><tr><td colspan="8">Предпросмотр данных доступен при подключении источника</td></tr></tbody></table></div>'; }
    if(n.type==='tabs'){var labels=(n.text||'Обзор|Детали').split('|').slice(0,6);b='<div class="aurora-tabs"><div role="tablist">'+labels.map(function(x,i){return '<button type="button" role="tab" aria-selected="'+(i===0?'true':'false')+'" data-aurora-tab="'+i+'">'+esc(x)+'</button>';}).join('')+'</div>'+labels.map(function(x,i){return '<div role="tabpanel" data-aurora-tab-panel="'+i+'" '+(i===0?'':'hidden')+'><b>'+esc(x)+'</b><p>'+esc(i===0?(n.title||'Содержимое вкладки'):'Добавьте содержимое для вкладки «'+x+'» в настройках компонента.')+'</p></div>';}).join('')+'</div>'; }
    if(n.type==='modal'){b='<div class="aurora-modal-demo"><button type="button" class="aurora-button" data-aurora-modal-open>Открыть окно</button><dialog><h3>'+esc(n.title||'Подробнее')+'</h3><p>'+esc(n.text||'Дополнительная информация')+'</p><button type="button" data-aurora-modal-close>Закрыть</button></dialog></div>'; }
    if(n.children){b=n.children.map(function(c){return renderNode(c,exportMode);}).join('');}
    return b;
  }
  function styleString(n,device){var s=(n.style&&n.style[device])||{},out=[];if(s.width)out.push('width:'+s.width);if(s.maxWidth)out.push('max-width:'+s.maxWidth);if(s.padding!=null&&s.padding!=='')out.push('padding:'+Number(s.padding)+'px');if(s.gap!=null&&s.gap!=='')out.push('gap:'+Number(s.gap)+'px');if(s.align)out.push('text-align:'+s.align);if(s.fontSize)out.push('font-size:'+s.fontSize+'px');if(s.fontWeight)out.push('font-weight:'+s.fontWeight);if(s.lineHeight)out.push('line-height:'+s.lineHeight);if(s.letterSpacing)out.push('letter-spacing:'+s.letterSpacing+'px');if(s.color)out.push('color:'+s.color);if(s.background)out.push('background-color:'+s.background);if(s.borderRadius)out.push('border-radius:'+s.borderRadius+'px');if(s.position==='absolute'){out.push('position:absolute');out.push('left:'+(Number(s.offsetX)||0)+'px');out.push('top:'+(Number(s.offsetY)||0)+'px');}return out.join(';');}
  function renderNode(n,exportMode){var cls='aurora-node aurora-'+n.type;var style=styleString(n,exportMode?'desktop':viewport);if(exportMode){var tag=n.type==='section'?'section':'div';return '<'+tag+' class="'+cls+' aurora-node-'+esc(n.id)+'" style="'+esc(style)+'">'+nodeBody(n,true)+'</'+tag+'>';}
    var inner=nodeBody(n,false);var wrapper='<div class="a44-node a44-node--'+n.type+(selected===n.id?' is-selected':'')+'" data-a44-node="'+esc(n.id)+'" data-a44-type="'+n.type+'" draggable="true" style="'+esc(styleString(n,viewport))+'">'+(n.children?'<div class="a44-node-label">'+layouts[n.type].label+'</div>':'')+inner+'<button type="button" class="a42-block-remove" data-a44-remove="'+esc(n.id)+'" aria-label="Удалить элемент">×</button></div>';return wrapper;}
  function render(){canvas.innerHTML=nodes.length?nodes.map(function(n){return renderNode(n,false);}).join(''):'';if(!nodes.length&&empty)canvas.appendChild(empty);canvas.style.setProperty('--a42-primary',color.value);canvas.style.setProperty('--a42-radius',radius.value+'px');canvas.style.background=surface.value==='dark'?'#182238':surface.value==='soft'?'#f5f7fc':'#fff';canvas.setAttribute('data-a43-viewport',viewport);canvas.querySelectorAll('[data-a44-node]').forEach(function(el){var key=el.getAttribute('data-a44-node'),record=find(nodes,key);if(!record)return;var n=record.node;el.querySelectorAll('[data-a44-edit]').forEach(function(edit){if(edit.closest('[data-a44-node]')!==el)return;edit.contentEditable='true';edit.spellcheck=true;edit.addEventListener('focus',function(){selected=key;canvas.querySelectorAll('[data-a44-node]').forEach(function(x){x.classList.toggle('is-selected',x.getAttribute('data-a44-node')===key);});renderInspector();});edit.addEventListener('input',function(){n[edit.getAttribute('data-a44-edit')]=edit.textContent;});edit.addEventListener('blur',commit);edit.addEventListener('keydown',function(e){if(e.key==='Enter'&&n.type==='heading')e.preventDefault();});});});renderInspector();}
  function layerRows(list,depth){return list.map(function(n){var label=(layouts[n.type]||content[n.type]||{label:n.type}).label;return '<button type="button" class="a45-layer'+(selected===n.id?' is-active':'')+'" data-a45-select="'+esc(n.id)+'" style="--a45-depth:'+Math.min(depth,8)+'"><span>'+esc(label)+'</span><small>'+esc(n.title||n.text||n.id).slice(0,28)+'</small></button>'+(n.children?layerRows(n.children,depth+1):'');}).join('');}
  function renderInspector(){var panel=root.querySelector('[data-a44-inspector]');if(!panel)return;var f=selected?find(nodes,selected):null;var layers='<div class="a45-layer-panel"><b>Слои страницы</b><div class="a45-layer-list">'+(nodes.length?layerRows(nodes,0):'<small>Пока нет элементов</small>')+'</div></div>';if(!f){panel.innerHTML=layers+'<p>Выберите слой или элемент на холсте.</p>';return;}var n=f.node,s=(n.style&&n.style[viewport])||{};panel.innerHTML=layers+'<div class="a45-selected-head"><b>'+esc((layouts[n.type]||content[n.type]||{label:n.type}).label)+'</b><div><button type="button" data-a45-duplicate>Дублировать</button><button type="button" data-a45-copy-style>Копировать стиль</button><button type="button" data-a45-paste-style>Вставить стиль</button></div></div>'+
      (n.type==='button'?'<div class="a49-action-editor"><b>Действие кнопки</b><label>Сценарий<select data-a49-action-type><option value="none">Без действия</option><option value="url">Открыть URL</option><option value="toast">Уведомление</option><option value="scroll">Прокрутка к элементу</option><option value="navigate">Перейти на страницу проекта</option><option value="state-set">Изменить состояние</option><option value="modal-open">Открыть модальное окно</option><option value="api-get">GET API</option><option value="api-post">POST API</option></select></label><label>Значение / URL<input data-a49-action-value maxlength=1000></label><label>Ключ состояния / ID цели<input data-a49-action-target maxlength=100></label></div>':'')+ 
      '<label>Ширина<select data-a44-field="width"><option value="">Авто</option><option value="100%">100%</option><option value="50%">50%</option><option value="75%">75%</option></select></label><label>Макс. ширина<input data-a44-field="maxWidth" type="text" placeholder="например 1100px" value="'+esc(s.maxWidth||'')+'"></label><label>Внутренний отступ, px<input data-a44-field="padding" type="number" min="0" max="240" value="'+esc(s.padding==null?'':s.padding)+'"></label><label>Расстояние, px<input data-a44-field="gap" type="number" min="0" max="160" value="'+esc(s.gap==null?'':s.gap)+'"></label><label>Выравнивание<select data-a44-field="align"><option value="">По умолчанию</option><option value="left">Слева</option><option value="center">По центру</option><option value="right">Справа</option></select></label>'+ 
      '<div class="a45-section-title">Типографика и оформление</div><label>Размер шрифта, px<input type="number" min="8" max="120" data-a45-style="fontSize" value="'+esc(s.fontSize||'')+'"></label><label>Насыщенность<select data-a45-style="fontWeight"><option value="">По умолчанию</option><option value="400">Обычная</option><option value="500">Средняя</option><option value="600">Полужирная</option><option value="700">Жирная</option><option value="800">Очень жирная</option></select></label><label>Межстрочный интервал<input type="number" min="0.8" max="3" step="0.1" data-a45-style="lineHeight" value="'+esc(s.lineHeight||'')+'"></label><label>Межбуквенный интервал, px<input type="number" min="-3" max="20" step="0.1" data-a45-style="letterSpacing" value="'+esc(s.letterSpacing||'')+'"></label><label>Цвет текста<input type="color" data-a45-color="color" value="'+(s.color||'#17233b')+'"></label><label>Цвет фона<input type="color" data-a45-color="background" value="'+(s.background||'#ffffff')+'"></label><label>Скругление, px<input type="number" min="0" max="100" data-a45-style="borderRadius" value="'+esc(s.borderRadius||'')+'"></label>'+ 
      '<div class="a45-section-title">Позиционирование</div><label>Режим<select data-a45-style="position"><option value="">Обычный поток</option><option value="absolute">Свободное позиционирование</option></select></label><div class="a45-two-col"><label>X, px<input type="number" data-a45-style="offsetX" value="'+esc(s.offsetX||0)+'"></label><label>Y, px<input type="number" data-a45-style="offsetY" value="'+esc(s.offsetY||0)+'"></label></div>'+
      (n.type==='image'?'<label>Alt-текст<input data-a45-node-field="alt" value="'+esc(n.alt||'')+'"></label><label>Изображение<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-a45-image></label>':'')+
      (n.type==='svg'?'<label>SVG-разметка<textarea data-a45-svg rows="6">'+esc(n.svg||'')+'</textarea></label><small>Разрешены только встроенные SVG-элементы; скрипты и внешние ресурсы удаляются.</small>':'')+
      '<button type="button" class="a45-save-reusable" data-a45-save-reusable>Сохранить как повторно используемый блок</button><div class="a45-reusable" data-a45-reusable></div><small>Параметры применяются к режиму '+viewport.toUpperCase()+'.</small>';
    var actionType=panel.querySelector('[data-a49-action-type]'),actionValue=panel.querySelector('[data-a49-action-value]'),actionTarget=panel.querySelector('[data-a49-action-target]');if(actionType)actionType.value=n.action&&n.action.type||'none';if(actionValue)actionValue.value=n.action&&n.action.value||'';if(actionTarget)actionTarget.value=n.action&&n.action.target||'';panel.querySelector('[data-a44-field="width"]').value=s.width||'';panel.querySelector('[data-a44-field="align"]').value=s.align||'';var weight=panel.querySelector('[data-a45-style="fontWeight"]');if(weight)weight.value=s.fontWeight||'';
    panel.querySelectorAll('[data-a44-field]').forEach(function(input){input.addEventListener('change',function(){var device=n.style[viewport]||(n.style[viewport]={}),key=input.getAttribute('data-a44-field');device[key]=input.value;if(key==='padding'||key==='gap')device[key]=input.value===''?'':Math.max(0,Math.min(key==='padding'?240:160,Number(input.value)||0));if(key==='maxWidth'&&!/^(auto|\d+(px|%|rem|vw))?$/.test(input.value.trim())){input.value='';device[key]='';}commit();render();});});
    panel.querySelectorAll('[data-a45-style]').forEach(function(input){input.addEventListener('change',function(){var key=input.getAttribute('data-a45-style'),device=n.style[viewport]||(n.style[viewport]={}),v=input.value;if(['fontSize','borderRadius','offsetX','offsetY'].includes(key))v=Math.max(key==='fontSize'?8:0,Math.min(key==='fontSize'?120:key==='borderRadius'?100:5000,Number(v)||0));if(key==='lineHeight')v=Math.max(.8,Math.min(3,Number(v)||1.5));if(key==='letterSpacing')v=Math.max(-3,Math.min(20,Number(v)||0));if(v===''||v===undefined)delete device[key];else device[key]=v;commit();render();});});
    panel.querySelectorAll('[data-a45-color]').forEach(function(input){input.addEventListener('change',function(){(n.style[viewport]||(n.style[viewport]={}))[input.getAttribute('data-a45-color')]=input.value;commit();render();});});
    panel.querySelectorAll('[data-a45-node-field]').forEach(function(input){input.addEventListener('change',function(){n[input.getAttribute('data-a45-node-field')]=input.value;commit();render();});});
    var svg=panel.querySelector('[data-a45-svg]');if(svg)svg.addEventListener('change',function(){n.svg=safeSvg(svg.value);commit();render();});
    var imageInput=panel.querySelector('[data-a45-image]');if(imageInput)imageInput.addEventListener('change',function(){var file=imageInput.files&&imageInput.files[0];if(!file)return;if(file.size>5000000){say('Изображение больше 5 МБ');return;}var reader=new FileReader();reader.onload=function(){n.src=String(reader.result);commit();render();say('Изображение встроено в проект');};reader.readAsDataURL(file);});
    var reusable=panel.querySelector('[data-a45-reusable]');if(reusable){var saved=readReusable();reusable.innerHTML=saved.map(function(x,i){return '<button type="button" data-a45-insert-reusable="'+i+'">'+esc(x.name)+'</button>';}).join('')||'<small>Сохранённых блоков пока нет.</small>';}
  }
  function safeSvg(value){var raw=String(value||'').slice(0,50000);if(!/^\s*<svg[\s>]/i.test(raw))return '';if(typeof DOMParser==='undefined'||typeof XMLSerializer==='undefined')return raw.replace(/<script[\s\S]*?<\/script\s*>/gi,'').replace(/<foreignObject[\s\S]*?<\/foreignObject\s*>/gi,'').replace(/\s(on\w+)\s*=\s*(\"[^\"]*\"|'[^']*'|[^\s>]+)/gi,'').replace(/\s(style|href|xlink:href)\s*=\s*(\"[^\"]*\"|'[^']*')/gi,'');try{var doc=new DOMParser().parseFromString(raw,'image/svg+xml'),rootSvg=doc.documentElement;if(!rootSvg||rootSvg.localName!=='svg'||doc.querySelector('parsererror'))return '';var allowed={svg:1,g:1,path:1,circle:1,rect:1,line:1,polyline:1,polygon:1,ellipse:1,text:1,tspan:1,defs:1,linearGradient:1,radialGradient:1,stop:1,clipPath:1,mask:1,symbol:1,use:1};var attrs=('xmlns viewBox width height x y x1 y1 x2 y2 d fill fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray opacity fill-opacity stroke-opacity transform points cx cy r rx ry id offset stop-color stop-opacity gradientUnits gradientTransform clip-path mask preserveAspectRatio font-size font-family font-weight text-anchor').split(' ');function clean(el){Array.from(el.children).forEach(function(child){if(!allowed[child.localName]){child.remove();return;}clean(child);});Array.from(el.attributes).forEach(function(a){var k=a.name;if(attrs.indexOf(k)<0&&k!=='href'){el.removeAttribute(k);return;}var v=a.value;if(k==='href'&&!/^#[a-zA-Z0-9_-]+$/.test(v)){el.removeAttribute(k);return;}if(/url\(|javascript:|https?:|data:/i.test(v)&&k!=='fill'&&k!=='stroke'){el.removeAttribute(k);return;}if((k==='fill'||k==='stroke')&&/url\(/i.test(v)&&!/^url\(#[a-zA-Z0-9_-]+\)$/.test(v)){el.removeAttribute(k);}});}clean(rootSvg);return new XMLSerializer().serializeToString(rootSvg);}catch(e){return '';}}
  function readReusable(){try{return JSON.parse(localStorage.getItem('aurora-reusable-v45')||'[]').slice(0,30);}catch(e){return[];}}
  function cloneNode(n){var c=JSON.parse(JSON.stringify(n));function rekey(x){x.id=id();(x.children||[]).forEach(rekey);}rekey(c);return c;}
  function duplicateSelected(){var f=selected&&find(nodes,selected);if(!f)return;var c=cloneNode(f.node);f.list.splice(f.index+1,0,c);selected=c.id;commit();render();}
  function saveReusable(){var f=selected&&find(nodes,selected);if(!f)return;var list=readReusable();if(list.length>=20)list.shift();var entry={name:(f.node.title||f.node.text||f.node.type).slice(0,40),node:f.node};if(JSON.stringify(entry).length>750000){say('Блок слишком велик для локальной библиотеки');return;}list.push(entry);try{localStorage.setItem('aurora-reusable-v45',JSON.stringify(list));renderInspector();say('Блок добавлен в библиотеку повторного использования');}catch(e){say('Недостаточно места в локальном хранилище');}}
  function setViewport(){root.querySelectorAll('[data-a43-viewport]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-a43-viewport')===viewport));});canvas.setAttribute('data-a43-viewport',viewport);var label=root.querySelector('.a42-workspace-bar small');if(label)label.textContent=viewport.charAt(0).toUpperCase()+viewport.slice(1)+' · '+({desktop:'1280',tablet:'760',mobile:'390'}[viewport])+' px';}
  function download(name,data,mime){var blob=new Blob([data],{type:mime+';charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
  function getConfig(){return{version:'4.6.0',theme:{primary:color.value,radius:Number(radius.value),surface:surface.value},viewport:viewport,components:nodes};}
  function validate(config){if(!config||typeof config!=='object'||!Array.isArray(config.components)||config.components.length>500||!config.theme)throw new Error('Некорректный проект');var count=0;function clean(list,depth){if(depth>12)throw new Error('Слишком глубокая вложенность');return list.map(function(n){if(++count>1000||!n||!['section','container','columns','grid','heading','text','button','card','stats','image','svg','form','repeat','table','tabs','modal'].includes(n.type))throw new Error('Неизвестный компонент');var rawId=String(n.id||id()),safeId=/^[a-zA-Z0-9_-]{1,80}$/.test(rawId)?rawId:id();var x={id:safeId,type:n.type,title:String(n.title||'').slice(0,5000),text:String(n.text||'').slice(0,10000),alt:String(n.alt||'').slice(0,300),src:String(n.src||'').length<=7000000&&/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(String(n.src||''))?String(n.src):'',svg:safeSvg(n.svg||''),schema:(function(){var q=n.schema&&typeof n.schema==='object'?n.schema:{};return{source:String(q.source||n.text||'items').slice(0,100),collection:String(q.collection||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40),submitLabel:String(q.submitLabel||'Отправить').slice(0,40),fields:Array.isArray(q.fields)?q.fields.slice(0,12).map(function(f){return{name:String(f.name||'field').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40)||'field',label:String(f.label||f.name||'Поле').slice(0,60),type:['text','email','tel','number','date'].includes(f.type)?f.type:'text',required:!!f.required};}):[],columns:Array.isArray(q.columns)?q.columns.slice(0,8).map(function(c){return String(c).slice(0,60);}):['Название','Значение']} ;})(),action:{type:['none','url','toast','scroll','state-set','navigate','modal-open','api-get','api-post'].includes(n.action&&n.action.type)?n.action.type:'none',value:String(n.action&&n.action.value||'').slice(0,1000),target:String(n.action&&n.action.target||'').replace(/[^a-zA-Z0-9_.-]/g,'').slice(0,100)},style:{desktop:{},tablet:{},mobile:{}}};['desktop','tablet','mobile'].forEach(function(d){var s=n.style&&n.style[d]||{};if(['width','maxWidth'].some(function(k){return s[k]!==undefined&&/^(auto|\d+(px|%|rem|vw))$/.test(String(s[k]));})){['width','maxWidth'].forEach(function(k){if(s[k]!==undefined&&/^(auto|\d+(px|%|rem|vw))$/.test(String(s[k])))x.style[d][k]=String(s[k]);});}['padding','gap'].forEach(function(k){if(s[k]!==undefined&&Number.isFinite(Number(s[k])))x.style[d][k]=String(Math.max(0,Math.min(k==='padding'?240:160,Number(s[k]))));});if(['left','center','right'].includes(s.align))x.style[d].align=s.align;['fontSize','borderRadius','offsetX','offsetY'].forEach(function(k){if(s[k]!==undefined&&Number.isFinite(Number(s[k])))x.style[d][k]=Math.max(k==='fontSize'?8:0,Math.min(k==='fontSize'?120:k==='borderRadius'?100:5000,Number(s[k])));});if(['400','500','600','700','800'].includes(String(s.fontWeight)))x.style[d].fontWeight=String(s.fontWeight);if(s.lineHeight!==undefined&&Number.isFinite(Number(s.lineHeight)))x.style[d].lineHeight=Math.max(.8,Math.min(3,Number(s.lineHeight)));if(s.letterSpacing!==undefined&&Number.isFinite(Number(s.letterSpacing)))x.style[d].letterSpacing=Math.max(-3,Math.min(20,Number(s.letterSpacing)));['color','background'].forEach(function(k){if(/^#[0-9a-f]{6}$/i.test(String(s[k]||'')))x.style[d][k]=String(s[k]);});if(s.position==='absolute')x.style[d].position='absolute';});if(layouts[n.type])x.children=clean(Array.isArray(n.children)?n.children:[],depth+1);return x;});}return clean(config.components,0);}
  function exportProject(){var config=getConfig();config.metadata={generator:'Aurora UI',generatedAt:new Date().toISOString(),format:'aurora-project'};download('aurora-project-v4.6.json',JSON.stringify(config,null,2),'application/json');}
  function exportFiles(){var html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aurora UI page</title><link rel="stylesheet" href="aurora-styles.css"></head><body>'+nodes.map(function(n){return renderNode(n,true);}).join('')+'</body><script>document.addEventListener("click",function(e){var t=e.target.closest("[data-aurora-toast],[data-aurora-scroll]");if(!t)return;if(t.hasAttribute("data-aurora-toast")){e.preventDefault();var n=document.createElement("div");n.textContent=t.getAttribute("data-aurora-toast");n.style.cssText="position:fixed;right:20px;bottom:20px;padding:12px 18px;background:#17233b;color:#fff;border-radius:12px;z-index:9999";document.body.appendChild(n);setTimeout(function(){n.remove()},2600)}if(t.hasAttribute("data-aurora-scroll")){e.preventDefault();var el=document.getElementById(t.getAttribute("data-aurora-scroll"));if(el)el.scrollIntoView({behavior:"smooth"})}});</script><script>(function(){\'use strict\';var key=\'aurora-app-data-v49\';function read(){try{return JSON.parse(localStorage.getItem(key)||\'{}\')}catch(e){return{}}}function write(v){localStorage.setItem(key,JSON.stringify(v))}window.AuroraData={all:function(c){var d=read();return Array.isArray(d[c])?d[c].slice():[]},find:function(c,id){return this.all(c).find(function(x){return String(x.id)===String(id)})||null},create:function(c,x){var d=read(),a=Array.isArray(d[c])?d[c]:[],r=Object.assign({id:\'r\'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)},x||{});a.push(r);d[c]=a;write(d);return r},update:function(c,id,x){var d=read(),a=Array.isArray(d[c])?d[c]:[],i=a.findIndex(function(v){return String(v.id)===String(id)});if(i<0)return null;a[i]=Object.assign({},a[i],x||{},{id:a[i].id});d[c]=a;write(d);return a[i]},remove:function(c,id){var d=read(),a=Array.isArray(d[c])?d[c]:[],n=a.length;d[c]=a.filter(function(v){return String(v.id)!==String(id)});write(d);return n!==d[c].length}};document.addEventListener(\'submit\',function(e){var f=e.target.closest(\'[data-aurora-form]\');if(!f)return;e.preventDefault();var values={};new FormData(f).forEach(function(v,k){values[k]=String(v).slice(0,5000)});var col=f.getAttribute(\'data-aurora-collection\');if(col)window.AuroraData.create(col,values);var msg=document.createElement(\'p\');msg.setAttribute(\'role\',\'status\');msg.textContent=col?\'Запись сохранена локально\':\'Форма проверена. Для серверной отправки подключите API.\';f.appendChild(msg);f.reset()});document.addEventListener(\'click\',function(e){var b=e.target.closest(\'[data-aurora-action]\');if(!b)return;var t=b.getAttribute(\'data-aurora-action\'),v=b.getAttribute(\'data-aurora-value\')||\'\',target=b.getAttribute(\'data-aurora-target\')||\'\';if(t===\'none\'||t===\'url\')return;e.preventDefault();if(t===\'toast\'){var n=document.createElement(\'div\');n.textContent=v||\'Готово\';n.style.cssText=\'position:fixed;right:20px;bottom:20px;padding:12px 18px;background:#17233b;color:#fff;border-radius:12px;z-index:99999\';document.body.appendChild(n);setTimeout(function(){n.remove()},2500)}else if(t===\'scroll\'){var el=document.getElementById(v);if(el)el.scrollIntoView({behavior:\'smooth\'})}else if(t===\'navigate\'&&/^[a-zA-Z0-9_./-]+$/.test(v)){location.href=v}else if(t===\'state-set\'){var d=read();d.__state=d.__state||{};d.__state[target||\'value\']=v;write(d);document.dispatchEvent(new CustomEvent(\'aurora:statechange\',{detail:{key:target||\'value\',value:v}}))}else if(t===\'modal-open\'){var dlg=document.getElementById(target);if(dlg&&dlg.showModal)dlg.showModal()}else if(t===\'api-get\'||t===\'api-post\'){try{var u=new URL(v);if(u.protocol!==\'https:\')return;fetch(u.href,{method:t===\'api-get\'?\'GET\':\'POST\',credentials:\'omit\',headers:{Accept:\'application/json\',\'Content-Type\':\'application/json\'},body:t===\'api-post\'?\'{}\':undefined}).then(function(r){if(!r.ok)throw Error(\'HTTP \'+r.status);return r.json()}).then(function(data){document.dispatchEvent(new CustomEvent(\'aurora:api\',{detail:{target:target,data:data}}))}).catch(function(){})}catch(err){}}})})();</script></html>';var css='*{box-sizing:border-box}body{font-family:Inter,system-ui,sans-serif;margin:0;padding:24px;color:#17233b}.aurora-node{margin:0 auto 16px}.aurora-section{position:relative;padding:32px 20px}.aurora-container{position:relative;width:100%;max-width:1100px}.aurora-columns{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.aurora-grid{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.aurora-card{padding:20px;border:1px solid #e5eaf2;border-radius:'+radius.value+'px}.aurora-button{display:inline-block;padding:11px 18px;background:'+color.value+';color:white;text-decoration:none;border-radius:'+radius.value+'px}.aurora-stats{display:flex;gap:28px}.aurora-stats div{display:grid;gap:4px}.aurora-image{display:block;max-width:100%;height:auto}.aurora-svg svg{display:block;max-width:100%;height:auto}';function rules(device,query){var out=[];function walk(list){list.forEach(function(n){var st=n.style&&n.style[device]||{},decl=[];if(st.width)decl.push('width:'+st.width);if(st.maxWidth)decl.push('max-width:'+st.maxWidth);if(st.padding!==undefined&&st.padding!=='')decl.push('padding:'+Number(st.padding)+'px');if(st.gap!==undefined&&st.gap!=='')decl.push('gap:'+Number(st.gap)+'px');if(st.align)decl.push('text-align:'+st.align);if(st.fontSize)decl.push('font-size:'+st.fontSize+'px');if(st.fontWeight)decl.push('font-weight:'+st.fontWeight);if(st.lineHeight)decl.push('line-height:'+st.lineHeight);if(st.letterSpacing!==undefined)decl.push('letter-spacing:'+st.letterSpacing+'px');if(st.color)decl.push('color:'+st.color);if(st.background)decl.push('background-color:'+st.background);if(st.borderRadius)decl.push('border-radius:'+st.borderRadius+'px');if(st.position==='absolute')decl.push('position:absolute;left:'+(Number(st.offsetX)||0)+'px;top:'+(Number(st.offsetY)||0)+'px');if(decl.length)out.push('.aurora-node-'+n.id+'{'+decl.join(';')+'}');if(n.children)walk(n.children);});}walk(nodes);return out.length?'@media '+query+'{'+out.join('')+'}':'';}css+=rules('tablet','(max-width:760px)')+rules('mobile','(max-width:390px)')+'@media(max-width:760px){.aurora-columns,.aurora-grid{grid-template-columns:1fr}}';return{html:html,css:css,project:JSON.stringify(getConfig(),null,2)};}
  function exportHtml(){var files=exportFiles();download('aurora-page.html',files.html,'text/html');download('aurora-styles.css',files.css,'text/css');}
  function crc32(bytes){var c=0xffffffff;for(var i=0;i<bytes.length;i++){c^=bytes[i];for(var j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
  function zipStore(files){var enc=new TextEncoder(),locals=[],centrals=[],offset=0;files.forEach(function(file){var name=enc.encode(file.name),data=enc.encode(file.data),crc=crc32(data),local=new Uint8Array(30+name.length+data.length),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(8,0,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.set(name,30);local.set(data,30+name.length);locals.push(local);var central=new Uint8Array(46+name.length),cv=new DataView(central.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);central.set(name,46);centrals.push(central);offset+=local.length;});var centralSize=centrals.reduce(function(a,b){return a+b.length;},0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);var parts=locals.concat(centrals,[end]);return new Blob(parts,{type:'application/zip'});}
  function exportBundle(){var f=exportFiles(),blob=zipStore([{name:'index.html',data:f.html},{name:'aurora-styles.css',data:f.css},{name:'aurora-project.json',data:f.project},{name:'README.txt',data:'Aurora UI 4.6 project bundle. Open index.html. Images are embedded in HTML and JSON; SVG markup is inline. Responsive styles are in aurora-styles.css.'}]),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='aurora-ui-project-v4.6.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1500);say('Полный проект собран в ZIP');}
  function applyTemplate(name){var presets={dashboard:[['section',''],['heading','Ваш бизнес — под контролем'],['stats','24|48|98%'],['card','Проекты и задачи']],crm:[['section',''],['heading','Клиенты и сделки в одном пространстве'],['stats','128|36|72%'],['button','Добавить клиента']],commerce:[['section',''],['heading','Покупки, которые хочется совершать'],['grid',''],['card','Новая коллекция'],['card','Популярные товары']],booking:[['section',''],['heading','Найдите идеальное место для поездки'],['text','Выберите даты, направление и подходящий вариант размещения.'],['button','Найти варианты']],saas:[['section',''],['heading','Всё необходимое для эффективной работы'],['text','Запускайте процессы быстрее с гибкими инструментами.'],['stats','1200|48|99.9%']]};var rows=presets[name];if(!rows)throw new Error('Шаблон не найден');var section=make('section');section.style.desktop.padding=32;rows.slice(1).forEach(function(row){var n=make(row[0]);if(row[0]==='heading')n.title=row[1];else n.text=row[1];section.children.push(n);});nodes=[section];selected=section.id;commit();render();}
  root.querySelectorAll('[data-a42-add]').forEach(function(b){b.addEventListener('click',function(){add(b.getAttribute('data-a42-add'));});b.addEventListener('dragstart',function(e){e.dataTransfer.setData('text/a42-type',b.getAttribute('data-a42-add'));e.dataTransfer.effectAllowed='copy';});});
  root.querySelectorAll('[data-a44-add-layout]').forEach(function(b){b.addEventListener('click',function(){add(b.getAttribute('data-a44-add-layout'));});b.addEventListener('dragstart',function(e){e.dataTransfer.setData('text/a42-type',b.getAttribute('data-a44-add-layout'));});});
  canvas.addEventListener('click',function(e){var del=e.target.closest('[data-a44-remove]');if(del){remove(del.getAttribute('data-a44-remove'));return;}var el=e.target.closest('[data-a44-node]');if(el){selected=el.getAttribute('data-a44-node');canvas.querySelectorAll('[data-a44-node]').forEach(function(x){x.classList.toggle('is-selected',x.getAttribute('data-a44-node')===selected);});renderInspector();}});
  canvas.addEventListener('dragstart',function(e){var el=e.target.closest('[data-a44-node]');if(el){e.dataTransfer.setData('text/a44-node',el.getAttribute('data-a44-node'));e.dataTransfer.effectAllowed='move';}});
  canvas.addEventListener('dragover',function(e){if(e.target.closest('[data-a44-node]')||e.target===canvas)e.preventDefault();});
  canvas.addEventListener('drop',function(e){e.preventDefault();var target=e.target.closest('[data-a44-node]'),move=e.dataTransfer.getData('text/a44-node'),type=e.dataTransfer.getData('text/a42-type');if(move){var src=find(nodes,move);if(!src)return;var dest=target&&find(nodes,target.getAttribute('data-a44-node'));if(dest&&dest.node.children&&dest.node.id!==move&&!contains(src.node,dest.node.id)){var n=src.node;src.list.splice(src.index,1);dest.node.children.push(n);selected=move;commit();render();}else if(!target){var item=src.node;src.list.splice(src.index,1);nodes.push(item);selected=move;commit();render();}}else if(type){var node=make(type);if(target){var t=find(nodes,target.getAttribute('data-a44-node'));if(t&&t.node.children)t.node.children.push(node);else nodes.push(node);}else nodes.push(node);selected=node.id;commit();render();}});
  root.querySelector('[data-a42-reset]').addEventListener('click',function(){nodes=[];selected=null;commit();render();});
  root.querySelector('[data-a42-export-html]').addEventListener('click',exportHtml);var bundleBtn=root.querySelector('[data-a45-export-bundle]');if(bundleBtn)bundleBtn.addEventListener('click',exportBundle);
  root.querySelector('[data-a42-export-json]').addEventListener('click',exportProject);
  color.addEventListener('input',function(){root.querySelector('.a42-color-control code').textContent=color.value.toUpperCase();render();commit();});radius.addEventListener('input',function(){radiusValue.textContent=radius.value+' px';render();commit();});surface.addEventListener('change',function(){render();commit();});
  root.querySelectorAll('[data-a43-viewport]').forEach(function(b){b.addEventListener('click',function(){viewport=b.getAttribute('data-a43-viewport');setViewport();render();});});
  var undoBtn=root.querySelector('[data-a44-undo]'),redoBtn=root.querySelector('[data-a44-redo]');if(undoBtn)undoBtn.addEventListener('click',undo);if(redoBtn)redoBtn.addEventListener('click',redo);
  var inspector=root.querySelector('[data-a44-inspector]');if(inspector){inspector.addEventListener('change',function(e){var f=selected&&find(nodes,selected);if(!f||f.node.type!=='button')return;var t=e.target;if(t.matches('[data-a49-action-type]'))f.node.action=f.node.action||{},f.node.action.type=t.value;else if(t.matches('[data-a49-action-value]'))f.node.action=f.node.action||{},f.node.action.value=t.value;else if(t.matches('[data-a49-action-target]'))f.node.action=f.node.action||{},f.node.action.target=t.value;commit();render();});inspector.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-a45-select')){selected=b.getAttribute('data-a45-select');render();}else if(b.hasAttribute('data-a44-duplicate'))duplicateSelected();else if(b.hasAttribute('data-a44-copy-style')){var f=selected&&find(nodes,selected);if(f){styleClipboard=JSON.parse(JSON.stringify(f.node.style));say('Стиль скопирован');}}else if(b.hasAttribute('data-a44-paste-style')){var f=selected&&find(nodes,selected);if(f&&styleClipboard){f.node.style=JSON.parse(JSON.stringify(styleClipboard));commit();render();}}else if(b.hasAttribute('data-a45-save-reusable'))saveReusable();else if(b.hasAttribute('data-a45-insert-reusable')){var item=readReusable()[Number(b.getAttribute('data-a45-insert-reusable'))];if(item){var copy=cloneNode(item.node);var target=selected&&find(nodes,selected);if(target&&target.node.children)target.node.children.push(copy);else nodes.push(copy);selected=copy.id;commit();render();}}});}
  var lib=document.querySelector('[data-a44-library]');if(lib)lib.addEventListener('click',function(e){var b=e.target.closest('[data-a44-section]');if(!b)return;var type=b.getAttribute('data-a44-section'),n=make('section');n.children=type==='hero'?[make('heading'),make('text'),make('button')]:type==='features'?[make('heading'),make('grid')]:[make('heading'),make('stats'),make('card')];nodes.push(n);selected=n.id;commit();render();});
  var tpl=document.querySelector('[data-a43-template]'),apply=document.querySelector('[data-a43-apply-template]');if(apply)apply.addEventListener('click',function(){applyTemplate(tpl.value);say('Шаблон страницы загружен');});
  var status=document.querySelector('[data-a43-status]');function say(s){if(status)status.textContent=s;}
  var save=document.querySelector('[data-a43-save]');if(save)save.addEventListener('click',function(){try{localStorage.setItem('aurora-project-v46',JSON.stringify(getConfig()));say('Проект сохранён локально');}catch(e){say('Не удалось сохранить проект');}});
  var load=document.querySelector('[data-a43-load]'),file=document.querySelector('[data-a43-file]');if(load&&file){load.addEventListener('click',function(){file.click();});file.addEventListener('change',function(){var f=file.files&&file.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){try{var d=JSON.parse(String(rd.result));nodes=validate(d);sequence=Math.max(sequence,nodes.length);selected=nodes[0]?nodes[0].id:null;var th=d.theme||{};color.value=/^#[0-9a-f]{6}$/i.test(th.primary)?th.primary:'#356df3';radius.value=Math.max(4,Math.min(28,Number(th.radius)||16));surface.value=['light','soft','dark'].includes(th.surface)?th.surface:'light';commit();render();say('Проект импортирован');}catch(e){say('Ошибка импорта: '+e.message);}};rd.readAsText(f);file.value='';});}
  var exportFull=root.querySelector('[data-a44-export-project]');if(exportFull)exportFull.addEventListener('click',exportProject);
  try{var saved=localStorage.getItem('aurora-project-v46')||localStorage.getItem('aurora-project-v44')||localStorage.getItem('aurora-project-v43');if(saved){var d=JSON.parse(saved);nodes=validate(d);if(d.theme){color.value=d.theme.primary||color.value;radius.value=d.theme.radius||radius.value;surface.value=d.theme.surface||surface.value;}selected=nodes[0]?nodes[0].id:null;say('Восстановлен последний проект');}}catch(e){say('Сохранённый проект не удалось открыть');}
  render();commit();
  window.Aurora=window.Aurora||{};window.Aurora.builder={reset:function(){nodes=[];selected=null;commit();render();},getConfig:getConfig,loadConfig:function(c){nodes=validate(c);selected=nodes[0]?nodes[0].id:null;if(c.theme){color.value=/^#[0-9a-f]{6}$/i.test(c.theme.primary)?c.theme.primary:color.value;radius.value=Math.max(4,Math.min(28,Number(c.theme.radius)||16));surface.value=['light','soft','dark'].includes(c.theme.surface)?c.theme.surface:surface.value;root.querySelector('.a42-color-control code').textContent=color.value.toUpperCase();radiusValue.textContent=radius.value+' px';}commit();render();},applyTemplate:applyTemplate,undo:undo,redo:redo,exportProject:exportProject,exportHtml:exportHtml,exportBundle:exportBundle,duplicate:duplicateSelected};
})();


/* Aurora UI 4.6 — multi-page projects, global components, design tokens and interaction presets. */
(function(){
  'use strict';
  var root=document.querySelector('[data-a42-builder]');
  var platform=document.querySelector('[data-a46-platform]');
  if(!root||!platform||!window.Aurora||!window.Aurora.builder)return;
  var api=window.Aurora.builder,select=platform.querySelector('[data-a46-page-select]'),tabs=platform.querySelector('[data-a46-page-tabs]'),nameInput=platform.querySelector('[data-a46-page-name]'),status=platform.querySelector('[data-a46-status]');
  var project={version:'4.8.0',current:'page-1',pages:[{id:'page-1',name:'Главная',config:api.getConfig()}],data:{},tokens:{primary:'#356df3',accent:'#f28b35',text:'#17233b',surface:'#ffffff',radius:16,font:'Inter, system-ui, sans-serif'}};
  var globals=[],selectedId=null;
  function say(message){status.textContent=message;}
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);});}
  function uid(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
  function current(){return project.pages.find(function(p){return p.id===project.current;})||project.pages[0];}
  function saveCurrent(){current().config=api.getConfig();}
  function persist(){try{saveCurrent();localStorage.setItem('aurora-project-v46',JSON.stringify(project));localStorage.setItem('aurora-global-components-v46',JSON.stringify(globals));}catch(e){say('Не удалось сохранить: превышен лимит локального хранилища.');}}
  function applyTokens(){var t=project.tokens;document.documentElement.style.setProperty('--aurora-primary',t.primary);document.documentElement.style.setProperty('--aurora-accent',t.accent);document.documentElement.style.setProperty('--aurora-text',t.text);document.documentElement.style.setProperty('--aurora-surface',t.surface);document.documentElement.style.setProperty('--aurora-radius',Number(t.radius)+'px');document.documentElement.style.setProperty('--aurora-font',t.font);document.documentElement.style.setProperty('--a-primary',t.primary);document.documentElement.style.setProperty('--a-accent',t.accent);document.documentElement.style.setProperty('--a-text',t.text);document.documentElement.style.setProperty('--a-surface',t.surface);document.documentElement.style.setProperty('--a-font',t.font);document.documentElement.style.setProperty('--a-radius-lg',Number(t.radius)+'px');var c=root.querySelector('[data-a42-canvas]');if(c){c.style.setProperty('--a42-primary',t.primary);c.style.setProperty('--a42-radius',Number(t.radius)+'px');c.style.color=t.text;c.style.background=t.surface;}}
  function drawPages(){select.innerHTML=project.pages.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>';}).join('');select.value=project.current;tabs.innerHTML=project.pages.map(function(p){return '<button type="button" data-a46-page-tab="'+esc(p.id)+'" aria-current="'+(p.id===project.current?'page':'false')+'">'+esc(p.name)+'</button>';}).join('');}
  function switchPage(id){if(!project.pages.some(function(p){return p.id===id;}))return;saveCurrent();project.current=id;selectedId=null;api.loadConfig(current().config);drawPages();syncActionEditor();persist();say('Открыта страница «'+current().name+'»');}
  function readTokens(){platform.querySelectorAll('[data-a46-token]').forEach(function(input){var key=input.getAttribute('data-a46-token');input.value=project.tokens[key]===undefined?input.value:project.tokens[key];});applyTokens();}
  function findNode(list,id){for(var i=0;i<list.length;i++){if(list[i].id===id)return list[i];if(list[i].children){var x=findNode(list[i].children,id);if(x)return x;}}return null;}
  function clone(value){return JSON.parse(JSON.stringify(value));}
  function currentNode(){var cfg=api.getConfig();return selectedId?findNode(cfg.components,selectedId):null;}
  function refreshGlobalSelect(){var el=platform.querySelector('[data-a46-global-select]');el.innerHTML=globals.length?globals.map(function(g,i){return '<option value="'+i+'">'+esc(g.name)+'</option>';}).join(''):'<option value="">Нет сохранённых компонентов</option>';}
  function safeAction(type,value){if(type==='url'&&!/^https?:\/\//i.test(value))throw new Error('Для URL используйте адрес с https:// или http://');if(type==='scroll'&&!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(value))throw new Error('ID секции: латинские буквы, цифры, дефис или подчёркивание');return{type:type,value:value.slice(0,1000)};}
  root.querySelector('[data-a42-canvas]').addEventListener('click',function(e){var node=e.target.closest('[data-a44-node]');if(node){selectedId=node.getAttribute('data-a44-node');syncActionEditor();}});
  function syncActionEditor(){var n=currentNode(),panel=root.querySelector('[data-a46-interaction]');if(!panel)return;var enabled=!!(n&&n.type==='button');panel.style.opacity=enabled?'1':'.55';panel.querySelector('[data-a46-action-type]').disabled=!enabled;panel.querySelector('[data-a46-action-value]').disabled=!enabled;panel.querySelector('[data-a46-action-save]').disabled=!enabled;panel.querySelector('[data-a46-action-type]').value=enabled&&n.action?n.action.type:'none';panel.querySelector('[data-a46-action-value]').value=enabled&&n.action?n.action.value:'';}
  root.querySelector('[data-a46-action-save]').addEventListener('click',function(){var n=currentNode();if(!n||n.type!=='button'){say('Сначала выберите компонент «Кнопка» на холсте.');return;}try{n.action=safeAction(root.querySelector('[data-a46-action-type]').value,root.querySelector('[data-a46-action-value]').value.trim());api.loadConfig(Object.assign({},api.getConfig(),{components:api.getConfig().components}));persist();say('Поведение кнопки сохранено.');}catch(e){say(e.message);}});
  select.addEventListener('change',function(){switchPage(select.value);});
  tabs.addEventListener('click',function(e){var b=e.target.closest('[data-a46-page-tab]');if(b)switchPage(b.getAttribute('data-a46-page-tab'));});
  platform.querySelector('[data-a46-page-add]').addEventListener('click',function(){saveCurrent();var p={id:uid('page'),name:(nameInput.value.trim()||'Страница '+(project.pages.length+1)).slice(0,48),config:{version:'4.6.0',theme:api.getConfig().theme,viewport:'desktop',components:[]}};project.pages.push(p);project.current=p.id;selectedId=null;api.loadConfig(p.config);drawPages();syncActionEditor();persist();say('Создана страница «'+p.name+'»');});
  platform.querySelector('[data-a46-page-rename]').addEventListener('click',function(){var p=current(),n=nameInput.value.trim();if(!n){say('Введите новое название страницы.');return;}p.name=n.slice(0,48);drawPages();persist();say('Название страницы обновлено.');});
  platform.querySelector('[data-a46-page-delete]').addEventListener('click',function(){if(project.pages.length<2){say('В проекте должна остаться хотя бы одна страница.');return;}var old=current().name;project.pages=project.pages.filter(function(p){return p.id!==project.current;});project.current=project.pages[0].id;selectedId=null;api.loadConfig(current().config);drawPages();syncActionEditor();persist();say('Страница «'+old+'» удалена.');});
  platform.querySelectorAll('[data-a46-token]').forEach(function(input){input.addEventListener('change',function(){var key=input.getAttribute('data-a46-token'),value=input.value;if(key==='radius')value=Math.max(0,Math.min(40,Number(value)||0));if(key==='font'&&!/^[\w\s,"'()-]{1,100}$/.test(value)){say('Недопустимое значение шрифта.');readTokens();return;}project.tokens[key]=value;applyTokens();persist();say('Глобальные дизайн-токены обновлены.');});});
  platform.querySelector('[data-a46-global-save]').addEventListener('click',function(){var n=currentNode();if(!n){say('Выберите элемент на холсте.');return;}if(globals.length>=40){say('Лимит библиотеки — 40 компонентов.');return;}var label=platform.querySelector('[data-a46-global-name]').value.trim()||n.title||n.text||n.type;globals.push({id:uid('global'),name:label.slice(0,40),node:clone(n)});refreshGlobalSelect();persist();say('Компонент сохранён в глобальную библиотеку.');});
  platform.querySelector('[data-a46-global-insert]').addEventListener('click',function(){var index=Number(platform.querySelector('[data-a46-global-select]').value),item=globals[index];if(!item){say('Выберите сохранённый компонент.');return;}var cfg=api.getConfig(),node=clone(item.node);function rekey(n){n.id=uid('node');(n.children||[]).forEach(rekey);}rekey(node);cfg.components.push(node);api.loadConfig(cfg);selectedId=node.id;persist();say('Глобальный компонент добавлен на страницу.');});
  function bindText(value){return String(value==null?'':value).replace(/\{\{\s*([a-zA-Z0-9_.-]{1,100})\s*\}\}/g,function(token,key){var v=project.data||{};key.split('.').forEach(function(part){v=v&&typeof v==='object'?v[part]:undefined;});return esc(v===undefined||v===null?token:String(v));});}
  function dataAt(path){var v=project.data||{};String(path||'').split('.').filter(Boolean).forEach(function(k){v=v&&typeof v==='object'?v[k]:undefined;});return v;}
  function renderNode(n){var body='',schema=n.schema||{};if(n.type==='heading')body='<h2>'+bindText(n.title||'Заголовок')+'</h2>';else if(n.type==='text')body='<p>'+bindText(n.text)+'</p>';else if(n.type==='button'){var a=n.action||{};var href=a.type==='url'&&/^https?:\/\//i.test(a.value||'')?a.value:'#';var actionAttr=a.type==='toast'?' data-aurora-toast="'+esc(a.value||'Готово')+'"':a.type==='scroll'?' data-aurora-scroll="'+esc(a.value||'')+'"':'';body='<a class="aurora-button" href="'+esc(href)+'"'+actionAttr+'>'+bindText(n.text||'Кнопка')+'</a>';}else if(n.type==='card')body='<article class="aurora-card"><h3>'+bindText(n.title)+'</h3><p>'+bindText(n.text)+'</p></article>';else if(n.type==='stats')body='<div class="aurora-stats">'+(n.text||'').split('|').slice(0,3).map(function(x){return '<div><b>'+bindText(x)+'</b></div>';}).join('')+'</div>';else if(n.type==='image'&&n.src)body='<img src="'+esc(n.src)+'" alt="'+esc(n.alt||'')+'">';else if(n.type==='svg')body=n.svg||'';
    else if(n.type==='form'){var fields=Array.isArray(schema.fields)?schema.fields:[];body='<form class="aurora-form" data-aurora-form><h3>'+bindText(n.title||'Форма')+'</h3>'+fields.slice(0,12).map(function(f){var t=['text','email','tel','number','date'].includes(f.type)?f.type:'text';return '<label>'+esc(f.label||f.name)+'<input name="'+esc(f.name)+'" type="'+t+'" '+(f.required?'required':'')+'></label>';}).join('')+'<button type="submit" class="aurora-button">'+esc(schema.submitLabel||'Отправить')+'</button></form>'; }
    else if(n.type==='repeat'){var rows=dataAt(schema.source||n.text),arr=Array.isArray(rows)?rows:[];body='<div class="aurora-repeat"><h3>'+bindText(n.title||'Список')+'</h3><div class="aurora-repeat-items">'+arr.slice(0,100).map(function(item){var title=item&&typeof item==='object'?(item.title||item.name||item.label):item;var desc=item&&typeof item==='object'?(item.description||item.text||''):'';return '<article><b>'+esc(title==null?'':title)+'</b><p>'+esc(desc==null?'':desc)+'</p></article>';}).join('')+'</div></div>'; }
    else if(n.type==='table'){var rows=dataAt(schema.source||n.text),arr=Array.isArray(rows)?rows:[],cols=Array.isArray(schema.columns)?schema.columns:[];body='<div class="aurora-dynamic-table"><h3>'+bindText(n.title||'Таблица')+'</h3><div class="a-table-wrap"><table><thead><tr>'+cols.map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr></thead><tbody>'+arr.slice(0,200).map(function(row){return '<tr>'+cols.map(function(c){var v=row&&typeof row==='object'?row[c]:'';return '<td>'+esc(v==null?'':v)+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div></div>'; }
    else if(n.type==='tabs'){var labels=(n.text||'Обзор|Детали').split('|').slice(0,6);body='<div class="aurora-tabs"><div role="tablist">'+labels.map(function(x,i){return '<button type="button" role="tab" aria-selected="'+(i===0?'true':'false')+'" data-aurora-tab="'+i+'">'+esc(x)+'</button>';}).join('')+'</div>'+labels.map(function(x,i){return '<div role="tabpanel" data-aurora-tab-panel="'+i+'" '+(i===0?'':'hidden')+'><b>'+esc(x)+'</b><p>'+bindText(i===0?(n.title||'Содержимое вкладки'):'Добавьте содержимое для вкладки «'+x+'».')+'</p></div>';}).join('')+'</div>'; }
    else if(n.type==='modal'){body='<div class="aurora-modal-demo"><button type="button" class="aurora-button" data-aurora-modal-open>Открыть окно</button><dialog><h3>'+bindText(n.title||'Подробнее')+'</h3><p>'+bindText(n.text||'Дополнительная информация')+'</p><button type="button" data-aurora-modal-close>Закрыть</button></dialog></div>'; }
    if(n.children)body=n.children.map(renderNode).join('');var style=n.style&&n.style.desktop||{},decl=[];if(style.padding!==undefined)decl.push('padding:'+Number(style.padding)+'px');if(style.gap!==undefined)decl.push('gap:'+Number(style.gap)+'px');if(style.color)decl.push('color:'+style.color);if(style.background)decl.push('background:'+style.background);if(style.fontSize)decl.push('font-size:'+style.fontSize+'px');return '<section id="'+esc(n.id)+'" class="aurora-node aurora-'+esc(n.type)+'"'+(decl.length?' style="'+esc(decl.join(';'))+'"':'')+'>'+body+'</section>'; }
  function pageFiles(){
    saveCurrent();
    var files=[],slugById={};
    project.pages.forEach(function(p,index){
      var base=p.name.toLowerCase().replace(/[^a-z0-9а-яё]+/gi,'-').replace(/^-|-$/g,'')||'page-'+(index+1);
      var slug=base,serial=2;while(Object.keys(slugById).some(function(id){return slugById[id]===slug;})){slug=base+'-'+serial++;}
      slugById[p.id]=slug;
    });
    project.pages.forEach(function(p,index){
      var slug=slugById[p.id];
      var links=project.pages.map(function(other){return '<a href="'+esc(slugById[other.id])+'.html"'+(other.id===p.id?' aria-current="page"':'')+'>'+esc(other.name)+'</a>';}).join(' · ');
      var body=p.config.components.map(renderNode).join('\n');
      var html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(p.name)+'</title><link rel="stylesheet" href="aurora-styles.css"></head><body class="page-'+esc(slug)+'"><nav class="aurora-nav" aria-label="Навигация проекта">'+links+'</nav><main>'+body+'</main><script src="aurora-runtime.js"></script></body></html>';
      files.push({name:slug+'.html',data:html});
    });
    var t=project.tokens;
    var css='*{box-sizing:border-box}body{margin:0;padding:24px;font-family:'+t.font+';color:'+t.text+';background:'+t.surface+'}main{max-width:1180px;margin:auto}.aurora-nav{display:flex;gap:14px;flex-wrap:wrap;padding:12px 0 24px}.aurora-nav a{color:'+t.primary+'}.aurora-nav a[aria-current=page]{font-weight:800}.aurora-node{position:relative;margin:0 auto 18px}.aurora-section{padding:32px}.aurora-container{max-width:1100px;margin:auto}.aurora-columns,.aurora-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.aurora-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.aurora-card{padding:20px;border:1px solid #e5eaf2;border-radius:'+t.radius+'px}.aurora-button{display:inline-block;padding:11px 18px;background:'+t.primary+';color:white;text-decoration:none;border-radius:'+t.radius+'px}.aurora-stats{display:flex;gap:24px}.aurora-node img{max-width:100%;height:auto}.aurora-svg svg{max-width:100%;height:auto}.aurora-form{display:grid;gap:12px;max-width:520px}.aurora-form label{display:grid;gap:5px}.aurora-form input{padding:10px;border:1px solid #dce3ee;border-radius:8px}.aurora-repeat-items{display:grid;gap:12px}.aurora-repeat-items article{padding:14px;border:1px solid #e5eaf2;border-radius:10px}.aurora-dynamic-table table{width:100%;border-collapse:collapse}.aurora-dynamic-table th,.aurora-dynamic-table td{padding:10px;border-bottom:1px solid #e5eaf2;text-align:left}.aurora-tabs [role=tablist]{display:flex;gap:8px;flex-wrap:wrap}.aurora-tabs [role=tab][aria-selected=true]{font-weight:800;border-bottom:2px solid '+t.primary+'}.aurora-modal-demo dialog{max-width:min(520px,calc(100% - 32px));border:0;border-radius:16px;padding:24px;box-shadow:0 20px 70px #14213d44}.aurora-modal-demo dialog::backdrop{background:#10182888}';
    function rules(device,query){
      var out=[];
      function walk(list,slug){list.forEach(function(n){
        var st=n.style&&n.style[device]||{},decl=[];
        if(st.width)decl.push('width:'+st.width);if(st.maxWidth)decl.push('max-width:'+st.maxWidth);
        if(st.padding!==undefined&&st.padding!=='')decl.push('padding:'+Number(st.padding)+'px');if(st.gap!==undefined&&st.gap!=='')decl.push('gap:'+Number(st.gap)+'px');
        if(st.align)decl.push('text-align:'+st.align);if(st.fontSize)decl.push('font-size:'+st.fontSize+'px');if(st.fontWeight)decl.push('font-weight:'+st.fontWeight);
        if(st.lineHeight)decl.push('line-height:'+st.lineHeight);if(st.letterSpacing!==undefined)decl.push('letter-spacing:'+st.letterSpacing+'px');
        if(st.color)decl.push('color:'+st.color);if(st.background)decl.push('background-color:'+st.background);if(st.borderRadius)decl.push('border-radius:'+st.borderRadius+'px');
        if(st.position==='absolute')decl.push('position:absolute;left:'+(Number(st.offsetX)||0)+'px;top:'+(Number(st.offsetY)||0)+'px');
        if(decl.length)out.push('.page-'+slug+' #'+n.id+'{'+decl.join(';')+'}');
        if(n.children)walk(n.children,slug);
      });}
      project.pages.forEach(function(p){walk(p.config.components,slugById[p.id]);});
      return out.length?'@media '+query+'{'+out.join('')+'}':'';
    }
    css+=rules('tablet','(max-width:760px)')+rules('mobile','(max-width:390px)')+'@media(max-width:760px){.aurora-columns,.aurora-grid{grid-template-columns:1fr}}';
    files.push({name:'aurora-styles.css',data:css});
    files.push({name:'aurora-runtime.js',data:'document.addEventListener("submit",function(e){var f=e.target.closest("[data-aurora-form]");if(!f)return;e.preventDefault();var n=document.createElement("div");n.textContent="Форма отправлена (демо). Подключите endpoint для реальной отправки.";n.style.cssText="position:fixed;right:20px;bottom:20px;padding:12px 18px;background:#17233b;color:#fff;border-radius:12px;z-index:9999";document.body.appendChild(n);setTimeout(function(){n.remove()},3000)});document.addEventListener("click",function(e){var open=e.target.closest("[data-aurora-modal-open]");if(open){var d=open.parentNode.querySelector("dialog");if(d&&d.showModal)d.showModal();}var close=e.target.closest("[data-aurora-modal-close]");if(close){var d=close.closest("dialog");if(d)d.close();}var tab=e.target.closest("[data-aurora-tab]");if(tab){var wrap=tab.closest(".aurora-tabs");wrap.querySelectorAll("[role=tab]").forEach(function(x){x.setAttribute("aria-selected",String(x===tab))});wrap.querySelectorAll("[data-aurora-tab-panel]").forEach(function(p){p.hidden=p.getAttribute("data-aurora-tab-panel")!==tab.getAttribute("data-aurora-tab")})}var a=e.target.closest("[data-aurora-toast],[data-aurora-scroll]");if(!a)return;if(a.hasAttribute("data-aurora-toast")){e.preventDefault();var n=document.createElement("div");n.textContent=a.getAttribute("data-aurora-toast");n.style.cssText="position:fixed;right:20px;bottom:20px;padding:12px 18px;background:#17233b;color:#fff;border-radius:12px;z-index:9999";document.body.appendChild(n);setTimeout(function(){n.remove()},2600)}if(a.hasAttribute("data-aurora-scroll")){e.preventDefault();var t=document.getElementById(a.getAttribute("data-aurora-scroll"));if(t)t.scrollIntoView({behavior:"smooth"})}});'});
    files.push({name:'aurora-project.json',data:JSON.stringify(project,null,2)});
    files.push({name:'README.txt',data:'Aurora UI 4.7 multi-page export. Open any HTML page. Navigation links connect project pages. Shared responsive styles, interactions and JSON data bindings are included.'});
    return files;
  }
  function crc32(bytes){var c=0xffffffff;for(var i=0;i<bytes.length;i++){c^=bytes[i];for(var j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
  function zip(files){var enc=new TextEncoder(),locals=[],centrals=[],offset=0;files.forEach(function(file){var name=enc.encode(file.name),data=enc.encode(file.data),crc=crc32(data),local=new Uint8Array(30+name.length+data.length),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.set(name,30);local.set(data,30+name.length);locals.push(local);var central=new Uint8Array(46+name.length),cv=new DataView(central.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);central.set(name,46);centrals.push(central);offset+=local.length;});var size=centrals.reduce(function(a,b){return a+b.length;},0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,size,true);ev.setUint32(16,offset,true);return new Blob(locals.concat(centrals,[end]),{type:'application/zip'});}
  var bundleButton=root.querySelector('[data-a45-export-bundle]');if(bundleButton)bundleButton.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();var blob=zip(pageFiles()),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='aurora-ui-project-v4.8.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1500);say('Многостраничный проект собран в ZIP.');},true);
  var saveButton=document.querySelector('[data-a43-save]');if(saveButton)saveButton.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();persist();say('Весь проект со страницами сохранён локально.');},true);
  // Restore the complete 4.6 project after the 4.5 single-page compatibility loader has run.
  try{var saved=localStorage.getItem('aurora-project-v47')||localStorage.getItem('aurora-project-v46');if(saved){var parsed=JSON.parse(saved);if(parsed&&Array.isArray(parsed.pages)&&parsed.pages.length&&parsed.pages.length<=100){project=parsed;project.data=project.data&&typeof project.data==='object'?project.data:{};project.pages=project.pages.slice(0,100);if(!project.pages.some(function(p){return p.id===project.current;}))project.current=project.pages[0].id;api.loadConfig(current().config);}}var gs=localStorage.getItem('aurora-global-components-v46');if(gs){var list=JSON.parse(gs);if(Array.isArray(list))globals=list.slice(0,40);}}catch(e){say('Не удалось восстановить проект 4.6; открыт текущий документ.');}
  readTokens();drawPages();refreshGlobalSelect();syncActionEditor();
  var priorGet=api.getConfig;api.getConfig=function(){var c=priorGet();c.version='4.8.0';c.tokens=clone(project.tokens);c.project={current:project.current,pages:project.pages.map(function(p){return{id:p.id,name:p.name};})};return c;};
  api.getProject=function(){saveCurrent();return clone(project);};
  api.setProjectData=function(data){project.data=data&&typeof data==='object'&&!Array.isArray(data)?clone(data):{};persist();};
  api.replaceProjectPages=function(pages){if(!Array.isArray(pages)||!pages.length||pages.length>100)throw new Error('Недопустимый список страниц');project.pages=clone(pages);if(!project.pages.some(function(p){return p.id===project.current;}))project.current=project.pages[0].id;api.loadConfig(current().config);drawPages();persist();};
  api.addPage=function(name){nameInput.value=name||'';platform.querySelector('[data-a46-page-add]').click();};
  api.switchPage=switchPage;api.saveProject=persist;api.getGlobalComponents=function(){return clone(globals);};
  persist();
})();


/* Aurora UI 4.7 — linked global components and project JSON data bindings. */
(function(){
  'use strict';
  var root=document.querySelector('[data-a42-builder]'),platform=document.querySelector('[data-a46-platform]');
  if(!root||!platform||!window.Aurora||!window.Aurora.builder)return;
  var api=window.Aurora.builder,select=platform.querySelector('[data-a46-global-select]'),dataInput=platform.querySelector('[data-a47-data]'),status=platform.querySelector('[data-a46-status]');
  var baseGetProject=api.getProject;
  var project=baseGetProject?baseGetProject.call(api):null;
  if(!project){try{project=JSON.parse(localStorage.getItem('aurora-project-v46')||'null');}catch(e){project=null;}}
  if(!project||!Array.isArray(project.pages))return;
  project.version='4.8.0';project.data=project.data&&typeof project.data==='object'?project.data:{};
  var globals=[];try{var raw=localStorage.getItem('aurora-global-components-v46');globals=raw?JSON.parse(raw):[];}catch(e){globals=[];}if(!Array.isArray(globals))globals=[];
  function say(s){if(status)status.textContent=s;}
  function clone(x){return JSON.parse(JSON.stringify(x));}
  function uid(){return 'node-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
  function walk(list,fn){(list||[]).forEach(function(n,i){fn(n,list,i);if(n.children)walk(n.children,fn);});}
  function find(list,id){var out=null;walk(list,function(n){if(n.id===id)out=n;});return out;}
  function selectedNode(){var el=root.querySelector('[data-a44-node].is-selected');var id=el&&el.getAttribute('data-a44-node');var c=api.getConfig();return id?find(c.components,id):null;}
  function refresh(){select.innerHTML=globals.length?globals.map(function(g,i){return '<option value="'+i+'">'+String(g.name||'Компонент '+(i+1)).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);})+'</option>';}).join(''):'<option value="">Нет сохранённых компонентов</option>';}
  function persist(){try{if(baseGetProject){var fresh=baseGetProject.call(api);if(fresh&&Array.isArray(fresh.pages)){project.pages=fresh.pages;project.current=fresh.current;project.tokens=fresh.tokens||project.tokens;project.data=fresh.data&&typeof fresh.data==='object'?fresh.data:project.data;}}var c=api.getConfig();var p=project.pages.find(function(x){return x.id===project.current;});if(p)p.config=c;localStorage.setItem('aurora-project-v46',JSON.stringify(project));localStorage.setItem('aurora-project-v47',JSON.stringify(project));localStorage.setItem('aurora-global-components-v46',JSON.stringify(globals));}catch(e){say('Не удалось сохранить: '+e.message);}}
  function rekey(n){n.id=uid();(n.children||[]).forEach(rekey);}
  platform.querySelector('[data-a46-global-save]').addEventListener('click',function(){try{var stored=JSON.parse(localStorage.getItem('aurora-global-components-v46')||'[]');if(Array.isArray(stored))globals=stored;refresh();}catch(e){say('Не удалось перечитать библиотеку компонентов.');}},false);
  platform.querySelector('[data-a47-global-linked]').addEventListener('click',function(){var g=globals[Number(select.value)];if(!g){say('Сначала выберите мастер-компонент.');return;}var c=api.getConfig(),node=clone(g.node);rekey(node);node.auroraGlobalId=g.id;c.components.push(node);api.loadConfig(c);persist();say('Добавлен связанный экземпляр. Он будет обновляться вместе с мастером.');});
  platform.querySelector('[data-a47-global-update]').addEventListener('click',function(){var g=globals[Number(select.value)],node=selectedNode();if(!g||!node){say('Выберите мастер в списке и элемент на холсте.');return;}var source=clone(node);delete source.auroraGlobalId;g.node=source;var count=0;project.pages.forEach(function(page){walk(page.config.components,function(n,list,index){if(n.auroraGlobalId===g.id){var id=n.id,replacement=clone(source);replacement.id=id;replacement.auroraGlobalId=g.id;list[index]=replacement;count++;}});});if(api.replaceProjectPages)api.replaceProjectPages(project.pages);var current=project.pages.find(function(p){return p.id===project.current;});if(current){api.loadConfig(current.config);}persist();say('Мастер обновлён. Связанных экземпляров: '+count+'.');});
  function safeData(value,depth){if(depth>8)throw new Error('Глубина JSON ограничена 8 уровнями');if(value===null||typeof value==='boolean'||typeof value==='number')return value;if(typeof value==='string')return value.slice(0,5000);if(Array.isArray(value)){if(value.length>200)throw new Error('В массиве допускается не более 200 элементов');return value.map(function(v){return safeData(v,depth+1);});}if(typeof value==='object'){var keys=Object.keys(value);if(keys.length>100)throw new Error('В объекте допускается не более 100 ключей');var out={};keys.forEach(function(k){if(k.length>80)throw new Error('Слишком длинное имя ключа');out[k]=safeData(value[k],depth+1);});return out;}throw new Error('JSON содержит неподдерживаемый тип данных');}
  dataInput.value=JSON.stringify(project.data,null,2);
  platform.querySelector('[data-a47-data-apply]').addEventListener('click',function(){try{var parsed=JSON.parse(dataInput.value||'{}');if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')throw new Error('Корневое значение должно быть JSON-объектом');project.data=safeData(parsed,0);if(api.setProjectData)api.setProjectData(project.data);persist();say('Источник данных применён. Доступно ключей верхнего уровня: '+Object.keys(project.data).length+'.');}catch(e){say('Ошибка JSON: '+e.message);}});
  api.getProject=function(){persist();return clone(project);};
  var originalSave=api.saveProject;api.saveProject=function(){persist();if(originalSave)originalSave();};
  var saveButton=document.querySelector('[data-a43-save]');if(saveButton)saveButton.addEventListener('click',persist,true);
  // Exported text placeholders are resolved with text nodes only, never innerHTML.
  var bundleButton=root.querySelector('[data-a45-export-bundle]');if(bundleButton){bundleButton.addEventListener('click',function(){persist();},true);}
  var downloadProject=api.exportProject;api.getData=function(){return clone(project.data);};var baseSetProjectData=api.setProjectData;api.setProjectData=function(data){project.data=data&&typeof data==='object'&&!Array.isArray(data)?clone(data):{};if(baseSetProjectData)baseSetProjectData.call(api,project.data);persist();return clone(project.data);};api.getLinkedComponents=function(){return clone(globals);};
  refresh();persist();
  window.Aurora.version='4.8.0';window.Aurora.builder.version='4.8.0';
})();


/* Aurora UI 4.8 — interactive components, REST data loading and live data preview. */
(function(){
  'use strict';
  var root=document.querySelector('[data-a42-builder]'),platform=document.querySelector('[data-a46-platform]');
  if(!root||!platform||!window.Aurora||!window.Aurora.builder)return;
  var api=window.Aurora.builder,status=platform.querySelector('[data-a46-status]'),urlInput=platform.querySelector('[data-a48-api-url]'),methodInput=platform.querySelector('[data-a48-api-method]'),keyInput=platform.querySelector('[data-a48-api-key]'),bodyInput=platform.querySelector('[data-a48-api-body]'),schemaInput=platform.querySelector('[data-a48-schema]'),previewButton=platform.querySelector('[data-a48-preview]');
  function say(message){if(status)status.textContent=message;}
  function clone(value){return JSON.parse(JSON.stringify(value));}
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);});}
  function walk(list,fn){(list||[]).forEach(function(n){fn(n);if(n.children)walk(n.children,fn);});}
  function selected(){var el=root.querySelector('[data-a44-node].is-selected');var id=el&&el.getAttribute('data-a44-node'),found=null;if(!id)return null;walk(api.getConfig().components,function(n){if(n.id===id)found=n;});return found;}
  var endpoint={url:'',method:'GET',key:'apiData',body:'{}'};
  try{var saved=JSON.parse(localStorage.getItem('aurora-api-v48')||'null');if(saved&&typeof saved==='object')endpoint=saved;}catch(e){}
  urlInput.value=endpoint.url||'';methodInput.value=endpoint.method||'GET';keyInput.value=endpoint.key||'apiData';bodyInput.value=endpoint.body||'{}';
  function saveEndpoint(){endpoint={url:urlInput.value.trim(),method:methodInput.value==='POST'?'POST':'GET',key:keyInput.value.trim().replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40)||'apiData',body:bodyInput.value.slice(0,10000)};try{localStorage.setItem('aurora-api-v48',JSON.stringify(endpoint));}catch(e){say('Не удалось сохранить настройки API.');}}
  [urlInput,methodInput,keyInput,bodyInput].forEach(function(el){el.addEventListener('change',saveEndpoint);});
  platform.querySelector('[data-a48-api-test]').addEventListener('click',async function(){
    saveEndpoint();var u;try{u=new URL(endpoint.url);if(u.protocol!=='https:'||u.username||u.password)throw new Error('Разрешены только HTTPS URL без встроенных логина и пароля.');}catch(e){say('Адрес API: '+e.message);return;}
    var options={method:endpoint.method,mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Accept':'application/json'}};
    if(endpoint.method==='POST'){try{var body=JSON.parse(endpoint.body||'{}');if(!body||Array.isArray(body)||typeof body!=='object')throw new Error('Тело должно быть JSON-объектом.');options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}catch(e){say('Ошибка тела POST: '+e.message);return;}}
    var controller=typeof AbortController!=='undefined'?new AbortController():null;if(controller)options.signal=controller.signal;var timer=controller?setTimeout(function(){controller.abort();},10000):null;
    say('Выполняется запрос к API…');try{var response=await fetch(u.href,options);if(!response.ok)throw new Error('HTTP '+response.status);var raw=await response.text();if(raw.length>1000000)throw new Error('Ответ превышает 1 МБ.');var data=JSON.parse(raw);var projectData=api.getData?api.getData():{};projectData=projectData&&typeof projectData==='object'?projectData:{};projectData[endpoint.key]=data;if(api.setProjectData)api.setProjectData(projectData);saveEndpoint();say('Данные загружены в ключ «'+endpoint.key+'». Размер ответа: '+raw.length+' символов.');}catch(e){say('Ошибка API: '+(e.name==='AbortError'?'превышено время ожидания':e.message)+' · Проверьте CORS и доступность endpoint.');}finally{if(timer)clearTimeout(timer);}
  });
  var previewOn=false;
  function valueAt(path,data){var v=data||{};String(path||'').split('.').filter(Boolean).forEach(function(k){v=v&&typeof v==='object'?v[k]:undefined;});return v;}
  function resolve(value,data){return String(value==null?'':value).replace(/\{\{\s*([a-zA-Z0-9_.-]{1,100})\s*\}\}/g,function(token,key){var v=valueAt(key,data);return v===undefined||v===null?token:String(v);});}
  function setPreview(on){previewOn=!!on;var data=api.getData?api.getData():{},config=api.getConfig();root.querySelectorAll('[data-a44-node]').forEach(function(el){var id=el.getAttribute('data-a44-node'),node=null;walk(config.components,function(n){if(n.id===id)node=n;});if(!node)return;el.querySelectorAll('[data-a44-edit]').forEach(function(target){var field=target.getAttribute('data-a44-edit');if(on){if(!target.hasAttribute('data-a48-original'))target.setAttribute('data-a48-original',target.textContent);target.textContent=resolve(node[field],data);target.contentEditable='false';}else{var original=target.getAttribute('data-a48-original');if(original!==null){target.textContent=original;target.removeAttribute('data-a48-original');}target.contentEditable='true';}});if(node.type==='repeat'){var list=el.querySelector('.aurora-repeat-items');if(list){if(on){if(!list.hasAttribute('data-a48-original'))list.setAttribute('data-a48-original',list.innerHTML);var arr=valueAt(node.schema&&node.schema.source||node.text,data);list.replaceChildren();(Array.isArray(arr)?arr:[]).slice(0,100).forEach(function(item){var card=document.createElement('article'),title=document.createElement('b'),desc=document.createElement('p');title.textContent=item&&typeof item==='object'?(item.title||item.name||item.label||''):(item==null?'':String(item));desc.textContent=item&&typeof item==='object'?(item.description||item.text||''):'';card.appendChild(title);card.appendChild(desc);list.appendChild(card);});}else if(list.hasAttribute('data-a48-original')){list.innerHTML=list.getAttribute('data-a48-original');list.removeAttribute('data-a48-original');}}}if(node.type==='table'){var tbody=el.querySelector('tbody');if(tbody){if(on){if(!tbody.hasAttribute('data-a48-original'))tbody.setAttribute('data-a48-original',tbody.innerHTML);var rows=valueAt(node.schema&&node.schema.source||node.text,data),cols=node.schema&&node.schema.columns||[];tbody.replaceChildren();(Array.isArray(rows)?rows:[]).slice(0,100).forEach(function(row){var tr=document.createElement('tr');cols.forEach(function(col){var td=document.createElement('td');td.textContent=row&&typeof row==='object'?(row[col]==null?'':String(row[col])):'';tr.appendChild(td);});tbody.appendChild(tr);});}else if(tbody.hasAttribute('data-a48-original')){tbody.innerHTML=tbody.getAttribute('data-a48-original');tbody.removeAttribute('data-a48-original');}}}});previewButton.setAttribute('aria-pressed',String(on));previewButton.textContent='Предпросмотр данных: '+(on?'вкл.':'выкл.');say(on?'Включён предпросмотр с текущими JSON/API-данными.':'Предпросмотр данных выключен.');}
  previewButton.addEventListener('click',function(){setPreview(!previewOn);});
  platform.querySelector('[data-a48-schema-apply]').addEventListener('click',function(){var n=selected();if(!n){say('Выберите интерактивный компонент на холсте.');return;}if(!['form','repeat','table','tabs','modal'].includes(n.type)){say('Схема применяется к form, repeat, table, tabs или modal.');return;}try{var schema=JSON.parse(schemaInput.value||'{}');if(!schema||Array.isArray(schema)||typeof schema!=='object')throw new Error('Нужен JSON-объект.');if(Array.isArray(schema.fields)&&schema.fields.length>12)throw new Error('Не более 12 полей формы.');if(Array.isArray(schema.columns)&&schema.columns.length>8)throw new Error('Не более 8 колонок таблицы.');if(schema.source!==undefined&&!/^[a-zA-Z0-9_.-]{1,100}$/.test(schema.source))throw new Error('Некорректный путь к данным.');var config=api.getConfig();function update(list){list.forEach(function(x){if(x.id===n.id)x.schema=schema;if(x.children)update(x.children);});}update(config.components);api.loadConfig(config);say('Схема компонента сохранена.');}catch(e){say('Ошибка схемы: '+e.message);}});
  function refreshSchema(){var n=selected();schemaInput.value=n?JSON.stringify(n.schema||{},null,2):'{}';}
  root.addEventListener('click',function(e){if(e.target.closest('[data-a44-node]'))window.setTimeout(refreshSchema,0);});
  platform.querySelectorAll('[data-a48-add]').forEach(function(button){button.addEventListener('click',function(){var type=button.getAttribute('data-a48-add'),config=api.getConfig(),node={id:'node-v48-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),type:type,title:({form:'Форма обратной связи',repeat:'Список записей',table:'Таблица данных',tabs:'Информация',modal:'Дополнительная информация'})[type],text:({form:'',repeat:'items',table:'items',tabs:'Обзор|Детали|Отзывы',modal:'Дополнительная информация'})[type],schema:{fields:type==='form'?[{name:'name',label:'Имя',type:'text',required:true},{name:'email',label:'Email',type:'email',required:true}]:[],columns:type==='table'?['name','status']:[],source:'items',submitLabel:'Отправить'},style:{desktop:{},tablet:{},mobile:{}}};config.components.push(node);api.loadConfig(config);window.setTimeout(function(){var target=root.querySelector('[data-a44-node="'+node.id+'"]');if(target)target.click();if(api.saveProject)api.saveProject();refreshSchema();},0);say('Добавлен компонент «'+type+'». Настройте его схему справа.');});});
  window.Aurora.version='4.8.0';api.version='4.8.0';api.getApiEndpoint=function(){return clone(endpoint);};api.setApiEndpoint=function(value){if(!value||typeof value!=='object')throw new Error('Некорректная конфигурация API');urlInput.value=String(value.url||'');methodInput.value=value.method==='POST'?'POST':'GET';keyInput.value=String(value.key||'apiData');bodyInput.value=String(value.body||'{}');saveEndpoint();};
})();


/* Aurora UI 4.9 — app workflows, local CRUD collections and REST client. */
(function(){
  'use strict';
  if(!window.Aurora)return;
  var platform=document.querySelector('[data-a46-platform]'),api=window.Aurora.builder||null;
  var status=platform&&platform.querySelector('[data-a46-status]');
  function say(message){if(status)status.textContent=message;}
  function clone(value){return JSON.parse(JSON.stringify(value));}
  function validName(value){var n=String(value||'').trim();if(!/^[A-Za-z0-9_-]{1,40}$/.test(n))throw new Error('Имя коллекции: 1–40 символов A–Z, цифры, _ или -.');return n;}
  function safe(value,depth){if(depth>8)throw new Error('Максимальная глубина записи — 8 уровней.');if(value===null||typeof value==='boolean'||typeof value==='number')return value;if(typeof value==='string')return value.slice(0,5000);if(Array.isArray(value)){if(value.length>500)throw new Error('Не более 500 элементов в массиве.');return value.map(function(v){return safe(v,depth+1);});}if(typeof value==='object'){var keys=Object.keys(value);if(keys.length>100)throw new Error('Не более 100 полей в объекте.');var out={};keys.forEach(function(k){if(k==='__proto__'||k==='constructor'||k==='prototype')return;out[k.slice(0,80)]=safe(value[k],depth+1);});return out;}throw new Error('Неподдерживаемый тип данных.');}
  var STORAGE='aurora-collections-v49';
  function read(){try{var d=JSON.parse(localStorage.getItem(STORAGE)||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{};}catch(e){return{};}}
  function write(data){var raw=JSON.stringify(data);if(raw.length>1500000)throw new Error('Хранилище коллекций ограничено 1,5 МБ.');localStorage.setItem(STORAGE,raw);}
  var dataApi={all:function(collection){var n=validName(collection),d=read();return clone(Array.isArray(d[n])?d[n]:[]);},find:function(collection,id){return this.all(collection).find(function(row){return String(row.id)===String(id);})||null;},create:function(collection,record){var n=validName(collection),d=read(),a=Array.isArray(d[n])?d[n]:[],r=safe(record||{},0);if(!r.id)r.id='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);a.push(r);d[n]=a.slice(-500);write(d);return clone(r);},update:function(collection,id,patch){var n=validName(collection),d=read(),a=Array.isArray(d[n])?d[n]:[],i=a.findIndex(function(row){return String(row.id)===String(id);});if(i<0)return null;var next=safe(Object.assign({},a[i],patch||{},{id:a[i].id}),0);a[i]=next;d[n]=a;write(d);return clone(next);},remove:function(collection,id){var n=validName(collection),d=read(),a=Array.isArray(d[n])?d[n]:[],next=a.filter(function(row){return String(row.id)!==String(id);}),changed=next.length!==a.length;d[n]=next;write(d);return changed;}};
  window.Aurora.data=dataApi;
  var appState={};window.Aurora.getState=function(key){return appState[key];};window.Aurora.setState=function(key,value){if(!/^[A-Za-z0-9_.-]{1,80}$/.test(String(key)))throw new Error('Некорректный ключ состояния.');appState[key]=value;document.dispatchEvent(new CustomEvent('aurora:statechange',{detail:{key:key,value:value}}));return value;};
  window.Aurora.request=async function(options){var o=options||{},u;try{u=new URL(o.url);}catch(e){throw new Error('Некорректный URL API.');}if(u.protocol!=='https:'||u.username||u.password)throw new Error('Разрешены только HTTPS URL без встроенных учётных данных.');var method=['GET','POST','PUT','PATCH','DELETE'].includes(String(o.method||'GET').toUpperCase())?String(o.method||'GET').toUpperCase():'GET',controller=new AbortController(),timer=setTimeout(function(){controller.abort();},10000),init={method:method,mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,headers:{Accept:'application/json'}};if(method!=='GET'&&method!=='DELETE'){init.headers['Content-Type']='application/json';init.body=JSON.stringify(o.body===undefined?{}:safe(o.body,0));}try{var response=await fetch(u.href,init);if(!response.ok)throw new Error('HTTP '+response.status);var raw=await response.text();if(raw.length>1000000)throw new Error('Ответ превышает 1 МБ.');return raw?JSON.parse(raw):null;}finally{clearTimeout(timer);}};
  window.Aurora.runAction=function(action,context){var a=action&&typeof action==='object'?action:{},ctx=context||{};switch(a.type){case'toast':document.dispatchEvent(new CustomEvent('aurora:toast',{detail:{message:String(a.value||'Готово')}}));return true;case'state-set':window.Aurora.setState(a.target||'value',a.value);return true;case'navigate':if(typeof a.value==='string'&&/^[a-zA-Z0-9_./-]+$/.test(a.value)){location.hash=a.value;return true;}return false;case'api-get':case'api-post':return window.Aurora.request({url:a.value,method:a.type==='api-get'?'GET':'POST',body:ctx.body});default:return false;}};
  if(api){api.data=dataApi;api.getCollections=function(){return Object.keys(read());};api.request=window.Aurora.request;api.getState=window.Aurora.getState;api.setState=window.Aurora.setState;api.runAction=window.Aurora.runAction;}
  if(platform&&api){
    var name=platform.querySelector('[data-a49-collection]'),records=platform.querySelector('[data-a49-records]');
    function current(){var n=validName(name.value),d=read();return Array.isArray(d[n])?d[n]:[];}
    platform.querySelector('[data-a49-data-load]').addEventListener('click',function(){try{records.value=JSON.stringify(current(),null,2);say('Коллекция загружена. Записей: '+current().length+'.');}catch(e){say(e.message);}});
    platform.querySelector('[data-a49-data-save]').addEventListener('click',function(){try{var n=validName(name.value),parsed=JSON.parse(records.value||'[]');if(!Array.isArray(parsed))throw new Error('Ожидается JSON-массив записей.');var clean=safe(parsed,0).slice(0,500);var d=read();d[n]=clean;write(d);records.value=JSON.stringify(clean,null,2);say('Коллекция «'+n+'» сохранена. Записей: '+clean.length+'.');}catch(e){say('Ошибка коллекции: '+e.message);}});
    platform.querySelector('[data-a49-data-delete]').addEventListener('click',function(){try{var n=validName(name.value),d=read();if(!Object.prototype.hasOwnProperty.call(d,n)){say('Коллекция не найдена.');return;}delete d[n];write(d);records.value='[]';say('Коллекция «'+n+'» удалена.');}catch(e){say(e.message);}});
    say('Aurora UI 4.9 · коллекции и сценарии готовы');
  }
  window.Aurora.version='4.9.0';if(api)api.version='4.9.0';
})();


/* Aurora UI 5.3 — backend SDK, authentication, RBAC and relational model helpers. */
(function (root) {
  'use strict';
  var A = root.Aurora;
  if (!A) return;
  var config = { baseUrl: '/api', credentials: 'same-origin', timeout: 10000 };
  var currentUser = null;
  var roleRules = {
    admin: { '*': ['read', 'create', 'update', 'delete'] },
    manager: { '*': ['read', 'create', 'update'] },
    user: { profiles: ['read'], catalog: ['read'] }
  };
  function cleanName(value) {
    var name = String(value || '').trim();
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(name)) throw new Error('Invalid resource name.');
    return name;
  }
  function emit(name, detail) {
    if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }
  function configure(options) {
    var next = options || {};
    if (next.baseUrl !== undefined) {
      var base = String(next.baseUrl).trim();
      if (!base || /[\r\n]/.test(base)) throw new Error('Invalid backend base URL.');
      if (base.startsWith('//') || (!base.startsWith('/') && !/^https:\/\//i.test(base))) throw new Error('Use a same-origin path or an HTTPS backend URL.');
      if (/^https?:/i.test(base) && root.location && root.location.protocol === 'https:' && /^http:/i.test(base)) throw new Error('HTTPS pages cannot connect to an HTTP backend.');
      config.baseUrl = base.replace(/\/$/, '');
    }
    if (next.timeout !== undefined) config.timeout = Math.max(1000, Math.min(30000, Number(next.timeout) || 10000));
    if (next.credentials !== undefined) {
      if (next.credentials !== 'same-origin') throw new Error('Aurora 5.0 backend uses same-origin sessions only.');
      config.credentials = 'same-origin';
    }
    if (next.roleRules && typeof next.roleRules === 'object') roleRules = next.roleRules;
    return Object.assign({}, config);
  }
  async function request(path, options) {
    var o = options || {}, controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, config.timeout);
    var headers = Object.assign({ Accept: 'application/json' }, o.headers || {});
    var init = { method: o.method || 'GET', credentials: config.credentials, headers: headers, signal: controller.signal, cache: 'no-store' };
    if (o.body !== undefined) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(o.body); }
    try {
      var response = await fetch(config.baseUrl + path, init);
      var text = await response.text();
      var result = text ? JSON.parse(text) : null;
      if (!response.ok) {
        var error = new Error(result && result.error ? result.error : 'Backend request failed (' + response.status + ').');
        error.status = response.status; error.payload = result; throw error;
      }
      return result;
    } finally { clearTimeout(timer); }
  }
  var auth = {
    register: async function (details) { var result = await request('/auth/register', { method: 'POST', body: details }); currentUser = result.user; emit('aurora:authchange', { user: currentUser }); return currentUser; },
    login: async function (email, password) { var result = await request('/auth/login', { method: 'POST', body: { email: email, password: password } }); currentUser = result.user; emit('aurora:authchange', { user: currentUser }); return currentUser; },
    logout: async function () { await request('/auth/logout', { method: 'POST', body: {} }); currentUser = null; emit('aurora:authchange', { user: null }); return true; },
    me: async function () { try { var result = await request('/auth/me'); currentUser = result.user; } catch (error) { if (error.status === 401) currentUser = null; else throw error; } emit('aurora:authchange', { user: currentUser }); return currentUser; },
    user: function () { return currentUser ? Object.assign({}, currentUser) : null; }
  };
  function collection(name) {
    var resource = cleanName(name), base = '/collections/' + encodeURIComponent(resource);
    return {
      all: async function (params) { var q = new URLSearchParams(params || {}).toString(); return request(base + (q ? '?' + q : '')).then(function (r) { return r.items; }); },
      page: async function (params) { var q = new URLSearchParams(params || {}).toString(); return request(base + (q ? '?' + q : '')); },
      find: async function (id) { var r = await request(base + '/' + encodeURIComponent(String(id))); return r.item; },
      create: async function (record) { var r = await request(base, { method: 'POST', body: record }); emit('aurora:datachange', { collection: resource, action: 'create', item: r.item }); return r.item; },
      update: async function (id, patch) { var r = await request(base + '/' + encodeURIComponent(String(id)), { method: 'PUT', body: patch }); emit('aurora:datachange', { collection: resource, action: 'update', item: r.item }); return r.item; },
      remove: async function (id) { var r = await request(base + '/' + encodeURIComponent(String(id)), { method: 'DELETE' }); emit('aurora:datachange', { collection: resource, action: 'delete', id: id }); return !!r.ok; }
    };
  }
  var permissions = {
    can: function (action, resource, user) {
      var actor = user || currentUser;
      if (!actor || !actor.role) return false;
      var role = roleRules[actor.role] || {}, rules = role[resource] || role['*'] || [];
      return Array.isArray(rules) && (rules.includes(action) || rules.includes('*'));
    },
    setRules: function (rules) { if (!rules || typeof rules !== 'object' || Array.isArray(rules)) throw new Error('Role rules must be an object.'); roleRules = rules; emit('aurora:permissionschange', { rules: roleRules }); }
  };
  var modelDefinitions = Object.create(null);
  var models = {
    define: function (name, definition) {
      var key = cleanName(name), def = definition || {};
      if (def.relations && (typeof def.relations !== 'object')) throw new Error('Model relations must be an object or array.');
      modelDefinitions[key] = { collection: cleanName(def.collection || key), fields: Array.isArray(def.fields) ? def.fields.map(function (field) { return Object.assign({}, field); }) : [], relations: Array.isArray(def.relations) ? def.relations.map(function (relation) { return Object.assign({}, relation); }) : Object.assign({}, def.relations || {}) };
      return models;
    },
    get: function (name) { var def = modelDefinitions[cleanName(name)]; return def ? JSON.parse(JSON.stringify(def)) : null; },
    list: async function () { var result = await request('/models'); (result.items || []).forEach(function (item) { models.define(item.name, item); }); return result.items || []; },
    save: async function (name, definition) { var key = cleanName(name), def = Object.assign({}, definition || {}, { name: key }); var result = await request('/models', { method: 'POST', body: def }); models.define(key, result.item); emit('aurora:modelchange', { action: 'save', model: result.item }); return result.item; },
    update: async function (name, definition) { var key = cleanName(name), result = await request('/models/' + encodeURIComponent(key), { method: 'PUT', body: definition || {} }); models.define(key, result.item); emit('aurora:modelchange', { action: 'update', model: result.item }); return result.item; },
    remove: async function (name) { var key = cleanName(name); await request('/models/' + encodeURIComponent(key), { method: 'DELETE' }); delete modelDefinitions[key]; emit('aurora:modelchange', { action: 'delete', name: key }); return true; },
    data: function (name) {
      var key = cleanName(name), base = '/data/' + encodeURIComponent(key);
      return {
        page: async function (params) { var q = new URLSearchParams(params || {}).toString(); return request(base + (q ? '?' + q : '')); },
        all: async function (params) { var result = await this.page(params); return result.items || []; },
        find: async function (id) { var result = await request(base + '/' + encodeURIComponent(String(id))); return result.item; },
        create: async function (record) { var result = await request(base, { method: 'POST', body: record }); emit('aurora:modeldatachange', { model: key, action: 'create', item: result.item }); return result.item; },
        update: async function (id, patch) { var result = await request(base + '/' + encodeURIComponent(String(id)), { method: 'PUT', body: patch }); emit('aurora:modeldatachange', { model: key, action: 'update', item: result.item }); return result.item; },
        remove: async function (id) { await request(base + '/' + encodeURIComponent(String(id)), { method: 'DELETE' }); emit('aurora:modeldatachange', { model: key, action: 'delete', id: id }); return true; }
      };
    },
    resolve: async function (name, record, relationNames) {
      var def = modelDefinitions[cleanName(name)];
      if (!def || !record || typeof record !== 'object') throw new Error('Unknown model or invalid record.');
      var result = Object.assign({}, record), wanted = relationNames || (Array.isArray(def.relations) ? def.relations.map(function (relation) { return relation.name; }) : Object.keys(def.relations));
      for (var i = 0; i < wanted.length; i++) {
        var relationName = wanted[i], rel = Array.isArray(def.relations) ? def.relations.find(function (item) { return item.name === relationName; }) : def.relations[relationName];
        if (!rel || !['belongsTo', 'hasOne', 'hasMany'].includes(rel.type)) continue;
        var target = rel.model ? models.data(rel.model) : collection(rel.collection);
        if (rel.type === 'belongsTo') result[relationName] = record[rel.foreignKey] == null ? null : await target.find(record[rel.foreignKey]).catch(function () { return null; });
        else {
          var rows = await target.all();
          var matches = rows.filter(function (row) { return String(row[rel.foreignKey]) === String(record.id); });
          result[relationName] = rel.type === 'hasOne' ? (matches[0] || null) : matches;
        }
      }
      return result;
    }
  };
  var backend = { configure: configure, request: request, collection: collection, health: function () { return request('/health'); }, config: function () { return Object.assign({}, config); } };
  A.backend = backend; A.auth = auth; A.permissions = permissions; A.models = models;
  A.version = '5.3.0';
  if (A.builder) { A.builder.backend = backend; A.builder.auth = auth; A.builder.permissions = permissions; A.builder.models = models; }
  if (typeof document !== 'undefined') {
    var panel = document.querySelector('[data-a50-backend]');
    if (panel) {
      var baseInput = panel.querySelector('[data-a50-base]'), status = panel.querySelector('[data-a50-status]'), userLabel = panel.querySelector('[data-a50-user]');
      var rulesInput = panel.querySelector('[data-a50-rules]');
      function say(message) { if (status) status.textContent = message; }
      panel.querySelector('[data-a50-configure]').addEventListener('click', function () { try { configure({ baseUrl: baseInput.value }); say('Backend URL настроен: ' + config.baseUrl); } catch (e) { say(e.message); } });
      panel.querySelector('[data-a50-health]').addEventListener('click', async function () { try { configure({ baseUrl: baseInput.value }); var result = await backend.health(); say('Сервер доступен · API ' + result.version + (result.database ? ' · БД: ' + result.database.driver : '')); } catch (e) { say('Нет соединения: ' + e.message); } });
      panel.querySelector('[data-a50-me]').addEventListener('click', async function () { try { configure({ baseUrl: baseInput.value }); var user = await auth.me(); userLabel.textContent = user ? user.email + ' · ' + user.role : 'Не выполнен вход'; say(user ? 'Сессия подтверждена.' : 'Требуется вход.'); } catch (e) { say(e.message); } });
      panel.querySelector('[data-a50-rules-apply]').addEventListener('click', function () { try { permissions.setRules(JSON.parse(rulesInput.value || '{}')); say('Правила предпросмотра обновлены. Серверные правила задаются отдельно.'); } catch (e) { say('Ошибка правил: ' + e.message); } });
      document.addEventListener('aurora:authchange', function (event) { var user = event.detail.user; userLabel.textContent = user ? user.email + ' · ' + user.role : 'Не выполнен вход'; });
    }
    var studio = document.querySelector('[data-a53-model-studio]');
    if (studio) {
      var modelSelect = studio.querySelector('[data-a53-model-select]'), modelName = studio.querySelector('[data-a53-model-name]');
      var fieldsHost = studio.querySelector('[data-a53-fields]'), relationsInput = studio.querySelector('[data-a53-relations]'), studioStatus = studio.querySelector('[data-a53-model-status]');
      function studioSay(message) { studioStatus.textContent = message; }
      function addField(field) {
        var value = field || { name: '', type: 'string', required: false, unique: false };
        var row = document.createElement('div'); row.className = 'a53-field-row';
        var name = document.createElement('input'); name.placeholder = 'fieldName'; name.maxLength = 40; name.value = value.name || ''; name.setAttribute('aria-label', 'Имя поля');
        var type = document.createElement('select'); type.setAttribute('aria-label', 'Тип поля');
        ['string','text','integer','number','boolean','date','datetime','json'].forEach(function (item) { var option = document.createElement('option'); option.value = item; option.textContent = item; type.appendChild(option); }); type.value = value.type || 'string';
        var requiredLabel = document.createElement('label'), required = document.createElement('input'); required.type = 'checkbox'; required.checked = !!value.required; requiredLabel.append(required, document.createTextNode('Обяз.'));
        var uniqueLabel = document.createElement('label'), unique = document.createElement('input'); unique.type = 'checkbox'; unique.checked = !!value.unique; uniqueLabel.append(unique, document.createTextNode('Уник.'));
        var remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Удалить'; remove.addEventListener('click', function () { row.remove(); });
        row.append(name, type, requiredLabel, uniqueLabel, remove); fieldsHost.appendChild(row);
      }
      function readFields() { return Array.prototype.map.call(fieldsHost.querySelectorAll('.a53-field-row'), function (row) { var controls = row.querySelectorAll('input,select'); return { name: controls[0].value.trim(), type: controls[1].value, required: controls[2].checked, unique: controls[3].checked }; }).filter(function (field) { return field.name; }); }
      async function refreshModels() { var items = await models.list(); modelSelect.replaceChildren(); var empty = document.createElement('option'); empty.value = ''; empty.textContent = 'Новая модель'; modelSelect.appendChild(empty); items.forEach(function (item) { var option = document.createElement('option'); option.value = item.name; option.textContent = item.name; modelSelect.appendChild(option); }); studioSay('Моделей: ' + items.length); }
      studio.querySelector('[data-a53-field-add]').addEventListener('click', function () { addField(); });
      studio.querySelector('[data-a53-model-list]').addEventListener('click', function () { refreshModels().catch(function (error) { studioSay(error.message); }); });
      studio.querySelector('[data-a53-model-load]').addEventListener('click', async function () { try { var key = modelSelect.value; if (!key) throw new Error('Выберите модель.'); var item = await request('/models/' + encodeURIComponent(key)); modelName.value = item.item.name; fieldsHost.replaceChildren(); (item.item.fields || []).filter(function (field) { return !['createdAt','updatedAt'].includes(field.name); }).forEach(addField); relationsInput.value = JSON.stringify(item.item.relations || [], null, 2); studioSay('Модель загружена: ' + key); } catch (error) { studioSay(error.message); } });
      studio.querySelector('[data-a53-model-save]').addEventListener('click', async function () { try { var key = cleanName(modelName.value); var relations = JSON.parse(relationsInput.value || '[]'); if (!Array.isArray(relations)) throw new Error('Связи должны быть JSON-массивом.'); var definition = { fields: readFields(), relations: relations }; var exists = Array.prototype.some.call(modelSelect.options, function (option) { return option.value === key; }); var item = exists ? await models.update(key, definition) : await models.save(key, definition); await refreshModels(); modelSelect.value = key; studioSay('Сохранено: ' + item.name + '. При SQL-подключении физическая схема синхронизируется автоматически.'); } catch (error) { studioSay(error.message); } });
      studio.querySelector('[data-a53-model-delete]').addEventListener('click', async function () { try { var key = modelSelect.value || cleanName(modelName.value); if (!key) throw new Error('Выберите модель.'); await models.remove(key); modelName.value = ''; fieldsHost.replaceChildren(); relationsInput.value = '[]'; await refreshModels(); studioSay('Метаданные модели удалены. Физическая таблица сохранена для защиты данных.'); } catch (error) { studioSay(error.message); } });
      refreshModels().catch(function (error) { studioSay(error.message + ' · Войдите как admin и проверьте SQL-подключение.'); });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);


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
