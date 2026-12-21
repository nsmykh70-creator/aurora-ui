/* Aurora UI 5.4.0 — ER-редактор моделей данных (Model Studio) */
(function (root) {
  'use strict';
  if (typeof document === 'undefined') return;

  var Aurora = root.Aurora;
  var esc = Aurora.escapeHtml;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var CARD_W = 300;
  var HEAD_H = 40;
  var ROW_H = 26;
  var REL_H = 21;
  var PAD = 40;
  var COL_GAP = 90;
  var ROW_GAP = 80;
  var COLS = 3;

  function cardHeight(model) {
    return HEAD_H + model.fields.length * ROW_H + 8 + (model.relations || []).length * REL_H + 12;
  }

  function ERDiagram(container, options) {
    options = options || {};
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) throw new Error('ERDiagram: контейнер не найден');
    this.options = options;
    this.models = Aurora.Data.models;
    this.storageKey = options.storageKey || 'aurora-er-positions-v1';
    this.zoom = 1;
    this.selected = null;
    this.positions = this._loadPositions();
    this.cards = {};
    this._build();
    this._computeLayout();
    this._renderCards();
    this._renderEdges();
  }

  ERDiagram.prototype._loadPositions = function () {
    try {
      var raw = root.localStorage ? root.localStorage.getItem(this.storageKey) : null;
      var parsed = JSON.parse(raw || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) { return {}; }
  };

  ERDiagram.prototype._savePositions = function () {
    try {
      if (root.localStorage) root.localStorage.setItem(this.storageKey, JSON.stringify(this.positions));
    } catch (e) { /* квота или приватный режим — раскладка просто не сохранится */ }
  };

  ERDiagram.prototype._build = function () {
    var self = this;
    this.container.innerHTML =
      '<div class="er-wrap">' +
      '<div class="er-toolbar">' +
      '<span class="er-toolbar__title">' + Aurora.icon('schema', 18) + ' ER-редактор</span>' +
      '<span class="er-toolbar__spacer"></span>' +
      '<span class="er-legend"><i class="er-legend__line er-legend__line--hm"></i> 1:N</span>' +
      '<span class="er-legend"><i class="er-legend__line er-legend__line--bt"></i> 0:1</span>' +
      '<button type="button" class="aur-btn aur-btn--ghost aur-btn--sm" data-er="layout">Авто-раскладка</button>' +
      '<button type="button" class="aur-btn aur-btn--ghost aur-btn--sm" data-er="zoom-out" aria-label="Уменьшить масштаб">−</button>' +
      '<span class="er-zoom-value">100%</span>' +
      '<button type="button" class="aur-btn aur-btn--ghost aur-btn--sm" data-er="zoom-in" aria-label="Увеличить масштаб">+</button>' +
      '</div>' +
      '<div class="er-viewport">' +
      '<div class="er-plane-holder">' +
      '<div class="er-plane">' +
      '<svg class="er-svg"><defs>' +
      '<marker id="aur-arrow-hm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#f97316"></path></marker>' +
      '<marker id="aur-arrow-bt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2563eb"></path></marker>' +
      '</defs><g class="er-edges"></g></svg>' +
      '<div class="er-canvas"></div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="er-detail" hidden></div>' +
      '<div class="er-hint">Мышь или касание — перетащить карточку · стрелки клавиатуры — переместить выбранную (Shift — шаг 50 px) · клик по карточке — детали модели</div>' +
      '</div>';

    this.el = {
      viewport: this.container.querySelector('.er-viewport'),
      holder: this.container.querySelector('.er-plane-holder'),
      plane: this.container.querySelector('.er-plane'),
      svg: this.container.querySelector('.er-svg'),
      edges: this.container.querySelector('.er-edges'),
      canvas: this.container.querySelector('.er-canvas'),
      zoom: this.container.querySelector('.er-zoom-value'),
      detail: this.container.querySelector('.er-detail')
    };

    this.container.querySelector('[data-er="layout"]').addEventListener('click', function () { self.autoLayout(); });
    this.container.querySelector('[data-er="zoom-in"]').addEventListener('click', function () { self.setZoom(self.zoom + 0.1); });
    this.container.querySelector('[data-er="zoom-out"]').addEventListener('click', function () { self.setZoom(self.zoom - 0.1); });
  };

  /* ---------- раскладка ---------- */

  ERDiagram.prototype._computeLayout = function () {
    var names = Object.keys(this.models);
    var outDeg = {};
    names.forEach(function (n) { outDeg[n] = 0; });
    names.forEach(function (n) {
      (this.models[n].relations || []).forEach(function (r) {
        if (r.type === 'hasMany') outDeg[n] += 1;
      });
    }, this);
    var ordered = names.slice().sort(function (a, b) { return outDeg[b] - outDeg[a]; });
    var slots = [];
    ordered.forEach(function (name, i) {
      var row = Math.floor(i / COLS);
      var colOrder = row === 0 ? [1, 0, 2] : [0, 1, 2];
      slots.push({ name: name, row: row, col: colOrder[i % COLS] });
    });
    var rowHeights = {};
    slots.forEach(function (s) {
      var h = cardHeight(this.models[s.name]);
      rowHeights[s.row] = Math.max(rowHeights[s.row] || 0, h);
    }, this);
    this.layout = {};
    slots.forEach(function (s) {
      var y = PAD;
      for (var r = 0; r < s.row; r++) y += (rowHeights[r] || 0) + ROW_GAP;
      this.layout[s.name] = { x: PAD + s.col * (CARD_W + COL_GAP), y: y };
    }, this);
    var planeW = PAD * 2 + COLS * CARD_W + (COLS - 1) * COL_GAP;
    var maxRow = 0;
    Object.keys(rowHeights).forEach(function (r) { maxRow = Math.max(maxRow, Number(r)); });
    var planeH = PAD;
    for (var r = 0; r <= maxRow; r++) planeH += (rowHeights[r] || 0) + (r < maxRow ? ROW_GAP : 0);
    planeH += PAD;
    this.planeW = planeW;
    this.planeH = planeH;
    this.el.plane.style.width = planeW + 'px';
    this.el.plane.style.height = planeH + 'px';
    this.el.svg.setAttribute('width', planeW);
    this.el.svg.setAttribute('height', planeH);
    this._applyZoom();
  };

  ERDiagram.prototype._pos = function (name) {
    return this.positions[name] || this.layout[name] || { x: 0, y: 0 };
  };

  /* ---------- карточки ---------- */

  ERDiagram.prototype._renderCards = function () {
    var self = this;
    this.el.canvas.innerHTML = '';
    this.cards = {};
    Object.keys(this.models).forEach(function (name) {
      var model = self.models[name];
      var pos = self._pos(name);
      var card = document.createElement('div');
      card.className = 'er-card';
      card.style.left = pos.x + 'px';
      card.style.top = pos.y + 'px';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', 'Таблица ' + model.title);
      card.setAttribute('data-model', name);

      function flags(f) {
        var out = '';
        if (f.primary) out += '<i class="er-flag er-flag--pk" title="Первичный ключ">PK</i>';
        if (f.references) out += '<i class="er-flag er-flag--fk" title="Внешний ключ → ' + esc(f.references) + '">FK</i>';
        if (f.unique) out += '<i class="er-flag er-flag--uniq" title="Уникальное">U</i>';
        if (f.required) out += '<i class="er-flag er-flag--req" title="Обязательное">*</i>';
        return out;
      }
      var rows = model.fields.map(function (f) {
        var type = f.references ? f.type + ' → ' + f.references : f.type;
        return '<div class="er-field" data-field="' + esc(f.name) + '">' +
          '<span class="er-field__name">' + esc(f.name) + '</span>' +
          '<span class="er-field__type">' + esc(type) + '</span>' +
          '<span class="er-field__flags">' + flags(f) + '</span>' +
          '</div>';
      }).join('');
      var rels = (model.relations || []).map(function (r) {
        return '<div class="er-rel er-rel--' + esc(r.type) + '">' + esc(r.type) + ' → ' + esc(r.model) + '.' + esc(r.foreignKey) + '</div>';
      }).join('');

      card.innerHTML =
        '<div class="er-card__head">' +
        '<span class="er-card__dot"></span>' +
        '<span class="er-card__name">' + esc(name) + '</span>' +
        '<span class="er-card__count" data-count>…</span>' +
        '</div>' +
        '<div class="er-card__fields">' + rows + '</div>' +
        (rels ? '<div class="er-card__rels">' + rels + '</div>' : '');

      self.el.canvas.appendChild(card);
      self.cards[name] = card;
      self._bindCard(card, name);
    });
    this._refreshCounts();
    this._applySelection();
  };

  ERDiagram.prototype._bindCard = function (card, name) {
    var self = this;
    var state = null;

    card.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      state = { startX: e.clientX, startY: e.clientY, orig: self._pos(name), moved: false };
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* старые браузеры */ }
      e.preventDefault();
    });

    card.addEventListener('pointermove', function (e) {
      if (!state) return;
      var dx = e.clientX - state.startX;
      var dy = e.clientY - state.startY;
      if (!state.moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      if (!state.moved) {
        state.moved = true;
        card.classList.add('er-card--dragging');
        self._select(name);
      }
      var nx = Math.max(0, Math.round(state.orig.x + dx / self.zoom));
      var ny = Math.max(0, Math.round(state.orig.y + dy / self.zoom));
      self.positions[name] = { x: nx, y: ny };
      card.style.left = nx + 'px';
      card.style.top = ny + 'px';
      self._renderEdges();
    });

    card.addEventListener('pointerup', function () {
      if (!state) return;
      if (state.moved) {
        card.classList.remove('er-card--dragging');
        self._savePositions();
      } else {
        self._select(name);
      }
      state = null;
    });

    card.addEventListener('pointercancel', function () {
      if (state) {
        state = null;
        card.classList.remove('er-card--dragging');
      }
    });

    card.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 50 : 10;
      var p = self._pos(name);
      if (e.key === 'ArrowLeft') { e.preventDefault(); self._moveTo(name, { x: Math.max(0, p.x - step), y: p.y }); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); self._moveTo(name, { x: p.x + step, y: p.y }); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); self._moveTo(name, { x: p.x, y: Math.max(0, p.y - step) }); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); self._moveTo(name, { x: p.x, y: p.y + step }); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); self._select(name); }
      else if (e.key === 'Escape') { self._select(null); }
    });

    card.addEventListener('focus', function () { self._select(name); });
  };

  ERDiagram.prototype._moveTo = function (name, p) {
    this.positions[name] = p;
    var card = this.cards[name];
    card.style.left = p.x + 'px';
    card.style.top = p.y + 'px';
    this._select(name);
    this._renderEdges();
    this._savePositions();
  };

  /* ---------- выделение и детали ---------- */

  ERDiagram.prototype._select = function (name) {
    this.selected = name || null;
    this._applySelection();
    if (this.selected) this._renderDetail(this.selected);
    else this.el.detail.hidden = true;
  };

  ERDiagram.prototype._applySelection = function () {
    var self = this;
    Object.keys(this.cards).forEach(function (n) {
      self.cards[n].classList.toggle('er-card--selected', n === self.selected);
    });
  };

  ERDiagram.prototype._renderDetail = function (name) {
    var self = this;
    var model = this.models[name];
    var fields = model.fields.map(function (f) {
      var marks = [];
      if (f.primary) marks.push('PK');
      if (f.references) marks.push('FK → ' + f.references);
      if (f.required) marks.push('обязательное');
      if (f.unique) marks.push('уникальное');
      return '<tr><td>' + esc(f.name) + '</td><td>' + esc(f.type) + '</td><td>' + esc(marks.join(', ') || '—') + '</td></tr>';
    }).join('');
    var rels = (model.relations || []).map(function (r) {
      return '<li>' + esc(r.type) + ' → <b>' + esc(r.model) + '</b> по полю <code>' + esc(r.foreignKey) + '</code>' + (r.nullable ? ' (необязательная)' : '') + '</li>';
    }).join('');
    this.el.detail.hidden = false;
    this.el.detail.innerHTML =
      '<div class="er-detail__head"><b>' + esc(model.title) + '</b> <code>' + esc(name) + '</code>' +
      '<span class="er-detail__count">' + Aurora.Data.count(name) + ' записей</span></div>' +
      '<div class="er-detail__cols">' +
      '<table class="aur-table er-detail__table"><thead><tr><th>Поле</th><th>Тип</th><th>Метки</th></tr></thead><tbody>' + fields + '</tbody></table>' +
      '<div class="er-detail__rels"><h4>Связи</h4><ul>' + rels + '</ul>' +
      (this.options.onSelectModel ? '<button type="button" class="aur-btn aur-btn--primary aur-btn--sm er-detail__open">Открыть в Data Explorer</button>' : '') +
      '</div>' +
      '</div>';
    var btn = this.el.detail.querySelector('.er-detail__open');
    if (btn) btn.addEventListener('click', function () { self.options.onSelectModel(name); });
  };

  /* ---------- связи (SVG) ---------- */

  ERDiagram.prototype._edges = function () {
    var models = this.models;
    var seen = {};
    var edges = [];
    Object.keys(models).forEach(function (name) {
      (models[name].relations || []).forEach(function (rel) {
        if (rel.type !== 'hasMany') return;
        var key = name + '>' + rel.model + '>' + rel.foreignKey;
        if (seen[key]) return;
        seen[key] = true;
        edges.push({ from: name, to: rel.model, fk: rel.foreignKey, kind: 'hasMany', label: '1:N' });
      });
    });
    Object.keys(models).forEach(function (name) {
      (models[name].relations || []).forEach(function (rel) {
        if (rel.type !== 'belongsTo') return;
        var key = rel.model + '>' + name + '>' + rel.foreignKey;
        if (seen[key]) return;
        seen[key] = true;
        edges.push({ from: rel.model, to: name, fk: rel.foreignKey, kind: 'belongsTo', label: rel.nullable ? '0:1' : '1:1' });
      });
    });
    return edges;
  };

  ERDiagram.prototype._fieldIndex = function (modelName, fieldName) {
    var fields = this.models[modelName] ? this.models[modelName].fields : [];
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].name === fieldName) return i;
    }
    return -1;
  };

  ERDiagram.prototype._renderEdges = function () {
    var self = this;
    var g = this.el.edges;
    while (g.firstChild) g.removeChild(g.firstChild);
    this._edges().forEach(function (edge) {
      var a = self._pos(edge.from);
      var b = self._pos(edge.to);
      if (!a || !b) return;
      var ha = cardHeight(self.models[edge.from]);
      var hb = cardHeight(self.models[edge.to]);
      var fi = self._fieldIndex(edge.to, edge.fk);
      var rowY = fi >= 0 ? HEAD_H + (fi + 0.5) * ROW_H : HEAD_H / 2;

      var x1, y1, x2, y2, horizontal;
      if (Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)) {
        horizontal = true;
        if (b.x >= a.x) { x1 = a.x + CARD_W; x2 = b.x; } else { x1 = a.x; x2 = b.x + CARD_W; }
        y1 = a.y + HEAD_H / 2;
        y2 = b.y + rowY;
      } else {
        horizontal = false;
        if (b.y >= a.y) { y1 = a.y + ha; y2 = b.y; } else { y1 = a.y; y2 = b.y + hb; }
        x1 = a.x + CARD_W / 2;
        x2 = b.x + CARD_W / 2;
      }

      var cx1, cy1, cx2, cy2;
      if (horizontal) {
        var s = x2 >= x1 ? 1 : -1;
        var dx = Math.max(40, Math.min(150, Math.abs(x2 - x1) * 0.45));
        cx1 = x1 + s * dx; cy1 = y1; cx2 = x2 - s * dx; cy2 = y2;
      } else {
        var t = y2 >= y1 ? 1 : -1;
        var dy = Math.max(30, Math.min(120, Math.abs(y2 - y1) * 0.4));
        cx1 = x1; cy1 = y1 + t * dy; cx2 = x2; cy2 = y2 - t * dy;
      }
      var d = 'M ' + x1 + ' ' + y1 + ' C ' + cx1 + ' ' + cy1 + ', ' + cx2 + ' ' + cy2 + ', ' + x2 + ' ' + y2;

      var path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', 'er-edge er-edge--' + edge.kind);
      path.setAttribute('fill', 'none');
      path.setAttribute('marker-end', 'url(#aur-arrow-' + (edge.kind === 'hasMany' ? 'hm' : 'bt') + ')');
      g.appendChild(path);

      var mx = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
      var my = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;
      var label = document.createElementNS(SVG_NS, 'text');
      label.setAttribute('x', mx);
      label.setAttribute('y', my - 6);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('class', 'er-edge__label');
      label.textContent = edge.label;
      g.appendChild(label);
    });
  };

  /* ---------- публичный API ---------- */

  ERDiagram.prototype._refreshCounts = function () {
    var self = this;
    Object.keys(this.cards).forEach(function (name) {
      var el = self.cards[name].querySelector('[data-count]');
      if (el) el.textContent = Aurora.Data.count(name) + ' зап.';
    });
  };

  ERDiagram.prototype.refresh = function () {
    this._refreshCounts();
    if (this.selected) this._renderDetail(this.selected);
  };

  ERDiagram.prototype.autoLayout = function () {
    this.positions = {};
    this._savePositions();
    this._computeLayout();
    this._renderCards();
    this._renderEdges();
  };

  ERDiagram.prototype.setZoom = function (z) {
    this.zoom = Math.max(0.5, Math.min(1.5, Math.round(z * 100) / 100));
    this._applyZoom();
  };

  ERDiagram.prototype._applyZoom = function () {
    this.el.plane.style.transform = 'scale(' + this.zoom + ')';
    this.el.holder.style.width = Math.round(this.planeW * this.zoom) + 'px';
    this.el.holder.style.height = Math.round(this.planeH * this.zoom) + 'px';
    if (this.el.zoom) this.el.zoom.textContent = Math.round(this.zoom * 100) + '%';
  };

  ERDiagram.prototype.focusModel = function (name) {
    if (!this.cards[name]) return;
    this.cards[name].scrollIntoView({ behavior: 'smooth', block: 'center' });
    this._select(name);
  };

  Aurora.ERDiagram = ERDiagram;
})(typeof window !== 'undefined' ? window : this);
