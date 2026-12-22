# Changelog

## 5.5.0-alpha.1 — первая партия компонентов 5.5.0 (в разработке)

### Добавлено
- **Drawer** (`data-a55-drawer-open`/`data-a55-drawer-close`, `Aurora.v55.drawer.open/close`): боковая панель с фокус-ловушкой, Esc, блокировкой прокрутки; на экранах ≤640px превращается в нижний лист.
- **Popover** (`data-a55-popover`): позиционирование вверх/вниз по свободному месту, закрытие по клику вне, Esc и прокрутке; `aria-haspopup`/`aria-expanded`.
- **Context Menu** (`data-a55-menu`): кастомное контекстное меню, клавиши ↑/↓/Home/End/Enter, закрытие по Esc, клику вне и прокрутке.
- **Tree View** (`data-a55-tree`): progressive enhancement вложенных списков — раскрытие, выбор, клавиши ↑/↓/←/→/Home/End, roving tabindex, роли `tree`/`treeitem`.
- **CSS-компоненты на токенах темы** (`src/css/14-v55-components.css`): Timeline, Breadcrumbs, Sidebar (с мобильным поведением), Skeleton, Spinner, Alerts (4 варианта с закрытием), Upload — поддержка тёмной темы и prefers-reduced-motion.
- **Upload** (`data-a55-upload` + `data-max-size`/`data-max-files`): drag&drop, список файлов с размерами и удалением, лимиты; файлы не покидают браузер.
- **Тесты**: `tests/v55-components.test.js` — 13 проверок сборки и демо-секции; демонстрация «Компоненты 5.5» в `index.html`.

## 5.4.0 — Model Studio: ER-редактор и Data Explorer (выпущена, релиз v5.4.0)

### Добавлено
- **ER-редактор моделей** (`studio.html`, `js/er-diagram.js`): карточки таблиц из реальных моделей Aurora Data, поля с пометками PK / FK / обязательное (*) / уникальное (U), связи hasMany (1:N, оранжевые) и belongsTo (0:1, синие пунктирные) с подписями кардинальности, авто-раскладка, зум 50–150 %, панель деталей модели, сохранение раскладки в localStorage.
- **Перемещение карточек** мышью, касанием (Pointer Events) и клавиатурой (стрелки; Shift — шаг 50 px).
- **Data Explorer** (`js/data-explorer.js`): CRUD через REST-слой с RBAC, типизированные формы (текст, число, дата, enum, переключатель, JSON, select внешних ключей), пагинация 25 записей на страницу, поиск, отображение внешних ключей именами связанных записей, ошибки API (403/404/409/422) тостами и под полями.
- **REST-слой Aurora Server (in-browser, `js/data.js`)**: `GET /api/models`, `GET/POST /api/{model}`, `GET/PUT/DELETE /api/{model}/{id}`; валидация (обязательность auto-полей пропускается, типы, диапазоны, уникальность, внешние ключи, JSON); ссылочная целостность (409 при обязательной связи, обнуление необязательной); журнал аудита.
- **RBAC-матрица**: guest — чтение; editor — создание/изменение; admin — удаление (действия блокируются и на UI, и на сервере).
- **Дизайн-система Model Studio** (`css/aurora.css`): токены белый/синий/оранжевый (лиловые и фиолетовые исключены), утилиты, компоненты и лёгкая витрина `showcase.html` с данными из REST-слоя.
- **Тесты**: `tests/aurora.test.js` — 22 проверки REST/валидации/RBAC/целостности/пагинации; `tests/check-html.js` — дубликаты ID и целостность ресурсов для index/studio/showcase. Скрипт `npm run test:studio`.

### Сохранено (обратная совместимость 5.3)
- Витрина `index.html`, визуальный редактор, документация `docs.html`, сервер `server/` (SQL CRUD/RBAC), полный набор тестов 5.3 — без изменений, кроме: версия в шапке витрины v5.0 → v5.4 и добавлены ссылки на Model Studio.

## 5.2.1
## 5.2.1
- Model definitions now provision physical PostgreSQL/MySQL tables with typed columns.
- Schema evolution is additive-only: new fields are added without silently dropping or altering stored data.
- Added SQL model-data API: paginated reads and validated inserts at `/api/data/:model`.
- Enforced model field allowlists, type checks and required-field validation for inserts.
- Added unique indexes for fields marked unique; additive required fields remain nullable at the SQL layer to preserve existing rows.
- Added tests for table provisioning, typed columns, model data reads/writes and validation.

## 4.8.0 — interactive application components and data sources
- Added form, dynamic list, data table, tabs and modal components.
- Added bounded JSON component-schema editor.
- Added browser-side HTTPS REST API loader for GET/POST JSON with CORS, timeout and response-size guard.
- Added live canvas preview for project data bindings.
- Added data-backed repeaters and tables to multi-page export runtime.
- Documented form demo submission behavior and API security limitations.

## 4.5.0 — visual editor and reusable design blocks
- Added hierarchical layer navigator with direct element selection.
- Added duplicate, copy-style and paste-style actions.
- Added locally stored reusable blocks and insert workflow.
- Added typography controls, text/background colors, border radius and free positioning per viewport.
- Added image and SVG elements; image files are embedded in project JSON and SVG is sanitized.
- Added a dependency-free ZIP project bundle with HTML, CSS, JSON and embedded media.
- Extended project validation and responsive HTML/CSS export for the new style properties.
- Preserved v4.3/v4.4 project import and existing component API.


## 4.4.0 — nested visual page builder

- Added hierarchical sections, containers, columns and grids.
- Added drag-and-drop nesting and reorder operations.
- Added responsive style values for Desktop, Tablet and Mobile.
- Added section library, undo/redo history and full project JSON export.
- Retained v4.3 JSON import compatibility and local project persistence.
- Updated builder documentation and package metadata.

## 4.3.0 — templates and project workflow

- Added five page presets: Dashboard, CRM, E-commerce, Booking and SaaS landing.
- Added local project save/restore using browser storage.
- Added JSON project import with schema/type validation.
- Added desktop/tablet/mobile responsive canvas preview modes.
- Added project workflow controls and responsive layout styling.
- Preserved the existing component API and v4.2 builder features.

## 4.2.0 — visual builder and refreshed showcase
- Redesigned the Russian landing/showcase page around the saved Aurora visual direction: airy blue-violet gradients, product preview, feature strip and component gallery.
- Added a no-dependency visual component builder with add/drag/reorder/remove interactions and inline text editing.
- Added live theme token controls for primary color, corner radius and surface style.
- Added HTML + CSS export and JSON configuration export; exposed `Aurora.builder.getConfig()` and `Aurora.builder.reset()`.
- Added responsive layouts and reduced-motion handling for the new showcase and builder.
- Preserved existing v3/v4 component API and added the v4.2 source modules.

## 4.1.0 — data interaction and component refinement
- Added accessible segmented controls with arrow-key navigation and linked panels.
- Added client-side filtering for pre-rendered tables, live result counts and empty states.
- Added sortable table headers with numeric-aware and locale-aware comparison plus `aria-sort`.
- Added segmented-control, data-toolbar, callout and native progress styles.
- Added documentation examples and explicit limits for client-side data handling.
- Preserved the v3/v4 class API; no runtime or package dependencies added.

## 4.0.0 — modular architecture and accessible primitives
- Split source into CSS and JavaScript modules with a deterministic build.
- Added layout primitives, accessible interaction hooks and documentation.
- Preserved the v3 class layer for compatibility.

## 3.0.0 — production-oriented framework release
- Split the framework stylesheet, showcase stylesheet and interactive JavaScript into independent files.
- Expanded responsive namespaced utilities and layout primitives; added additional breakpoints and component primitives.
- Added focus-visible, reduced-motion, forced-colors and print handling.
- Added local optimized WebP photography and replaced synthetic SVG placeholder scenes in the showcase.
- Added README, MIT license, package metadata and Tailwind migration guide.


## 4.6.0 — Multi-page visual platform

- Added multi-page projects with page tabs, page creation, rename and deletion.
- Added shared global design tokens for color, typography and shape.
- Added reusable global components that can be inserted on any page.
- Added button action presets for URL navigation, toast feedback and anchor scrolling.
- Added multi-page ZIP export with linked HTML pages and shared assets.
- Preserved the existing nested editor, responsive styling, layers, history and 4.5 import path.


## 4.7.0 — Linked components and data bindings

- Added linked global component instances that can be updated from a master across project pages.
- Added a validated project JSON data source with nested-key placeholders (`{{user.name}}`).
- Added safe HTML-escaped data interpolation to exported headings, text, buttons, cards and metrics.
- Preserved independent component insertion and 4.6 multi-page project compatibility.


## 4.9.0 — 2026-12-19

- Added visual button workflow actions and exported runtime handlers.
- Added local JSON collection manager and CRUD API.
- Added HTTPS REST request helper supporting GET, POST, PUT, PATCH and DELETE.
- Added application state get/set events and workflow API.
- Preserved 4.8 interactive components and data binding.

## 5.0.0 — 2026-12-19

- Added a standalone Node.js 18+ backend starter with no mandatory third-party runtime dependencies.
- Added registration/login/logout/me endpoints, scrypt password hashing, opaque HttpOnly sessions and server-side role checks.
- Added persistent JSON-backed CRUD API with bounded request bodies, safe JSON handling and atomic serialized writes.
- Added same-origin request checks, secure cookie mode in production, response security headers and auth rate limits.
- Added browser SDK: `Aurora.auth`, `Aurora.backend`, `Aurora.permissions` and relation-aware `Aurora.models` helpers.
- Added backend connection/session/RBAC panel to the visual builder.
- Added backend integration example and server integration tests.
- Documented deployment boundary: reference backend requires production hardening, durable sessions and a managed database before public use.


## 5.1.0 — 2026-12-19

- Added optional PostgreSQL (`pg`) and MySQL (`mysql2`) SQL adapters for application collections.
- Added parameterized CRUD operations over a shared JSON payload table, composite collection/id key and transactional updates.
- Added schema migration history and `npm run db:migrate`.
- Health endpoint reports active storage driver and API version 5.1.0.
- Preserved the JSON-file collection store as the no-dependency fallback.
- Authentication users still use the JSON file and sessions remain in-memory in this release.


## 5.2.0 — 2026-12-19

- Added SQL-backed user accounts for PostgreSQL and MySQL.
- Added persistent SQL sessions with SHA-256 token digests; raw session tokens are never stored in the database.
- Added cascading session cleanup when a user is deleted and expiry indexing/pruning.
- Added migration `0002_auth` with unique email constraints and session-to-user foreign keys.
- Existing JSON-file users are imported into the configured SQL database at startup without deleting the original file.
- Preserved JSON-file/in-memory authentication as the compatibility fallback when the injected/configured database does not expose auth methods.
- Health endpoint reports authentication storage and session persistence mode.
- Added SQL auth adapter and HTTP session persistence tests.
- Live PostgreSQL/MySQL integration tests still require real database services and are not represented by mock-driver tests.

- Added migration `0003_model_registry` and an admin-only model metadata API for validated fields and relation descriptors.
- Added SDK methods `Aurora.models.list/save/update/remove`; JSON-file fallback persists model definitions when SQL is not configured.
- Clarified that the model registry stores metadata only; physical table DDL and SQL foreign keys are not yet generated.


## 5.3.0 — 2026-12-19

- Completed model-data CRUD: fetch by ID, update and delete endpoints alongside list/create.
- Added `Aurora.models.data(name)` SDK resource with page/all/find/create/update/remove methods and change events.
- Added physical SQL foreign-key constraints for `belongsTo` relations in PostgreSQL and MySQL, with cascading key updates and restricted deletes.
- Automatically adds a string foreign-key column for each `belongsTo` relation when absent from the model definition.
- Added relation target validation and retained parameterized values and allowlisted SQL identifiers.
- Model updates remain additive-only; destructive column/type changes are not performed automatically.
- Live database integration testing still requires PostgreSQL/MySQL services.
