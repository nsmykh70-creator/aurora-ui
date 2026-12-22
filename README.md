# Aurora UI 5.4.0

Design system, visual builder and **Model Studio** — standalone CSS/JS, no external dependencies, no CDN.

## 5.4.0 — Model Studio (ER-редактор моделей и Data Explorer)

Новая страница **`studio.html`** объединяет два инструмента уровня 5.4.0 поверх базы 5.3 (без поломки обратной совместимости):

- **ER-редактор** — карточки таблиц строятся из реальных моделей (`users`, `products`, `hotels`, `employees`, `reviews`); поля с пометками PK / FK / `*` (обязательное) / U (уникальное); связи 1:N (hasMany, оранжевые) и 0:1 (belongsTo, синие пунктирные) приходят к полю внешнего ключа; авто-раскладка, зум 50–150 %, панель деталей модели; карточки двигаются мышью, касанием и клавиатурой (стрелки, Shift — шаг 50 px); раскладка сохраняется в localStorage.
- **Data Explorer** — CRUD через REST-слой с RBAC: guest — чтение, editor — создание/изменение, admin — удаление; типизированные формы; пагинация 25 записей на страницу; поиск; ошибки 403/404/409/422 показываются тостами и под полями формы.
- **REST-слой** (`js/data.js`) — контракт `GET /api/models`, `GET/POST /api/{model}`, `GET/PUT/DELETE /api/{model}/{id}`; валидация (типы, диапазоны, уникальность, внешние ключи, JSON), ссылочная целостность (409 при обязательной связи, обнуление необязательной), журнал аудита. In-browser хранилище (localStorage) рассчитано на замену реальным backend без изменения UI.
- **Дизайн-система** (`css/aurora.css`) — палитра белый/синий/оранжевый, лиловые и фиолетовые оттенки не используются; лёгкая витрина компонентов — `showcase.html`.

### Быстрый старт (5.4.0)

Откройте `studio.html` — сборка не нужна (работает и с `file://`). Переключатель роли в шапке меняет RBAC-контекст. Тесты Model Studio: `npm run test:studio`.

### Проверка (реальный запуск в этой сборке)

- `npm test` — весь набор: 8 наборов тестов 5.3 (сервер, SQL-адаптеры, авторизация, модели, связи) **и** 22 проверки Model Studio + проверка HTML — все проходят.
- Проверка HTML: index.html (109 ID), studio.html (3), showcase.html (22) — дубликатов нет, все локальные ресурсы на месте.
- Headless Chromium: `index.html` и `studio.html` открываются без ошибок страницы и консоли; ER строит 5 карточек; запись создаётся через форму (счётчик обновляется); ошибка уникальности выводится под полем email; кнопки блокируются согласно роли; карточка ER перемещается стрелками.

---


Standalone, namespaced CSS design system and progressive-enhancement interaction layer. No runtime framework, no external dependencies, no CDN requirement.

## Visual builder 4.5

The showcase includes a hierarchical layer panel, duplicate and style-copy actions, reusable blocks stored locally, typography and color controls, free positioning, and embedded image/SVG elements. Projects remain JSON-based and support responsive Desktop/Tablet/Mobile styles. Image files are embedded as data URLs (up to 5 MB per image). SVG input is sanitized to a restricted element/attribute set. The “Скачать проект ZIP” action creates a standalone package containing HTML, CSS, project JSON and embedded media.

## Quick start

```html
<link rel="stylesheet" href="aurora-ui.css">
<script src="aurora-ui.js" defer></script>
<button class="a-btn a-btn--primary">Continue</button>
<div class="a-container a-stack" style="--a-stack-gap:1.5rem">
  <h1 class="a-text-xl a-font-bold">Hello, Aurora</h1>
  <div class="a-grid a-grid-auto-fit a-gap-4">...</div>
</div>
```

## Documentation and showcase

Open `index.html` for the redesigned Russian showcase and interactive visual builder. Open `docs.html` for the component and API guide. A minimal English starter is available at `examples/starter.html`.

## Build from source

Requires Node.js 18+; no npm dependencies are installed. Run `npm run build` to concatenate the modular CSS and JavaScript sources into the distributable files. Run `npm run check` for JavaScript syntax validation and `npm test` for package smoke checks.

## Source layout

- `src/css/01-tokens-and-base.css` — design tokens and reset
- `src/css/02-components.css` — component styles
- `src/css/03-utilities.css` — utility and responsive API
- `src/css/04-v4-primitives.css` — v4 layout/accessibility primitives
- `src/css/05-v41-components.css` — v4.1 data and status components
- `src/css/06-v42-builder.css` — v4.2 showcase and visual builder
- `src/css/07-v43-projects.css` — v4.3 project workflow and v4.4 builder styles
- `src/js/legacy.js` — v3-compatible interactions
- `src/js/aurora-ui.v4.js` — v4 accessible interaction layer
- `src/js/aurora-ui.v44.js` — v4.4 hierarchical visual builder

## v4.4 features

- Nested page structure: sections, containers, columns and grids.
- Drag-and-drop between layout containers and root canvas.
- Responsive per-device width, max-width, padding, gap and alignment settings.
- Section library, Undo/Redo history and complete JSON project export.
- Backward-compatible import of v4.3 component configurations.

## v4.3 features

- Ready-to-use Dashboard, CRM, E-commerce, Booking and SaaS page templates.
- Save projects locally and import/export JSON configurations.
- Desktop, tablet and mobile canvas preview modes.

## v4.2 features

- Visual component builder with add, drag/drop reorder, inline text editing, remove and reset controls.
- Live theme token editor for primary color, corner radius and surface tone.
- HTML/CSS and JSON configuration export.
- Public builder API: `Aurora.builder.getConfig()` and `Aurora.builder.reset()`.
- Refreshed responsive Russian showcase and component gallery.

## v4.1 features

- Segmented controls with keyboard navigation and controlled content panels.
- Client-side filtering for small rendered tables, result counts and empty states.
- Sortable table headers with numeric-aware comparison and ARIA sort state.
- Additional callout, progress and data-toolbar styles.

## v4.0 features

- Modular source and deterministic no-dependency build.
- Container, stack, cluster, 12-column grid and flow primitives.
- Focus return/trap for dialogs; ARIA state and keyboard navigation for tabs.
- Accessible accordion primitive, copy control, password visibility toggle, command palette hooks and mobile nav hooks.
- Theme API: `Aurora.setTheme('dark')`, `Aurora.setTheme('light')`; toast API: `Aurora.toast('Saved', 'success')`.
- Print and forced-colors support, reduced-motion handling.

## Compatibility

Existing `a-*` classes and demo markup are retained as the v3 compatibility layer. New classes are additive. Aurora is a Tailwind-inspired namespaced utility API, **not** a byte-for-byte Tailwind replacement: Tailwind arbitrary values, plugins and class names are not automatically supported.

## Release validation

The package includes JavaScript syntax checks, smoke tests, stylesheet parsing and local HTML-reference checks. A full real-browser and assistive-technology matrix, plus application-level security/performance review, is still required before deploying it in a production application.

MIT — see `LICENSE`.


## Aurora UI 5.2 — multi-page visual platform

- Multi-page project model with page creation, rename, delete, switching and local persistence.
- Global design tokens: primary/accent/text/surface colors, radius and font family.
- Reusable global component library shared across pages.
- Button interaction presets: external URL, toast notification and in-page anchor scroll.
- Multi-page ZIP export with one HTML file per page, shared CSS, runtime, JSON project and README.
- 4.3–4.5 single-page project import remains supported by the existing validator.

Run `npm run build`, `npm run check` and `npm test` to validate the distribution.


## Aurora UI 5.2 — linked components and data bindings

- Linked global component instances can be inserted across pages and updated from a master component.
- Project JSON data source supports bounded, validated JSON objects and nested keys.
- Use `{{customer.name}}` placeholders in headings, text, buttons, cards and metric labels; values are safely HTML-escaped during multi-page ZIP export.
- Existing independent component copies remain independent.
- Project format retains the multi-page 4.6 structure and adds a `data` object.


## Aurora UI 4.9 — интерактивные компоненты и API

- Added form, dynamic repeater, data table, tabs and modal component types.
- Component schemas are editable as bounded JSON in the builder.
- Forms use native browser validation; exported demo submit handler displays a local confirmation and does not transmit form data.
- REST API loader supports HTTPS GET/POST JSON requests, CORS, 10-second timeout, 1 MB response limit and namespaced project data. No credentials or API secrets are stored or sent by the built-in connector.
- Live data preview resolves `{{path.to.value}}` placeholders on the canvas.
- Dynamic list and table renderers resolve arrays from project JSON data during export.

Run `npm run build`, `npm run check` and `npm test`.


## Aurora UI 4.9 — app workflows and CRUD

- Visual button actions: URL, toast, scroll, project navigation, state updates, modal open and HTTPS API GET/POST.
- Local JSON collections with CRUD helpers: `Aurora.builder.data.all/find/create/update/remove`.
- `Aurora.builder.request({ url, method, body })` supports HTTPS GET/POST/PUT/PATCH/DELETE with a 10-second timeout, omitted credentials and a 1 MB response limit.
- Local collections are browser storage for prototypes, not a production database. Do not store secrets or sensitive personal data there. Client-side role checks are not an authorization boundary; enforce permissions on the server.

## Aurora UI 5.2 — backend starter, auth and RBAC

Aurora 5.0 adds a standalone Node.js 18+ backend starter using built-in modules only. It is intentionally separate from the CSS framework and can be deployed behind a same-origin reverse proxy.

### Start the reference API

```bash
# Linux/macOS shell; use a secret password of at least 12 characters.
export AURORA_ADMIN_EMAIL="admin@example.com"
export AURORA_ADMIN_PASSWORD="replace-with-a-long-random-password"
NODE_ENV=production npm run start:server
```

The API listens on `127.0.0.1:8787` by default. Put it behind HTTPS and a reverse proxy; do not expose the Node process directly. The example enables trusted-proxy IP/protocol headers only because it binds to loopback; do not enable `trustProxy` on an internet-facing listener unless the proxy strips and rewrites forwarded headers. Without SQL, data and users use `.aurora-data/store.json` and sessions remain in memory. With PostgreSQL/MySQL configured, collections, users, sessions and model definitions are persisted in SQL.

### API routes

- `GET /api/health`
- `POST /api/auth/register` — public registration; new accounts always receive the `user` role.
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/collections/:name?limit=50&offset=0`
- `GET /api/collections/:name/:id`
- `POST /api/collections/:name`
- `PUT /api/collections/:name/:id`
- `DELETE /api/collections/:name/:id`

Passwords use Node.js `scrypt` with per-user random salts. Session identifiers are random opaque tokens in HttpOnly, SameSite=Lax cookies. Mutating requests reject cross-origin origins and `Sec-Fetch-Site: cross-site`; the default deployment model is same-origin. Rate limits apply to login and registration. Request JSON is limited to 64 KB. The sample data store serializes writes to an atomic temporary file.

### Server-side role rules

The default roles are `admin`, `manager`, and `user`. Configure server permissions using `AURORA_ROLE_RULES` as JSON. Example:

```json
{
  "admin": { "*": ["read", "create", "update", "delete"] },
  "manager": { "customers": ["read", "create", "update"], "catalog": ["read"] },
  "user": { "catalog": ["read"] }
}
```

The browser-side `Aurora.permissions` helper is only for UX. The server independently checks every protected operation. Public registration cannot choose a role. Bootstrap the initial administrator with `AURORA_ADMIN_EMAIL` and `AURORA_ADMIN_PASSWORD` before first startup.

### Browser SDK

```js
Aurora.backend.configure({ baseUrl: '/api' });
await Aurora.auth.login('admin@example.com', 'your-long-password');
const customers = Aurora.backend.collection('customers');
const created = await customers.create({ name: 'Ada' });
await customers.update(created.id, { active: true });
const page = await customers.page({ limit: 25, offset: 0 });
```

The SDK exposes `Aurora.auth`, `Aurora.backend`, `Aurora.permissions` and `Aurora.models`. Model definitions support `belongsTo`, `hasOne` and `hasMany` relations, resolved through collection requests. Model metadata is managed through the admin-only `/api/models` registry and `Aurora.models.list/save/update/remove`. SQL mode provisions typed physical tables and foreign keys for `belongsTo` relations. See `examples/backend/client.js`.

### Production boundary

This backend is a reference starter, not a complete managed production platform. Before public deployment, add a persistent session store, database migrations and backups, email verification, password reset, account lockout/abuse monitoring, audit logging, secret management, observability, a formal CSRF strategy for cross-site deployments, and a reviewed reverse-proxy/TLS configuration. Do not store payment-card data or sensitive records in the sample JSON file. Never put API secrets in browser code.


## Aurora UI 5.2 — PostgreSQL и MySQL

The backend can persist application collections in PostgreSQL or MySQL. Install exactly one optional driver (`npm install pg` or `npm install mysql2`), configure `AURORA_DB_DRIVER` and `AURORA_DATABASE_URL`, then run `npm run db:migrate` before starting the API. The migration runner creates `aurora_schema_migrations` and `aurora_records`; record payloads use JSONB on PostgreSQL and JSON on MySQL. All values are parameterized, updates use transactions, and collection/id is the composite primary key.

```bash
# PostgreSQL
npm install pg
export AURORA_DB_DRIVER=postgres
export AURORA_DATABASE_URL='postgresql://aurora:password@127.0.0.1:5432/aurora'
npm run db:migrate
npm run start:server

# Or MySQL (install mysql2 instead)
```

If no SQL driver is configured, the existing JSON-file collection store remains the fallback. In 5.2, PostgreSQL/MySQL mode also stores user accounts and sessions in SQL. Existing JSON-file users are imported at startup; the original JSON file is not deleted. Session tokens are stored only as SHA-256 digests, with expiry timestamps and a foreign key to the user row. The full visual schema designer, many-to-many join-table management and WebSocket subscriptions remain future work. SQL model tables are not a complete ORM.


## Aurora UI 5.2 — persistent authentication

The SQL adapter creates `aurora_users` and `aurora_sessions` via migration `0002_auth`. Email addresses are unique. Session records contain a SHA-256 digest of the cookie token rather than the bearer token itself; expired sessions are rejected and can be pruned. Deleting a user cascades to its sessions. Existing users from the legacy JSON store are copied to SQL on startup when their email is not already present.

The JSON-file authentication fallback remains active when SQL is not configured. Configure PostgreSQL/MySQL exactly as in the 5.1 database section. For production, use HTTPS (`Secure` cookies), a restricted database account, TLS, backups and a secret manager for credentials. Mock-driver tests validate adapter behavior; run integration tests against actual PostgreSQL and MySQL instances before production deployment.


## Aurora UI 5.2 — model registry

Migration `0003_model_registry` creates `aurora_model_schemas` in PostgreSQL/MySQL. The admin-only API supports `GET /api/models`, `GET /api/models/:name`, `POST /api/models`, `PUT /api/models/:name` and `DELETE /api/models/:name`. A definition contains `name`, `collection`, `fields` (up to 50; types: `string`, `text`, `integer`, `number`, `boolean`, `date`, `datetime`, `json`) and optional `relations` (`belongsTo`, `hasOne`, `hasMany`). Names are restricted to safe identifiers. Without SQL, definitions are stored in the JSON-file fallback. In SQL mode, saving a model provisions a typed physical table and unique indexes; `belongsTo` relations generate foreign-key constraints.

Browser SDK example:

```js
await Aurora.models.save('Product', {
  collection: 'products',
  fields: [{ name: 'title', type: 'string', required: true }, { name: 'price', type: 'number' }],
  relations: []
});
const models = await Aurora.models.list();
```


## Aurora UI 5.3 — physical SQL models and CRUD

When PostgreSQL or MySQL is configured, saving a model provisions a physical table named `aurora_data_<collection>` with typed columns. New fields are applied additively; newly added fields start nullable to avoid breaking populated tables, while required-field rules are enforced by the API. Existing columns are never silently dropped or type-changed. Unique fields receive database unique indexes. Model rows support list/create/read/update/delete through `GET /api/data/:model`, `POST /api/data/:model`, `GET /api/data/:model/:id`, `PUT /api/data/:model/:id` and `DELETE /api/data/:model/:id`. The SDK exposes `Aurora.models.data(name).page/all/find/create/update/remove`. Endpoints require authentication and server-side collection permissions.


## Aurora UI 5.3 — модельные данные и связи

В 5.3 `GET /api/data/:model/:id`, `PUT /api/data/:model/:id` и `DELETE /api/data/:model/:id` дополняют list/create. SDK предоставляет `Aurora.models.data('posts').page/all/find/create/update/remove`. Сервер повторно проверяет разрешения RBAC, типы полей, обязательность и список разрешённых полей.

Для `belongsTo` сервер создаёт колонку внешнего ключа типа `VARCHAR(80)` (если она не задана) и SQL constraint на `id` целевой таблицы. Обновление целевого ID каскадируется, удаление родительской строки ограничивается при наличии дочерних записей. Целевая модель должна быть создана до сохранения модели-ссылки. `hasOne`/`hasMany` пока остаются описанием обратной стороны связи; генерация M:N join-таблиц не входит в 5.3. Изменения схемы остаются additive-only: автоматического удаления колонок и изменения типов нет.


## Aurora UI 5.5.0-alpha.1 — первая партия компонентов 5.5.0

Новые компоненты встроены в сборку (`src/css/14-v55-components.css`, `src/js/aurora-ui.v55.js`) и доступны сразу после подключения `aurora-ui.css` и `aurora-ui.js`:

- **Drawer** — боковая панель: `Aurora.v55.drawer.open(id)` / `close(id)`, кнопка открытия `data-a55-drawer-open="id"`. Focus trap, Esc, блокировка прокрутки; на мобильных — нижний лист.
- **Popover** — `data-a55-popover="id"` на триггере: позиционирование вверх/вниз по свободному месту, закрытие по клику вне и Esc.
- **Context Menu** — `data-a55-menu="id"` на зоне: пункты `role="menuitem"`, клавиши ↑/↓/Home/End/Enter, закрытие по Esc и клику вне.
- **Tree View** — `data-a55-tree` на корневом `<ul>`: progressive enhancement, раскрытие/выбор, стрелки и Home/End, roving tabindex, ARIA-роли tree/treeitem.
- **Timeline, Breadcrumbs, Sidebar, Skeleton, Spinner, Alerts** — CSS-компоненты на токенах `--a-*` с поддержкой тёмной темы и prefers-reduced-motion.
- **Upload** — `data-a55-upload` с `data-max-size` / `data-max-files`: drag&drop, список файлов, лимиты; файлы не покидают браузер.

Демонстрация — секция «Компоненты 5.5» в `index.html`, тесты — `tests/v55-components.test.js`. В следующих партиях 5.5.0: расширенные формы и маски, таблицы с фильтрами и выбором строк, Mega Menu, Charts, Calendar.

## Дорожная карта

План развития проекта — 5.5.0 компоненты (первая партия в разработке), 5.6.0 визуальный конструктор, 5.7.0 дизайн-система, 5.8.0 производительность, 5.9.0 инструменты разработчика, 6.0 платформа — см. [ROADMAP.md](ROADMAP.md).
