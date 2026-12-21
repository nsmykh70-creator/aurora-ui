const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../src/js/aurora-ui.v50.js'), 'utf8');
const requests = [];
const context = {
  window: { Aurora: {}, location: { protocol: 'https:' } },
  document: { querySelector: () => null, dispatchEvent: () => {}, addEventListener: () => {} },
  CustomEvent: function(type, init) { this.type = type; this.detail = init && init.detail; },
  AbortController,
  setTimeout,
  clearTimeout,
  URLSearchParams,
  fetch: async (url, init) => {
    requests.push({ url, init });
    let body = {};
    if (url.endsWith('/auth/login')) body = { user: { id: 'u1', email: 'admin@example.test', role: 'admin' } };
    else if (url.endsWith('/collections/orders')) body = { items: [{ id: 'o1', customerId: 'c1' }] };
    else if (url.endsWith('/collections/customers/c1')) body = { item: { id: 'c1', name: 'Ada' } };
    else if (url.endsWith('/collections/orderLines')) body = { items: [{ id: 'l1', orderId: 'o1' }] };
    else if (url.endsWith('/data/users')) body = { items: [{ id: 'u2', name: 'Grace' }], total: 1, limit: 50, offset: 0 };
    else if (url.endsWith('/data/users/u2')) body = { item: { id: 'u2', name: 'Grace' } };
    return { ok: true, status: 200, text: async () => JSON.stringify(body) };
  }
};
(async () => {
  vm.runInNewContext(source, context);
  const A = context.window.Aurora;
  if (A.version !== '5.3.0') throw new Error('SDK version mismatch');
  A.backend.configure({ baseUrl: '/api' });
  const user = await A.auth.login('admin@example.test', 'password');
  if (user.role !== 'admin' || !A.permissions.can('delete', 'orders')) throw new Error('Auth or permission helper failed');
  A.models.define('orders', { relations: { customer: { type: 'belongsTo', collection: 'customers', foreignKey: 'customerId' }, lines: { type: 'hasMany', collection: 'orderLines', foreignKey: 'orderId' } } });
  const hydrated = await A.models.resolve('orders', { id: 'o1', customerId: 'c1' });
  if (hydrated.customer.name !== 'Ada' || hydrated.lines.length !== 1) throw new Error('Model relation resolution failed');
  const modelData = A.models.data('users');
  const modelPage = await modelData.page();
  if (modelPage.items[0].name !== 'Grace' || (await modelData.find('u2')).id !== 'u2') throw new Error('Model data SDK failed');
  A.models.define('articles', { relations: [{ name: 'author', model: 'users', type: 'belongsTo', foreignKey: 'authorId' }] });
  const article = await A.models.resolve('articles', { id: 'a1', authorId: 'u2' });
  if (!article.author || article.author.id !== 'u2') throw new Error('Model-name relation hydration failed');
  if (!requests.some(r => r.url === '/api/auth/login' && r.init.credentials === 'same-origin')) throw new Error('SDK did not use same-origin credentials');
  console.log('✓ v5.3 browser SDK auth, RBAC, model data and relation helpers');
})().catch(error => { console.error(error); process.exitCode = 1; });
