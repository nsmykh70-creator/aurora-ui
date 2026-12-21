/* Aurora UI 5.4.0 — слой данных: модели, REST-сервер (in-browser), RBAC, валидация */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./aurora.js'));
  } else {
    root.Aurora.Data = factory(root.Aurora);
  }
})(typeof self !== 'undefined' ? self : this, function (Aurora) {
  'use strict';

  var Data = { version: '5.4.0' };

  function todayISO() { return new Date().toISOString().slice(0, 10); }

  /* ---------- модели ---------- */

  var MODELS = {
    users: {
      name: 'users', title: 'Пользователи', titleField: 'name',
      fields: [
        { name: 'id', type: 'string', primary: true, label: 'ID' },
        { name: 'name', type: 'string', required: true, label: 'Имя' },
        { name: 'email', type: 'string', required: true, unique: true, label: 'E-mail' },
        { name: 'role', type: 'enum', options: ['guest', 'editor', 'admin'], required: true, default: 'editor', label: 'Роль' },
        { name: 'createdAt', type: 'date', required: true, auto: true, label: 'Создан' }
      ],
      relations: [
        { name: 'reviews', type: 'hasMany', model: 'reviews', foreignKey: 'authorId', label: 'автор отзывов' },
        { name: 'products', type: 'hasMany', model: 'products', foreignKey: 'createdBy', label: 'созданные товары' },
        { name: 'hotels', type: 'hasMany', model: 'hotels', foreignKey: 'managerId', label: 'управляемые отели' },
        { name: 'employees', type: 'hasMany', model: 'employees', foreignKey: 'userId', label: 'аккаунты сотрудников' }
      ]
    },
    products: {
      name: 'products', title: 'Товары', titleField: 'title',
      fields: [
        { name: 'id', type: 'string', primary: true, label: 'ID' },
        { name: 'title', type: 'string', required: true, label: 'Название' },
        { name: 'price', type: 'number', required: true, min: 0, money: true, label: 'Цена, ₽' },
        { name: 'category', type: 'enum', options: ['electronics', 'clothing', 'home', 'sport'], required: true, label: 'Категория' },
        { name: 'stock', type: 'number', min: 0, label: 'Остаток' },
        { name: 'rating', type: 'number', min: 0, max: 5, label: 'Рейтинг' },
        { name: 'createdBy', type: 'string', references: 'users', nullable: true, label: 'Создал' }
      ],
      relations: [
        { name: 'reviews', type: 'hasMany', model: 'reviews', foreignKey: 'productId', label: 'отзывы' },
        { name: 'author', type: 'belongsTo', model: 'users', foreignKey: 'createdBy', nullable: true, label: 'создатель' }
      ]
    },
    hotels: {
      name: 'hotels', title: 'Отели', titleField: 'name',
      fields: [
        { name: 'id', type: 'string', primary: true, label: 'ID' },
        { name: 'name', type: 'string', required: true, label: 'Название' },
        { name: 'city', type: 'string', required: true, label: 'Город' },
        { name: 'country', type: 'string', label: 'Страна' },
        { name: 'stars', type: 'number', required: true, min: 1, max: 5, label: 'Звёзды' },
        { name: 'pricePerNight', type: 'number', required: true, min: 0, money: true, label: 'Цена за ночь, ₽' },
        { name: 'amenities', type: 'json', nullable: true, label: 'Удобства' },
        { name: 'managerId', type: 'string', references: 'users', nullable: true, label: 'Менеджер' }
      ],
      relations: [
        { name: 'reviews', type: 'hasMany', model: 'reviews', foreignKey: 'hotelId', label: 'отзывы' },
        { name: 'manager', type: 'belongsTo', model: 'users', foreignKey: 'managerId', nullable: true, label: 'менеджер' }
      ]
    },
    employees: {
      name: 'employees', title: 'Сотрудники', titleField: 'fullName',
      fields: [
        { name: 'id', type: 'string', primary: true, label: 'ID' },
        { name: 'fullName', type: 'string', required: true, label: 'ФИО' },
        { name: 'position', type: 'string', required: true, label: 'Должность' },
        { name: 'department', type: 'enum', options: ['engineering', 'design', 'sales', 'support'], required: true, default: 'engineering', label: 'Отдел' },
        { name: 'salary', type: 'number', min: 0, money: true, label: 'Оклад, ₽' },
        { name: 'hiredAt', type: 'date', required: true, label: 'Дата найма' },
        { name: 'email', type: 'string', required: true, unique: true, label: 'E-mail' },
        { name: 'userId', type: 'string', references: 'users', nullable: true, label: 'Аккаунт' }
      ],
      relations: [
        { name: 'account', type: 'belongsTo', model: 'users', foreignKey: 'userId', nullable: true, label: 'аккаунт' }
      ]
    },
    reviews: {
      name: 'reviews', title: 'Отзывы', titleField: 'text',
      fields: [
        { name: 'id', type: 'string', primary: true, label: 'ID' },
        { name: 'text', type: 'text', required: true, label: 'Текст отзыва' },
        { name: 'rating', type: 'number', required: true, min: 1, max: 5, label: 'Оценка' },
        { name: 'date', type: 'date', required: true, label: 'Дата' },
        { name: 'authorId', type: 'string', required: true, references: 'users', label: 'Автор' },
        { name: 'productId', type: 'string', references: 'products', nullable: true, label: 'Товар' },
        { name: 'hotelId', type: 'string', references: 'hotels', nullable: true, label: 'Отель' }
      ],
      relations: [
        { name: 'author', type: 'belongsTo', model: 'users', foreignKey: 'authorId', label: 'автор' },
        { name: 'product', type: 'belongsTo', model: 'products', foreignKey: 'productId', nullable: true, label: 'товар' },
        { name: 'hotel', type: 'belongsTo', model: 'hotels', foreignKey: 'hotelId', nullable: true, label: 'отель' }
      ]
    }
  };

  Data.models = MODELS;

  /* ---------- хранилище (in-browser, с сохранением в localStorage) ---------- */

  var store = {};
  var persistTimer = null;

  function storage() {
    try {
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (e) { /* доступ к localStorage может быть запрещён */ }
    return null;
  }

  function persistNow() {
    var ls = storage();
    if (!ls) return;
    var dump = {};
    Object.keys(MODELS).forEach(function (name) {
      dump[name] = store[name].order.map(function (id) { return store[name].byId.get(id); });
    });
    try { ls.setItem('aurora-data-v1', JSON.stringify(dump)); } catch (e) { /* переполнение квоты игнорируем */ }
  }

  function save() {
    if (!storage()) return;
    clearTimeout(persistTimer);
    persistTimer = setTimeout(persistNow, 150);
  }

  /* мгновенное сохранение при уходе со страницы — дебаунс не успевает сработать */
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', function () {
      clearTimeout(persistTimer);
      persistNow();
    });
  }

  function load() {
    var ls = storage();
    if (!ls) return false;
    try {
      var raw = ls.getItem('aurora-data-v1');
      if (!raw) return false;
      var dump = JSON.parse(raw);
      if (!dump || typeof dump !== 'object') return false;
      Object.keys(MODELS).forEach(function (name) {
        (dump[name] || []).forEach(function (rec) {
          if (rec && rec.id !== undefined) { store[name].byId.set(String(rec.id), rec); store[name].order.push(String(rec.id)); }
        });
      });
      return true;
    } catch (e) { return false; }
  }

  function deepCopy(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- демо-данные ---------- */

  function seed() {
    var users = [
      { id: 'u1', name: 'Алина Соколова', email: 'alina@aurora.dev', role: 'admin', createdAt: '2025-01-12' },
      { id: 'u2', name: 'Марат Кузнецов', email: 'marat@aurora.dev', role: 'editor', createdAt: '2025-02-03' },
      { id: 'u3', name: 'Ольга Романова', email: 'olga@aurora.dev', role: 'editor', createdAt: '2025-03-15' },
      { id: 'u4', name: 'Дмитрий Лебедев', email: 'dmitry@aurora.dev', role: 'guest', createdAt: '2025-04-20' }
    ];
    var products = [
      { id: 'p1', title: 'Смарт-часы Aurora Watch S2', price: 18990, category: 'electronics', stock: 34, rating: 4.7, createdBy: 'u1' },
      { id: 'p2', title: 'Наушники Aurora Sound Pro', price: 12490, category: 'electronics', stock: 58, rating: 4.5, createdBy: 'u2' },
      { id: 'p3', title: 'Кофемашина Morning Brew', price: 34900, category: 'home', stock: 12, rating: 4.8, createdBy: 'u1' },
      { id: 'p4', title: 'Худи Aurora Essential', price: 4990, category: 'clothing', stock: 120, rating: 4.3, createdBy: 'u3' },
      { id: 'p5', title: 'Кроссовки Trail Runner', price: 8990, category: 'sport', stock: 45, rating: 4.6, createdBy: 'u2' },
      { id: 'p6', title: 'Робот-пылесос Clean Air', price: 27990, category: 'home', stock: 23, rating: 4.4, createdBy: 'u1' },
      { id: 'p7', title: 'Футболка Aurora Sport', price: 2490, category: 'clothing', stock: 200, rating: 4.1, createdBy: 'u3' },
      { id: 'p8', title: 'Йога-мат Pro Balance', price: 5490, category: 'sport', stock: 67, rating: 4.5, createdBy: 'u2' },
      { id: 'p9', title: 'Умная лампа Aurora Light', price: 3990, category: 'electronics', stock: 88, rating: 4.2, createdBy: 'u1' },
      { id: 'p10', title: 'Термокружка Travel', price: 1990, category: 'home', stock: 150, rating: 4.0, createdBy: 'u3' },
      { id: 'p11', title: 'Рюкзак City Pack', price: 7990, category: 'clothing', stock: 74, rating: 4.6, createdBy: 'u2' },
      { id: 'p12', title: 'Гантели Set 8 кг', price: 6490, category: 'sport', stock: 30, rating: 4.7, createdBy: 'u1' }
    ];
    var hotels = [
      { id: 'h1', name: 'Гранд-отель «Победа»', city: 'Москва', country: 'Россия', stars: 5, pricePerNight: 12500, amenities: ['spa', 'wifi', 'parking', 'pool', 'restaurant'], managerId: 'u1' },
      { id: 'h2', name: 'Aurora Bay Resort', city: 'Сочи', country: 'Россия', stars: 4, pricePerNight: 8900, amenities: ['wifi', 'beach', 'pool', 'bar'], managerId: 'u2' },
      { id: 'h3', name: 'Лесная усадьба', city: 'Карелия', country: 'Россия', stars: 3, pricePerNight: 4700, amenities: ['wifi', 'sauna', 'fishing'], managerId: 'u3' },
      { id: 'h4', name: 'Northern Lights Hotel', city: 'Мурманск', country: 'Россия', stars: 4, pricePerNight: 9800, amenities: ['wifi', 'sauna', 'aurora-tours'], managerId: 'u1' },
      { id: 'h5', name: 'Отель «Панорама»', city: 'Казань', country: 'Россия', stars: 4, pricePerNight: 6400, amenities: ['wifi', 'gym', 'restaurant'], managerId: 'u2' },
      { id: 'h6', name: 'Capital Boutique', city: 'Санкт-Петербург', country: 'Россия', stars: 5, pricePerNight: 14800, amenities: ['spa', 'wifi', 'restaurant', 'valet'], managerId: 'u1' },
      { id: 'h7', name: 'Guest House «Веранда»', city: 'Геленджик', country: 'Россия', stars: 2, pricePerNight: 2900, amenities: ['wifi', 'garden'], managerId: 'u3' },
      { id: 'h8', name: 'Sky Tower Hotel', city: 'Екатеринбург', country: 'Россия', stars: 4, pricePerNight: 7200, amenities: ['wifi', 'gym', 'conference'], managerId: 'u2' }
    ];
    var employees = [
      { id: 'e1', fullName: 'Иван Петров', position: 'Frontend-разработчик', department: 'engineering', salary: 180000, hiredAt: '2024-05-14', email: 'ivan@aurora.dev', userId: 'u2' },
      { id: 'e2', fullName: 'Анна Смирнова', position: 'UX-дизайнер', department: 'design', salary: 160000, hiredAt: '2024-08-01', email: 'anna@aurora.dev', userId: 'u3' },
      { id: 'e3', fullName: 'Сергей Волков', position: 'Менеджер по продажам', department: 'sales', salary: 120000, hiredAt: '2023-11-20', email: 'sergey@aurora.dev', userId: null },
      { id: 'e4', fullName: 'Екатерина Морозова', position: 'Специалист поддержки', department: 'support', salary: 95000, hiredAt: '2025-01-09', email: 'kate@aurora.dev', userId: 'u4' },
      { id: 'e5', fullName: 'Павел Орлов', position: 'Backend-разработчик', department: 'engineering', salary: 195000, hiredAt: '2023-06-15', email: 'pavel@aurora.dev', userId: 'u1' },
      { id: 'e6', fullName: 'Мария Зайцева', position: 'Product-дизайнер', department: 'design', salary: 155000, hiredAt: '2025-03-03', email: 'maria@aurora.dev', userId: 'u3' }
    ];
    var reviews = [
      { id: 'r1', text: 'Aurora Watch S2 держит заряд неделю, экран яркий. Рекомендую.', rating: 5, date: '2025-02-14', authorId: 'u1', productId: 'p1', hotelId: null },
      { id: 'r2', text: 'Хорошие часы, но ремешок хотелось бы подлиннее.', rating: 4, date: '2025-03-02', authorId: 'u2', productId: 'p1', hotelId: null },
      { id: 'r3', text: 'Sound Pro — идеальные наушники для перелётов, шумоподавление на высоте.', rating: 5, date: '2025-03-18', authorId: 'u3', productId: 'p2', hotelId: null },
      { id: 'r4', text: 'Кофемашина оправдала ожидания, капучино как в кофейне.', rating: 5, date: '2025-04-05', authorId: 'u4', productId: 'p3', hotelId: null },
      { id: 'r5', text: 'Худи мягкое, размер соответствует. После стирки не села.', rating: 4, date: '2025-04-21', authorId: 'u1', productId: 'p4', hotelId: null },
      { id: 'r6', text: 'Trail Runner держат на любом грунте, амортизация отличная.', rating: 5, date: '2025-05-09', authorId: 'u2', productId: 'p5', hotelId: null },
      { id: 'r7', text: 'Завтраки — отдельный праздник, вид из окна на Москву-реку.', rating: 5, date: '2025-02-20', authorId: 'u3', productId: null, hotelId: 'h1' },
      { id: 'r8', text: 'Расположение у пляжа, персонал приветливый. Wi-Fi мог быть быстрее.', rating: 4, date: '2025-03-11', authorId: 'u1', productId: null, hotelId: 'h2' },
      { id: 'r9', text: 'Тихая усадьба в лесу, сауна и рыбалка — идеальный уикенд.', rating: 5, date: '2025-04-01', authorId: 'u4', productId: null, hotelId: 'h3' },
      { id: 'r10', text: 'Видели северное сияние прямо из номера, сауна после прогулки — то, что нужно.', rating: 5, date: '2025-04-27', authorId: 'u2', productId: null, hotelId: 'h4' },
      { id: 'r11', text: 'Удобно в центре Казани, завтрак скромный.', rating: 4, date: '2025-05-15', authorId: 'u3', productId: null, hotelId: 'h5' },
      { id: 'r12', text: 'Boutique-отель с безупречным сервисом, valet и поздний выезд.', rating: 5, date: '2025-06-02', authorId: 'u1', productId: null, hotelId: 'h6' },
      { id: 'r13', text: 'Простой гостевой дом, за свои деньги — нормально.', rating: 3, date: '2025-06-19', authorId: 'u2', productId: null, hotelId: 'h7' },
      { id: 'r14', text: 'Конференц-зал оснащён всем необходимым, спортзал небольшой.', rating: 4, date: '2025-07-03', authorId: 'u4', productId: null, hotelId: 'h8' }
    ];
    function insert(name, list) {
      list.forEach(function (rec) {
        store[name].byId.set(rec.id, rec);
        store[name].order.push(rec.id);
      });
    }
    insert('users', users);
    insert('products', products);
    insert('hotels', hotels);
    insert('employees', employees);
    insert('reviews', reviews);
  }

  Object.keys(MODELS).forEach(function (name) { store[name] = { byId: new Map(), order: [] }; });
  if (!load()) seed();

  Data.count = function (name) { return store[name] ? store[name].order.length : 0; };

  /* ---------- RBAC ---------- */

  var RBAC = {
    ranks: { guest: 0, editor: 1, admin: 2 },
    required: { read: 0, create: 1, update: 1, remove: 2 },
    can: function (role, action) {
      var need = this.required[action];
      if (need === undefined) return false;
      return (this.ranks[role] || 0) >= need;
    }
  };
  Data.RBAC = RBAC;

  /* ---------- аутентификация (демо) ---------- */

  var Auth = {
    user: { id: 'guest', name: 'Гость', role: 'guest', email: '' },
    loginAs: function (role) {
      var names = { guest: 'Гость', editor: 'Демо-редактор', admin: 'Демо-администратор' };
      this.user = { id: 'demo-' + role, name: names[role] || role, role: role, email: '' };
      return this.user;
    },
    login: function (email) {
      var tab = store.users;
      for (var i = 0; i < tab.order.length; i++) {
        var rec = tab.byId.get(tab.order[i]);
        if (rec.email === email) {
          this.user = { id: rec.id, name: rec.name, role: rec.role, email: rec.email };
          return this.user;
        }
      }
      return null;
    },
    logout: function () {
      this.user = { id: 'guest', name: 'Гость', role: 'guest', email: '' };
      return this.user;
    }
  };
  Data.Auth = Auth;

  /* ---------- ответы ---------- */

  function ok(status, data) { return { status: status, ok: true, data: data }; }
  function err(status, code, message, fields) {
    var e = { code: code, message: message };
    if (fields && Object.keys(fields).length) e.fields = fields;
    return { status: status, ok: false, data: { error: e } };
  }

  function ApiError(status, code, message, fields) {
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.message = message;
    this.fields = fields || null;
  }
  ApiError.prototype = Object.create(Error.prototype);
  ApiError.prototype.constructor = ApiError;
  Data.ApiError = ApiError;

  /* ---------- валидация ---------- */

  function validate(modelName, data, existingId) {
    var model = MODELS[modelName];
    var errors = {};
    model.fields.forEach(function (f) {
      if (f.primary) return;
      var raw = data[f.name];
      var empty = raw === undefined || raw === null || raw === '';
      if (f.required && empty) {
        if (f.auto) return; /* auto-поля заполняются сервером при создании */
        errors[f.name] = 'Обязательное поле';
        return;
      }
      if (empty) return;
      switch (f.type) {
        case 'number': {
          var n = Number(raw);
          if (!isFinite(n)) { errors[f.name] = 'Ожидается число'; break; }
          if (f.min !== undefined && n < f.min) errors[f.name] = 'Минимум: ' + f.min;
          else if (f.max !== undefined && n > f.max) errors[f.name] = 'Максимум: ' + f.max;
          break;
        }
        case 'boolean':
          if (typeof raw !== 'boolean' && raw !== 'true' && raw !== 'false' && raw !== 0 && raw !== 1) errors[f.name] = 'Ожидается да/нет';
          break;
        case 'date':
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(raw)) || isNaN(Date.parse(raw))) errors[f.name] = 'Ожидается дата в формате ГГГГ-ММ-ДД';
          break;
        case 'enum':
          if (f.options.indexOf(raw) === -1) errors[f.name] = 'Допустимые значения: ' + f.options.join(', ');
          break;
        case 'json':
          if (typeof raw !== 'object') {
            try { JSON.parse(raw); } catch (e) { errors[f.name] = 'Ожидается корректный JSON'; }
          }
          break;
        default:
          if (String(raw).length > 5000) errors[f.name] = 'Слишком длинное значение (максимум 5000 символов)';
      }
      if (!errors[f.name] && f.references) {
        var t = store[f.references];
        if (!t || !t.byId.has(String(raw))) errors[f.name] = 'Связанная запись не найдена: ' + f.references + ' → ' + raw;
      }
    });
    model.fields.forEach(function (f) {
      if (!f.unique || f.primary) return;
      var val = data[f.name];
      if (val === undefined || val === null || val === '') return;
      var tab = store[modelName];
      for (var i = 0; i < tab.order.length; i++) {
        var id = tab.order[i];
        if (id === existingId) continue;
        var rec = tab.byId.get(id);
        if (String(rec[f.name]) === String(val)) { errors[f.name] = 'Значение уже используется'; break; }
      }
    });
    return errors;
  }

  function coerceValue(f, v) {
    switch (f.type) {
      case 'number': return Number(v);
      case 'boolean': return v === true || v === 'true' || v === 1 || v === '1';
      case 'json':
        if (typeof v === 'object') return v;
        try { return JSON.parse(v); } catch (e) { return v; }
      default: return String(v);
    }
  }

  /* ---------- CRUD ---------- */

  function list(modelName, params) {
    params = params || {};
    var model = MODELS[modelName];
    if (!model) return err(404, 'MODEL_NOT_FOUND', 'Модель не найдена: ' + modelName);
    var tab = store[modelName];
    var perPage = Math.min(Math.max(parseInt(params.perPage, 10) || 25, 1), 100);
    var items = tab.order.map(function (id) { return tab.byId.get(id); });
    var search = (params.search || '').toString().trim().toLowerCase();
    if (search) {
      var textFields = model.fields
        .filter(function (f) { return f.type === 'string' || f.type === 'text' || f.type === 'enum'; })
        .map(function (f) { return f.name; });
      items = items.filter(function (rec) {
        return textFields.some(function (fn) {
          var v = rec[fn];
          return v !== null && v !== undefined && String(v).toLowerCase().indexOf(search) !== -1;
        });
      });
    }
    if (params.where && typeof params.where === 'object') {
      Object.keys(params.where).forEach(function (k) {
        items = items.filter(function (r) { return String(r[k]) === String(params.where[k]); });
      });
    }
    items.sort(function (a, b) { return String(a.id) < String(b.id) ? -1 : 1; });
    var total = items.length;
    var pages = Math.max(1, Math.ceil(total / perPage));
    var page = Math.min(Math.max(parseInt(params.page, 10) || 1, 1), pages);
    var slice = items.slice((page - 1) * perPage, page * perPage);
    return ok(200, { items: deepCopy(slice), total: total, page: page, perPage: perPage, pages: pages });
  }

  function get(modelName, id) {
    var tab = store[modelName];
    if (!tab || !tab.byId.has(String(id))) return err(404, 'NOT_FOUND', 'Запись не найдена: ' + id);
    return ok(200, deepCopy(tab.byId.get(String(id))));
  }

  function create(modelName, body) {
    body = body || {};
    var model = MODELS[modelName];
    var errors = validate(modelName, body, null);
    if (Object.keys(errors).length) return err(422, 'VALIDATION', 'Проверьте поля формы', errors);
    var rec = {};
    model.fields.forEach(function (f) {
      if (f.primary) { rec.id = Aurora.uid(modelName.slice(0, 3)); return; }
      var v = body[f.name];
      if (v === undefined || v === null || v === '') {
        if (f.auto && f.name === 'createdAt') { rec.createdAt = todayISO(); return; }
        if (f.default !== undefined) { rec[f.name] = coerceValue(f, f.default); return; }
        rec[f.name] = f.type === 'boolean' ? false : null;
        return;
      }
      rec[f.name] = coerceValue(f, v);
    });
    if (!rec.createdAt && model.fields.some(function (f) { return f.name === 'createdAt'; })) rec.createdAt = todayISO();
    store[modelName].byId.set(rec.id, rec);
    store[modelName].order.push(rec.id);
    save();
    return ok(201, deepCopy(rec));
  }

  function update(modelName, id, body) {
    body = body || {};
    var tab = store[modelName];
    id = String(id);
    if (!tab.byId.has(id)) return err(404, 'NOT_FOUND', 'Запись не найдена: ' + id);
    var existing = tab.byId.get(id);
    var merged = Object.assign({}, existing, body);
    var errors = validate(modelName, merged, id);
    if (Object.keys(errors).length) return err(422, 'VALIDATION', 'Проверьте поля формы', errors);
    var model = MODELS[modelName];
    var rec = Object.assign({}, existing);
    model.fields.forEach(function (f) {
      if (f.primary) return;
      if (body[f.name] === undefined) return;
      var v = body[f.name];
      if (v === null || v === '') { rec[f.name] = null; return; }
      rec[f.name] = coerceValue(f, v);
    });
    tab.byId.set(id, rec);
    save();
    return ok(200, deepCopy(rec));
  }

  function remove(modelName, id) {
    var tab = store[modelName];
    id = String(id);
    if (!tab.byId.has(id)) return err(404, 'NOT_FOUND', 'Запись не найдена: ' + id);
    var blockers = [];
    Object.keys(MODELS).forEach(function (name) {
      MODELS[name].fields.forEach(function (f) {
        if (f.references !== modelName || f.primary) return;
        var t = store[name];
        t.order.slice().forEach(function (rid) {
          var r = t.byId.get(rid);
          if (r[f.name] === id) {
            if (f.nullable) { r[f.name] = null; save(); }
            else blockers.push(name + '.' + f.name);
          }
        });
      });
    });
    if (blockers.length) {
      return err(409, 'CONFLICT', 'Нельзя удалить: есть обязательные связанные записи (' + blockers.join(', ') + '). Сначала удалите или перепривяжите их.');
    }
    tab.byId.delete(id);
    tab.order = tab.order.filter(function (x) { return x !== id; });
    save();
    return ok(200, { deleted: true, id: id });
  }

  function modelsMeta() {
    return ok(200, {
      models: Object.keys(MODELS).map(function (name) {
        var m = MODELS[name];
        return {
          name: m.name,
          title: m.title,
          titleField: m.titleField,
          count: store[name].order.length,
          fields: m.fields.map(function (f) {
            return {
              name: f.name, type: f.type, label: f.label,
              required: !!f.required, unique: !!f.unique, primary: !!f.primary,
              references: f.references || null, nullable: !!f.nullable,
              options: f.options || null, auto: !!f.auto
            };
          }),
          relations: (m.relations || []).map(function (r) {
            return { name: r.name, type: r.type, model: r.model, foreignKey: r.foreignKey, nullable: !!r.nullable };
          })
        };
      })
    });
  }

  /* ---------- REST-сервер (in-browser) ---------- */

  function route(method, path, body) {
    var parts = String(path || '').split('?')[0].replace(/^\/+/, '').split('/').filter(Boolean);
    if (parts[0] === 'api') parts.shift();
    if (!parts.length) return err(404, 'NOT_FOUND', 'Неизвестный маршрут: ' + path);
    if (parts[0] === 'models') return modelsMeta();
    var modelName = parts[0];
    if (!MODELS[modelName]) return err(404, 'MODEL_NOT_FOUND', 'Модель не найдена: ' + modelName);
    var id = parts[1] || null;
    var action;
    if (method === 'GET') action = 'read';
    else if (method === 'POST') action = 'create';
    else if (method === 'PUT' || method === 'PATCH') action = 'update';
    else if (method === 'DELETE') action = 'remove';
    else return err(405, 'METHOD_NOT_ALLOWED', 'Метод не поддерживается: ' + method);
    var role = Auth.user.role;
    if (!RBAC.can(role, action)) {
      var needRole = RBAC.required[action] >= 2 ? 'admin' : (RBAC.required[action] >= 1 ? 'editor' : 'guest');
      return err(403, 'FORBIDDEN', 'Недостаточно прав: операция «' + action + '» требует роль ' + needRole + ' (текущая роль: ' + role + ')');
    }
    switch (action) {
      case 'read': return id ? get(modelName, id) : list(modelName, body || {});
      case 'create': return create(modelName, body);
      case 'update': return id ? update(modelName, id, body) : err(400, 'BAD_REQUEST', 'Не указан ID записи');
      case 'remove': return id ? remove(modelName, id) : err(400, 'BAD_REQUEST', 'Не указан ID записи');
    }
  }

  var Server = {
    log: [],
    handle: function (method, path, body) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          var res = route(method, path, body);
          Server.log.push({ ts: new Date().toISOString(), method: method, path: path, status: res.status, role: Auth.user.role });
          if (Server.log.length > 200) Server.log.splice(0, Server.log.length - 200);
          resolve(res);
        }, 40);
      });
    }
  };
  Data.Server = Server;

  function request(method, path, params) {
    return Server.handle(method, path, params).then(function (res) {
      if (res.ok) return res.data;
      var e = res.data && res.data.error ? res.data.error : {};
      throw new ApiError(res.status, e.code || 'ERROR', e.message || 'Ошибка запроса', e.fields);
    });
  }

  var api = {
    models: function () { return request('GET', '/api/models'); },
    list: function (model, params) { return request('GET', '/api/' + encodeURIComponent(model), params || {}); },
    get: function (model, id) { return request('GET', '/api/' + encodeURIComponent(model) + '/' + encodeURIComponent(id)); },
    create: function (model, data) { return request('POST', '/api/' + encodeURIComponent(model), data); },
    update: function (model, id, data) { return request('PUT', '/api/' + encodeURIComponent(model) + '/' + encodeURIComponent(id), data); },
    remove: function (model, id) { return request('DELETE', '/api/' + encodeURIComponent(model) + '/' + encodeURIComponent(id)); }
  };
  Data.api = api;

  return Data;
});
