/* Aurora UI 5.4.0 — Data Explorer: CRUD через REST-слой, типизированные формы, пагинация 25/стр, поиск */
(function (root) {
  'use strict';
  if (typeof document === 'undefined') return;

  var Aurora = root.Aurora;
  var esc = Aurora.escapeHtml;

  function fieldByName(model, name) {
    for (var i = 0; i < model.fields.length; i++) {
      if (model.fields[i].name === name) return model.fields[i];
    }
    return null;
  }

  function DataExplorer(container, options) {
    options = options || {};
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) throw new Error('DataExplorer: контейнер не найден');
    this.options = options;
    this.state = { model: options.model || 'users', page: 1, perPage: 25, search: '' };
    this.lookups = {};
    this.counts = {};
    this._last = null;
    this._build();
    var self = this;
    this._reloadAll().then(function () { self._render(); });
  }

  /* ---------- каркас ---------- */

  DataExplorer.prototype._build = function () {
    var self = this;
    this.container.innerHTML =
      '<div class="dx">' +
      '<aside class="dx-nav">' +
      '<div class="dx-nav__title">Модели</div>' +
      '<div class="dx-nav__list"></div>' +
      '</aside>' +
      '<div class="dx-main">' +
      '<div class="dx-toolbar">' +
      '<h3 class="dx-title"></h3>' +
      '<div class="aur-search"><span class="aur-search__ic">' + Aurora.icon('search', 16) + '</span>' +
      '<input type="search" class="aur-input dx-search" placeholder="Поиск по записям…" aria-label="Поиск по записям"></div>' +
      '<button type="button" class="aur-btn aur-btn--primary aur-btn--sm dx-create">' + Aurora.icon('plus', 16) + ' Создать</button>' +
      '<button type="button" class="aur-btn aur-btn--ghost aur-btn--sm dx-refresh" aria-label="Обновить">' + Aurora.icon('refresh', 16) + '</button>' +
      '</div>' +
      '<div class="dx-table-wrap"><table class="aur-table dx-table"><thead></thead><tbody class="dx-tbody"></tbody></table></div>' +
      '<div class="dx-statusbar"><span class="dx-total"></span><div class="dx-pager"></div></div>' +
      '</div>' +
      '</div>';

    this.el = {
      navList: this.container.querySelector('.dx-nav__list'),
      title: this.container.querySelector('.dx-title'),
      search: this.container.querySelector('.dx-search'),
      create: this.container.querySelector('.dx-create'),
      refresh: this.container.querySelector('.dx-refresh'),
      tableWrap: this.container.querySelector('.dx-table-wrap'),
      thead: this.container.querySelector('.dx-table thead'),
      tbody: this.container.querySelector('.dx-tbody'),
      total: this.container.querySelector('.dx-total'),
      pager: this.container.querySelector('.dx-pager')
    };

    this.el.search.addEventListener('input', Aurora.debounce(function () {
      self.state.search = self.el.search.value.trim();
      self.state.page = 1;
      self._render();
    }, 300));

    this.el.create.addEventListener('click', function () {
      var role = Aurora.Data.Auth.user.role;
      if (!Aurora.Data.RBAC.can(role, 'create')) {
        Aurora.toast('Создание недоступно: требуется роль editor или admin (текущая роль: ' + role + ')', 'warning');
        return;
      }
      self._openForm(null);
    });

    this.el.refresh.addEventListener('click', function () { self.refresh(); });

    this.el.navList.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-model]');
      if (btn) self.selectModel(btn.getAttribute('data-model'));
    });

    this.el.tbody.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn || btn.disabled) return;
      var id = btn.getAttribute('data-id');
      var rec = (self._last && self._last.items || []).find(function (r) { return String(r.id) === String(id); });
      if (!rec) return;
      if (btn.getAttribute('data-act') === 'edit') self._openForm(rec);
      else self._remove(rec);
    });

    this.el.pager.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-page]');
      if (!btn || btn.disabled) return;
      self.state.page = parseInt(btn.getAttribute('data-page'), 10);
      self._render();
    });
  };

  /* ---------- справочники связей ---------- */

  DataExplorer.prototype._reloadAll = function () {
    var self = this;
    var names = Object.keys(Aurora.Data.models);
    return Promise.all(names.map(function (n) { return self._loadLookup(n); }));
  };

  DataExplorer.prototype._loadLookup = function (name) {
    var self = this;
    return Aurora.Data.api.list(name, { perPage: 100 }).then(function (res) {
      var map = {};
      res.items.forEach(function (r) { map[r.id] = r; });
      self.lookups[name] = map;
      self.counts[name] = res.total;
    }).catch(function () {
      self.lookups[name] = {};
    });
  };

  DataExplorer.prototype._title = function (name, rec) {
    var model = Aurora.Data.models[name];
    var tf = model.titleField;
    var v = tf && rec[tf] !== undefined && rec[tf] !== null ? String(rec[tf]) : '';
    if (!v) return '#' + rec.id;
    return v.length > 48 ? v.slice(0, 48) + '…' : v;
  };

  /* ---------- навигация по моделям ---------- */

  DataExplorer.prototype.selectModel = function (name) {
    if (!Aurora.Data.models[name]) return;
    this.state = { model: name, page: 1, perPage: 25, search: '' };
    this.el.search.value = '';
    this._render();
  };

  DataExplorer.prototype.refresh = function () {
    var self = this;
    this._loadLookup(this.state.model).then(function () { self._render(); });
  };

  /* ---------- таблица ---------- */

  DataExplorer.prototype._renderNav = function () {
    var self = this;
    var html = Object.keys(Aurora.Data.models).map(function (name) {
      var m = Aurora.Data.models[name];
      var c = self.counts[name];
      return '<button type="button" class="dx-nav__btn' + (name === self.state.model ? ' is-active' : '') + '" data-model="' + esc(name) + '">' +
        '<span>' + esc(m.title) + '</span>' +
        '<span class="dx-nav__count">' + (c === undefined ? '…' : c) + '</span>' +
        '</button>';
    }).join('');
    this.el.navList.innerHTML = html;
  };

  DataExplorer.prototype._render = function () {
    var self = this;
    var model = Aurora.Data.models[this.state.model];
    this._renderNav();
    this.el.title.textContent = model.name + ' — ' + model.title;

    var cols = model.fields.filter(function (f) { return !f.primary; }).slice(0, 5);
    this.el.thead.innerHTML = '<tr>' +
      cols.map(function (f) { return '<th>' + esc(f.label) + '</th>'; }).join('') +
      '<th class="dx-th-actions">Действия</th></tr>';
    this.el.tbody.innerHTML = '<tr><td colspan="' + (cols.length + 1) + '"><div class="aur-skeleton" style="height:14px;max-width:280px"></div></td></tr>';
    this.el.total.textContent = 'Загрузка…';
    this.el.pager.innerHTML = '';

    Aurora.Data.api.list(this.state.model, { page: this.state.page, perPage: this.state.perPage, search: this.state.search })
      .then(function (res) {
        self.counts[self.state.model] = res.total;
        self._last = res;
        self._renderNav();

        var canUpdate = Aurora.Data.RBAC.can(Aurora.Data.Auth.user.role, 'update');
        var canRemove = Aurora.Data.RBAC.can(Aurora.Data.Auth.user.role, 'remove');
        var rowsHtml = res.items.map(function (rec) {
          var cells = cols.map(function (f) { return '<td>' + self._cell(f, rec) + '</td>'; }).join('');
          return '<tr>' + cells +
            '<td><div class="dx-actions">' +
            '<button type="button" class="dx-icon-btn" data-act="edit" data-id="' + esc(rec.id) + '" aria-label="Редактировать" title="' + (canUpdate ? 'Редактировать' : 'Требуется роль editor') + '"' + (canUpdate ? '' : ' disabled') + '>' + Aurora.icon('pencil', 15) + '</button>' +
            '<button type="button" class="dx-icon-btn dx-icon-btn--danger" data-act="remove" data-id="' + esc(rec.id) + '" aria-label="Удалить" title="' + (canRemove ? 'Удалить' : 'Требуется роль admin') + '"' + (canRemove ? '' : ' disabled') + '>' + Aurora.icon('trash', 15) + '</button>' +
            '</div></td></tr>';
        }).join('');
        if (!res.items.length) {
          rowsHtml = '<tr><td colspan="' + (cols.length + 1) + '" class="dx-empty">' + (self.state.search ? 'По запросу «' + esc(self.state.search) + '» ничего не найдено' : 'Записей пока нет') + '</td></tr>';
        }
        self.el.tbody.innerHTML = rowsHtml;

        var from = res.total === 0 ? 0 : (res.page - 1) * res.perPage + 1;
        var to = Math.min(res.page * res.perPage, res.total);
        self.el.total.textContent = 'Всего: ' + res.total + (self.state.search ? ' · поиск: «' + self.state.search + '»' : '') + ' · показаны ' + from + '–' + to + ' по ' + res.perPage;

        var prev = '<button type="button" class="dx-page-btn" data-page="' + (res.page - 1) + '"' + (res.page <= 1 ? ' disabled' : '') + ' aria-label="Предыдущая страница">' + Aurora.icon('chevron-left', 15) + '</button>';
        var label = '<span class="dx-page-label">Стр. ' + res.page + ' из ' + res.pages + '</span>';
        var next = '<button type="button" class="dx-page-btn" data-page="' + (res.page + 1) + '"' + (res.page >= res.pages ? ' disabled' : '') + ' aria-label="Следующая страница">' + Aurora.icon('chevron-right', 15) + '</button>';
        self.el.pager.innerHTML = prev + label + next;
      })
      .catch(function (e) {
        self.el.tbody.innerHTML = '<tr><td colspan="' + (cols.length + 1) + '" class="dx-empty">Ошибка API: ' + esc(e.message) + '</td></tr>';
        self.el.total.textContent = '';
      });
  };

  DataExplorer.prototype._cell = function (f, rec) {
    var v = rec[f.name];
    if (v === null || v === undefined || v === '') return '<span class="dx-empty">—</span>';
    if (f.references) {
      var src = this.lookups[f.references] || {};
      var target = src[v];
      var label = target ? this._title(f.references, target) : String(v);
      return '<span class="dx-ref">' + esc(label) + '</span>';
    }
    switch (f.type) {
      case 'boolean':
        return v ? '<span class="aur-badge aur-badge--green">да</span>' : '<span class="aur-badge aur-badge--gray">нет</span>';
      case 'enum':
        return '<span class="aur-badge aur-badge--blue">' + esc(v) + '</span>';
      case 'number':
        if (f.money) return '<span class="dx-num">' + Aurora.formatNumber(v) + ' ₽</span>';
        if (f.name === 'rating' || f.name === 'stars') return '<span class="dx-rating">' + Aurora.icon('star', 14) + ' ' + esc(v) + '</span>';
        return '<span class="dx-num">' + Aurora.formatNumber(v) + '</span>';
      case 'date':
        return '<span class="dx-date">' + esc(v) + '</span>';
      case 'json':
        var s = typeof v === 'string' ? v : JSON.stringify(v);
        return '<code class="dx-code" title="' + esc(s) + '">' + esc(s.length > 42 ? s.slice(0, 42) + '…' : s) + '</code>';
      default:
        var str = String(v);
        return '<span' + (str.length > 36 ? ' title="' + esc(str) + '"' : '') + '>' + esc(str.length > 36 ? str.slice(0, 36) + '…' : str) + '</span>';
    }
  };

  /* ---------- формы (создание / редактирование) ---------- */

  DataExplorer.prototype._control = function (f, value) {
    var v = value === undefined || value === null ? '' : value;
    var attr = ' data-f="' + esc(f.name) + '"';
    if (f.references) {
      var opts = [];
      if (f.nullable) opts.push('<option value="">— не выбрано —</option>');
      var src = this.lookups[f.references] || {};
      Object.keys(src).forEach(function (id) {
        var label = this._title(f.references, src[id]);
        opts.push('<option value="' + esc(id) + '"' + (String(v) === String(id) ? ' selected' : '') + '>' + esc(label) + '</option>');
      }, this);
      return '<select class="aur-select"' + attr + '>' + opts.join('') + '</select>';
    }
    switch (f.type) {
      case 'text':
        return '<textarea class="aur-textarea" rows="3"' + attr + '>' + esc(v) + '</textarea>';
      case 'json':
        var raw = (v !== '' && typeof v === 'object') ? JSON.stringify(v, null, 2) : String(v);
        return '<textarea class="aur-textarea aur-textarea--mono" rows="3"' + attr + ' placeholder=\'{"ключ": "значение"}\'>' + esc(raw) + '</textarea>';
      case 'number':
        return '<input class="aur-input" type="number" step="any"' + attr + ' value="' + esc(v) + '">';
      case 'date':
        return '<input class="aur-input" type="date"' + attr + ' value="' + esc(v) + '">';
      case 'enum':
        var sel = f.options.map(function (o) {
          return '<option value="' + esc(o) + '"' + (String(v) === o ? ' selected' : '') + '>' + esc(o) + '</option>';
        }).join('');
        return '<select class="aur-select"' + attr + '>' + sel + '</select>';
      case 'boolean':
        return '<label class="aur-switch"><input type="checkbox"' + attr + (v ? ' checked' : '') + '><span class="aur-switch__track"></span><span class="aur-switch__label">' + (v ? 'включено' : 'выключено') + '</span></label>';
      default:
        return '<input class="aur-input" type="text"' + attr + ' value="' + esc(v) + '">';
    }
  };

  DataExplorer.prototype._openForm = function (rec) {
    var self = this;
    var model = Aurora.Data.models[this.state.model];
    var isEdit = !!rec;
    var fields = model.fields.filter(function (f) { return !f.primary && !f.auto; });

    var content = document.createElement('div');
    content.className = 'dx-form';
    content.innerHTML = fields.map(function (f) {
      var value = isEdit ? rec[f.name] : (f.default !== undefined ? f.default : (f.type === 'boolean' ? false : ''));
      var requiredMark = f.required ? ' <span class="dx-req">*</span>' : '';
      var full = f.type === 'text' || f.type === 'json' ? ' aur-field--full' : '';
      return '<div class="aur-field' + full + '" data-field="' + esc(f.name) + '">' +
        '<label class="aur-label">' + esc(f.label) + requiredMark + '</label>' +
        self._control(f, value) +
        '<div class="dx-field-error"></div>' +
        '</div>';
    }).join('');

    var footer = document.createElement('div');
    footer.className = 'u-flex u-gap-8';
    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'aur-btn aur-btn--ghost';
    cancel.textContent = 'Отмена';
    var save = document.createElement('button');
    save.type = 'button';
    save.className = 'aur-btn aur-btn--primary';
    save.textContent = isEdit ? 'Сохранить' : 'Создать';
    footer.appendChild(cancel);
    footer.appendChild(save);

    var m = Aurora.modal({
      title: (isEdit ? 'Редактирование: ' : 'Новая запись: ') + model.title,
      content: content,
      footer: footer,
      width: 640
    });

    cancel.addEventListener('click', function () { m.close(); });

    save.addEventListener('click', function () {
      var data = {};
      var controls = content.querySelectorAll('[data-f]');
      Array.prototype.forEach.call(controls, function (el) {
        var f = fieldByName(model, el.getAttribute('data-f'));
        if (!f) return;
        if (f.type === 'boolean') { data[f.name] = el.checked; return; }
        var val = el.value;
        data[f.name] = val;
      });

      content.querySelectorAll('.dx-field-error').forEach(function (el) { el.textContent = ''; });
      var promise = isEdit
        ? Aurora.Data.api.update(self.state.model, rec.id, data)
        : Aurora.Data.api.create(self.state.model, data);
      save.disabled = true;
      promise.then(function () {
        m.close();
        Aurora.toast(isEdit ? 'Изменения сохранены' : 'Запись создана', 'success');
        self._loadLookup(self.state.model).then(function () { self._render(); });
        if (self.options.onChange) self.options.onChange(self.state.model);
      }).catch(function (e) {
        save.disabled = false;
        if (e.fields) {
          Object.keys(e.fields).forEach(function (fname) {
            var wrap = content.querySelector('[data-field="' + fname + '"] .dx-field-error');
            if (wrap) wrap.textContent = e.fields[fname];
          });
        }
        Aurora.toast(e.message, 'error');
      });
    });
  };

  /* ---------- удаление ---------- */

  DataExplorer.prototype._remove = function (rec) {
    var self = this;
    Aurora.confirm({
      title: 'Удалить запись?',
      message: 'Запись «' + this._title(this.state.model, rec) + '» будет удалена безвозвратно.',
      okLabel: 'Удалить',
      danger: true
    }).then(function (confirmed) {
      if (!confirmed) return;
      Aurora.Data.api.remove(self.state.model, rec.id)
        .then(function () {
          Aurora.toast('Запись удалена', 'success');
          self._loadLookup(self.state.model).then(function () { self._render(); });
          if (self.options.onChange) self.options.onChange(self.state.model);
        })
        .catch(function (e) { Aurora.toast(e.message, 'error'); });
    });
  };

  Aurora.DataExplorer = DataExplorer;
})(typeof window !== 'undefined' ? window : this);
