/* Aurora UI 5.5.0-alpha.1 — проверки первой партии компонентов.
   Запуск: node tests/v55-components.test.js */
'use strict';

const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'aurora-ui.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'aurora-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const build = fs.readFileSync(path.join(root, 'build.js'), 'utf8');
const must = (ok, message) => { if (!ok) throw new Error(message); console.log('✓ ' + message); };

must(css.includes('.a55-drawer') && css.includes('.a55-drawer__panel'), 'drawer styles are present');
must(css.includes('.a55-popover') && css.includes('.a55-menu'), 'popover and context menu styles are present');
must(css.includes('.a55-tree') && css.includes('.a55-timeline') && css.includes('.a55-breadcrumbs'), 'tree, timeline and breadcrumbs styles are present');
must(css.includes('.a55-skeleton') && css.includes('.a55-spinner'), 'skeleton and spinner styles are present');
must(css.includes('.a55-alert') && css.includes('.a55-upload'), 'alerts and upload styles are present');
must(css.includes('@media (prefers-reduced-motion: reduce)') && css.includes('a55-shimmer'), 'reduced motion is respected');
must(js.includes('Aurora.v55') && js.includes("v55.version = '5.5.0-alpha.1'"), 'v55 component API is present');
must(js.includes('data-a55-drawer-open') && js.includes('data-a55-popover') && js.includes('data-a55-menu'), 'declarative overlay hooks are present');
must(js.includes("setAttribute('role', 'dialog')"), 'drawer exposes dialog role');
must(js.includes("'ArrowRight'") && js.includes('aria-expanded'), 'tree keyboard navigation is present');
must(build.includes('14-v55-components.css') && build.includes('aurora-ui.v55.js'), 'build includes v55 sources');
must(html.includes('id="v55"') && html.includes('data-a55-tree') && html.includes('data-a55-upload'), 'showcase includes v55 demo section');
must(html.includes('data-max-size') && html.includes('data-max-files'), 'upload demo declares limits');

console.log('\nПройдено: 13 · Всего: 13 — v5.5 components');
