// Include aurora-ui.js on a same-origin app page, then configure the SDK.
Aurora.backend.configure({ baseUrl: '/api' });

// Register/login returns a public user profile; the HttpOnly session cookie is automatic.
// await Aurora.auth.login('admin@example.com', 'a-long-password-here');
// const customers = Aurora.backend.collection('customers');
// const created = await customers.create({ name: 'Ada Lovelace' });
// await customers.update(created.id, { active: true });
// const page = await customers.page({ limit: 25, offset: 0 });

Aurora.models.define('orders', {
  collection: 'orders',
  relations: {
    customer: { type: 'belongsTo', collection: 'customers', foreignKey: 'customerId' },
    lines: { type: 'hasMany', collection: 'orderLines', foreignKey: 'orderId' }
  }
});
// const orderWithRelations = await Aurora.models.resolve('orders', order);
