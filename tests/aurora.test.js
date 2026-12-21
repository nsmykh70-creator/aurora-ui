/* Aurora UI 5.4.0 — тесты слоя данных: REST-контракт, валидация, RBAC, целостность, пагинация.
   Запуск: node tests/aurora.test.js (без внешних зависимостей). */
'use strict';

var path = require('path');
var assert = require('assert');
var Aurora = require(path.join(__dirname, '..', 'js', 'aurora.js'));
var Data = require(path.join(__dirname, '..', 'js', 'data.js'));

var tests = [];
var test = function (name, fn) { tests.push({ name: name, fn: fn }); };

var createdProductId = null;
var testReviewId = null;

/* ---------- утилиты ---------- */

test('escapeHtml экранирует HTML', function () {
  assert.strictEqual(Aurora.escapeHtml('<b class="x">Тест</b> & \'цитата\''),
    '&lt;b class=&quot;x&quot;&gt;Тест&lt;/b&gt; &amp; &#39;цитата&#39;');
});

test('formatNumber форматирует числа в ru-RU', function () {
  assert.strictEqual(Aurora.formatNumber(18990).replace(/\u00A0/g, ' '), '18 990');
  assert.strictEqual(Aurora.formatNumber('abc'), 'abc');
});

/* ---------- модели ---------- */

test('реестр моделей: 5 моделей, у каждой PK, связи согласованы с обеих сторон', function () {
  var names = Object.keys(Data.models).sort();
  assert.deepStrictEqual(names, ['employees', 'hotels', 'products', 'reviews', 'users']);
  Object.keys(Data.models).forEach(function (name) {
    var m = Data.models[name];
    var pk = m.fields.find(function (f) { return f.primary; });
    assert.ok(pk, name + ': нет первичного ключа');
    assert.strictEqual(pk.name, 'id', name + ': PK должен называться id');
    (m.relations || []).forEach(function (rel) {
      assert.ok(Data.models[rel.model], name + ': связь на неизвестную модель ' + rel.model);
      if (rel.type === 'hasMany') {
        var back = (Data.models[rel.model].relations || []).find(function (r) {
          return r.type === 'belongsTo' && r.model === name && r.foreignKey === rel.foreignKey;
        });
        assert.ok(back, name + ': у hasMany нет зеркального belongsTo (' + rel.model + '.' + rel.foreignKey + ')');
      }
    });
  });
});

/* ---------- аутентификация ---------- */

test('вход по e-mail из модели users назначает роль', function () {
  var u = Data.Auth.login('alina@aurora.dev');
  assert.ok(u, 'пользователь alina@aurora.dev не найден');
  assert.strictEqual(u.role, 'admin');
  Data.Auth.loginAs('guest');
});

/* ---------- RBAC ---------- */

test('гость может читать, но не может создавать', async function () {
  Data.Auth.loginAs('guest');
  var r1 = await Data.Server.handle('GET', '/api/users');
  assert.strictEqual(r1.status, 200);
  assert.ok(r1.data.items.length > 0);
  var r2 = await Data.Server.handle('POST', '/api/users', { name: 'Тест', email: 'test-guest@aurora.dev', role: 'editor' });
  assert.strictEqual(r2.status, 403);
  assert.strictEqual(r2.data.error.code, 'FORBIDDEN');
});

test('редактор может создавать (201), но не может удалять (403)', async function () {
  Data.Auth.loginAs('editor');
  var c = await Data.Server.handle('POST', '/api/products', { title: 'Тест-товар', price: 100, category: 'home', stock: 1 });
  assert.strictEqual(c.status, 201);
  createdProductId = c.data.id;
  var d = await Data.Server.handle('DELETE', '/api/products/' + createdProductId);
  assert.strictEqual(d.status, 403);
});

/* ---------- валидация ---------- */

test('валидация: обязательные поля, типы и enum', async function () {
  Data.Auth.loginAs('editor');
  var r = await Data.Server.handle('POST', '/api/products', { title: '', price: 'abc', category: 'food' });
  assert.strictEqual(r.status, 422);
  assert.strictEqual(r.data.error.code, 'VALIDATION');
  assert.ok(r.data.error.fields.title, 'нет ошибки по title');
  assert.ok(r.data.error.fields.price, 'нет ошибки по price');
  assert.ok(r.data.error.fields.category, 'нет ошибки по category');
});

test('уникальность email отклоняет дубликат', async function () {
  var r = await Data.Server.handle('POST', '/api/users', { name: 'Дубль', email: 'alina@aurora.dev', role: 'editor' });
  assert.strictEqual(r.status, 422);
  assert.strictEqual(r.data.error.fields.email, 'Значение уже используется');
});

test('внешний ключ на несуществующую запись отклоняется', async function () {
  var r = await Data.Server.handle('POST', '/api/reviews', {
    text: 'Тест', rating: 5, date: '2025-05-01', authorId: 'nope'
  });
  assert.strictEqual(r.status, 422);
  assert.ok(r.data.error.fields.authorId, 'нет ошибки по authorId');
});

test('некорректная дата отклоняется', async function () {
  var r = await Data.Server.handle('POST', '/api/employees', {
    fullName: 'Тест Сотрудник', position: 'Разработчик', department: 'engineering',
    salary: 50000, hiredAt: '01.01.2025', email: 'test-emp@aurora.dev'
  });
  assert.strictEqual(r.status, 422);
  assert.ok(r.data.error.fields.hiredAt, 'нет ошибки по hiredAt');
});

test('некорректный JSON отклоняется, корректное обновление проходит', async function () {
  var bad = await Data.Server.handle('PUT', '/api/hotels/h1', { amenities: '{oops' });
  assert.strictEqual(bad.status, 422);
  assert.ok(bad.data.error.fields.amenities, 'нет ошибки по amenities');
  var good = await Data.Server.handle('PUT', '/api/hotels/h1', { pricePerNight: 13000 });
  assert.strictEqual(good.status, 200);
  assert.strictEqual(good.data.pricePerNight, 13000);
});

/* ---------- CRUD и связи ---------- */

test('создание отзыва со связями проходит, запись читается по ID', async function () {
  var r = await Data.Server.handle('POST', '/api/reviews', {
    text: 'Отличный тестовый товар', rating: 5, date: '2025-06-01',
    authorId: 'u1', productId: createdProductId, hotelId: null
  });
  assert.strictEqual(r.status, 201);
  testReviewId = r.data.id;
  var g = await Data.Server.handle('GET', '/api/reviews/' + testReviewId);
  assert.strictEqual(g.status, 200);
  assert.strictEqual(g.data.productId, createdProductId);
  assert.strictEqual(g.data.authorId, 'u1');
  assert.strictEqual(g.data.date, '2025-06-01');
});

test('создание пользователя заполняет createdAt автоматически', async function () {
  Data.Auth.loginAs('editor');
  var c = await Data.Server.handle('POST', '/api/users', { name: 'Тест-Пользователь', email: 'created-user-test@aurora.dev', role: 'editor' });
  assert.strictEqual(c.status, 201);
  assert.ok(c.data.createdAt, 'createdAt не заполнен');
  assert.strictEqual(c.data.createdAt, new Date().toISOString().slice(0, 10));
  Data.Auth.loginAs('admin');
  var d = await Data.Server.handle('DELETE', '/api/users/' + c.data.id);
  assert.strictEqual(d.status, 200);
});

test('обновление записи возвращает новые значения', async function () {
  var r = await Data.Server.handle('PUT', '/api/products/' + createdProductId, { price: 200 });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.data.price, 200);
  assert.strictEqual(r.data.title, 'Тест-товар', 'неизменённые поля не должны потеряться');
});

test('получение несуществующей записи — 404', async function () {
  var r = await Data.Server.handle('GET', '/api/products/zzz-не-существует');
  assert.strictEqual(r.status, 404);
  assert.strictEqual(r.data.error.code, 'NOT_FOUND');
});

/* ---------- поиск и пагинация ---------- */

test('поиск фильтрует записи по строковым и enum-полям', async function () {
  var r = await Data.Server.handle('GET', '/api/products', { search: 'aurora' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.data.total, 5, 'ожидается 5 товаров со словом Aurora в названии (Watch, Sound, Худи, Футболка, Лампа)');
  r.data.items.forEach(function (p) {
    assert.ok(/aurora/i.test(p.title), 'в выдаче товар без Aurora в названии: ' + p.title);
  });
});

test('пагинация: 25 записей на страницу, страницы и total корректны', async function () {
  for (var i = 0; i < 30; i++) {
    var c = await Data.Server.handle('POST', '/api/products', {
      title: 'Пагинация-' + i, price: 10 + i, category: 'sport', stock: 5
    });
    assert.strictEqual(c.status, 201);
  }
  var r = await Data.Server.handle('GET', '/api/products', { page: 2 });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.data.perPage, 25);
  assert.strictEqual(r.data.total, 43, '12 демо + 1 тест-товар + 30 созданных');
  assert.strictEqual(r.data.pages, 2);
  assert.strictEqual(r.data.items.length, 18, 'на второй странице 43 - 25 записей');
  var over = await Data.Server.handle('GET', '/api/products', { page: 99 });
  assert.strictEqual(over.data.page, 2, 'запрос страницы за пределами диапазона ограничивается');
});

/* ---------- удаление и целостность ---------- */

test('администратор удаляет; необязательные связи обнуляются, обязательные блокируют удаление (409)', async function () {
  Data.Auth.loginAs('admin');
  var c = await Data.Server.handle('POST', '/api/products', { title: 'Одноразовый товар', price: 1, category: 'home' });
  assert.strictEqual(c.status, 201);
  var d = await Data.Server.handle('DELETE', '/api/products/' + c.data.id);
  assert.strictEqual(d.status, 200);
  var g = await Data.Server.handle('GET', '/api/products/' + c.data.id);
  assert.strictEqual(g.status, 404);

  // nullable-связь reviews.productId — обнуляется, товар удаляется успешно
  var d2 = await Data.Server.handle('DELETE', '/api/products/' + createdProductId);
  assert.strictEqual(d2.status, 200);
  var gr = await Data.Server.handle('GET', '/api/reviews/' + testReviewId);
  assert.strictEqual(gr.status, 200);
  assert.strictEqual(gr.data.productId, null, 'nullable связь productId должна обнулиться');

  // обязательная связь reviews.authorId — удаление пользователя блокируется
  var blocked = await Data.Server.handle('DELETE', '/api/users/u1');
  assert.strictEqual(blocked.status, 409);
  assert.strictEqual(blocked.data.error.code, 'CONFLICT');
});

test('после очистки тестовых данных исходный объём восстанавливается', async function () {
  var r = await Data.Server.handle('GET', '/api/products', { search: 'Пагинация-', perPage: 100 });
  assert.strictEqual(r.status, 200);
  for (var i = 0; i < r.data.items.length; i++) {
    var d = await Data.Server.handle('DELETE', '/api/products/' + r.data.items[i].id);
    assert.strictEqual(d.status, 200);
  }
  var after = await Data.Server.handle('GET', '/api/products');
  assert.strictEqual(after.data.total, 12, 'должны остаться 12 демо-товаров');
});

/* ---------- сервисные маршруты ---------- */

test('метаданные моделей отдаются через GET /api/models', async function () {
  var r = await Data.Server.handle('GET', '/api/models');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.data.models.length, 5);
  var reviews = r.data.models.find(function (m) { return m.name === 'reviews'; });
  assert.ok(reviews, 'в метаданных нет модели reviews');
  assert.ok(reviews.fields.some(function (f) { return f.references === 'users'; }), 'нет поля со ссылкой на users');
  assert.ok(reviews.relations.length >= 3, 'у reviews должны быть 3 связи');
});

test('журнал аудита сервера заполняется реальными вызовами', function () {
  assert.ok(Data.Server.log.length > 10, 'журнал почти пуст');
  var sample = Data.Server.log[Data.Server.log.length - 1];
  assert.ok(sample.method && sample.path && sample.status && sample.role, 'запись журнала неполная: ' + JSON.stringify(sample));
});

test('неизвестная модель и неподдерживаемый метод дают 404/405', async function () {
  var r1 = await Data.Server.handle('GET', '/api/unknown-model');
  assert.strictEqual(r1.status, 404);
  var r2 = await Data.Server.handle('HEAD', '/api/users');
  assert.strictEqual(r2.status, 405);
});

/* ---------- запуск ---------- */

(async function run() {
  var passed = 0;
  var failed = 0;
  var failures = [];
  for (var i = 0; i < tests.length; i++) {
    var t = tests[i];
    try {
      await t.fn();
      passed++;
      console.log('  ok  ' + t.name);
    } catch (e) {
      failed++;
      failures.push({ name: t.name, error: e });
      console.error('FAIL  ' + t.name + ' — ' + (e && e.message ? e.message : e));
    }
  }
  console.log('\nПройдено: ' + passed + ' · Провалено: ' + failed + ' · Всего: ' + tests.length);
  if (failed > 0) process.exit(1);
})();
