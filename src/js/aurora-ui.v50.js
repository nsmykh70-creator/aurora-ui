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
