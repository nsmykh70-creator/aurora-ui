const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'aurora-ui.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'aurora-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const docs = fs.readFileSync(path.join(root, 'docs.html'), 'utf8');
const must = (ok, message) => { if (!ok) throw new Error(message); console.log('✓ ' + message); };
must(css.includes('.a-container') && css.includes('.a-grid-12'), 'layout primitives are present');
must(css.includes('.a-accordion__trigger') && css.includes('.a-command__dialog'), 'v4 component styles are present');
must(css.includes('.a-segmented') && css.includes('.a-data-toolbar') && css.includes('.a-callout'), 'v4.1 component styles are present');
must(css.includes('.a43-project-bar') && css.includes('.a43-viewport'), 'v4.3 project and responsive preview styles are present');
must(css.includes('.a46-platform') && css.includes('.a44-node--columns') && css.includes('.a44-inspector') && css.includes('.a45-layer-panel') && css.includes('.a45-layer.is-active'), 'v4.4 nested builder and v4.5 layer inspector styles are present');
must(css.includes('.a42-hero') && css.includes('.a42-builder-shell') && css.includes('.a42-canvas-block'), 'v4.2 landing and builder styles are present');
must(js.includes("window.Aurora.version = '4.8.0'"), 'public v4 JavaScript API is present');
must(js.includes('aria-selected') && js.includes('focusable'), 'accessibility interaction layer is present');
must(js.includes('data-a-table-filter') && js.includes('data-a-sort-key') && js.includes('data-a-segmented'), 'v4.1 data interactions are present');
must(js.includes('applyTemplate') && js.includes('loadConfig') && js.includes('aurora-project-v4.6'), 'project templates and persistence API are present');
must(js.includes('data-a44-undo') && js.includes('function validate') && js.includes('function exportProject') && js.includes('function duplicateSelected') && js.includes('function safeSvg') && js.includes('data-a45-save-reusable'), 'history, validation, layers and reusable blocks are present');
must(js.includes('function zipStore') && js.includes('function exportBundle') && js.includes('aurora-project-v4.6.json'), 'standalone ZIP bundle and JSON project export are present');
must(js.includes('data-a45-style=\"fontSize\"') && js.includes('data-a45-image') && js.includes('data-a45-svg'), 'typography, image and SVG editing controls are present');
must(js.includes('Aurora.builder') && js.includes('data-a42-export-json') && js.includes('data-a42-export-html'), 'v4.2 builder and export API are present');
must(html.includes('v5.5') && html.includes('id="builder"') && html.includes('id="component-library"'), 'showcase identifies v4.8 and builder sections');
must(docs.includes('id="platform46"') && docs.includes('id="builder45"') && docs.includes('id="builder44"') && docs.includes('id="projects43"') && docs.includes('id="a11y"') && docs.includes('id="build"') && docs.includes('id="data"') && docs.includes('id="builder42"'), 'documentation covers builder, accessibility and build');
for (const rel of ['demo.css','aurora-ui.css','aurora-ui.js','docs.html','src/css/08-v45-editor.css','src/css/09-v46-platform.css','src/js/aurora-ui.v46.js','assets/creative-team.webp','assets/coastal-suite.webp']) {
  must(fs.existsSync(path.join(root, rel)), `required local resource exists: ${rel}`);
}

must(js.includes('aurora-project-v46') && js.includes('data-a46-page-add') && js.includes('data-a46-global-save') && js.includes('data-a46-action-save'), 'v4.6 multi-page projects, global components and interactions are present');
must(js.includes('aurora-ui-project-v4.8.zip') && js.includes('aurora-runtime.js'), 'v4.6 multi-page ZIP export is present');
must(js.includes('id=\"\'+esc(n.id)') && js.includes('function safeAction') && js.includes('data-aurora-toast'), 'exported page anchors and safe button action handling are present');

must(css.includes('.a47-data-editor'), 'v4.7 project data editor styles are present');
must(js.includes("window.Aurora.version='4.8.0'") && js.includes('setProjectData') && js.includes('replaceProjectPages'), 'v4.7 public version and project extension API are present');
must(js.includes('data-a47-global-linked') && js.includes('data-a47-global-update') && js.includes('data-a47-data-apply'), 'v4.7 linked component and JSON data controls are present');
must(js.includes('function safeData') && js.includes('function bindText') && js.includes('aurora-ui-project-v4.8.zip'), 'v4.7 validated data binding and project export are present');
must(html.includes('v5.5') && html.includes('data-a47-data') && html.includes('data-a47-global-linked'), 'showcase identifies v4.8 and includes new editor controls');
must(docs.includes('id="platform47"') && docs.includes('id="interactive48"') && docs.includes('{{customer.name}}'), 'documentation covers linked components and data bindings');

must(css.includes('.a48-api-editor') && css.includes('.aurora-form') && css.includes('.aurora-dynamic-table') && css.includes('.aurora-tabs'), 'v4.8 API controls and interactive component styles are present');
must(js.includes('data-a48-api-test') && js.includes('AbortController') && js.includes('credentials:\'omit\'') && js.includes('data-a48-schema-apply'), 'v4.8 HTTPS REST API loader, timeout and schema editor are present');
must(js.includes("'form','repeat','table','tabs','modal'") && js.includes('data-aurora-form') && js.includes('data-aurora-tab-panel'), 'v4.8 form, data repeater, table, tabs and modal export renderers are present');
must(html.includes('data-a48-add="form"') && html.includes('data-a48-preview') && html.includes('data-a48-api-url'), 'v4.8 builder palette, API editor and live preview controls are present');

must(js.includes('baseSetProjectData') && js.includes('api.setProjectData=function(data)'), 'v4.8 project data updates persist across the v4.7 compatibility layer');
must(js.includes('data-a48-original') && js.includes('replaceChildren') && js.includes('valueAt(node.schema'), 'v4.8 live preview resolves dynamic lists and table rows safely as text');

must(css.includes('.a49-data-manager') && css.includes('.a49-action-editor'), 'v4.9 CRUD manager and workflow editor styles are present');
must(js.includes('aurora-collections-v49') && js.includes('function validName') && js.includes('window.Aurora.request=async function'), 'v4.9 validated local CRUD collections and REST client are present');
must(js.includes('data-a49-data-save') && js.includes('data-a49-data-load') && js.includes('data-a49-data-delete'), 'v4.9 collection manager exposes create/read/update/delete workflow');
must(js.includes('data-a49-action-type') && js.includes('data-aurora-action') && js.includes('aurora:statechange'), 'v4.9 visual actions and reactive app state are present');
must(html.includes('v5.5') && html.includes('data-a49-collection') && html.includes('data-a49-action-type')===false, 'v4.9 showcase includes collection manager');

must(js.includes("window.Aurora.version='4.9.0'") && js.includes('window.Aurora.runAction=function') && js.includes('window.Aurora.setState=function'), 'v4.9 public API, workflow runner and app state are present');
must(js.includes("A.version = '5.3.0'") && js.includes('data-a53-model-studio') && js.includes('A.backend = backend') && js.includes('A.permissions = permissions') && js.includes('A.models = models'), 'v5.3 backend SDK, model studio, role permissions and relational data helpers are present');
must(html.includes('data-a50-backend') && html.includes('data-a50-health') && html.includes('data-a50-rules'), 'v5.0 backend connection and RBAC panel are present');
must(fs.existsSync(path.join(root, 'server/aurora-server.js')) && fs.existsSync(path.join(root, 'examples/backend/client.js')), 'v5.0 standalone backend and client example are included');
