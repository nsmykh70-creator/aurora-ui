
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
