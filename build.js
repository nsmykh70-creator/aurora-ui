#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = __dirname;
const cssDir = path.join(root, 'src', 'css');
const files = ['01-tokens-and-base.css','02-components.css','03-utilities.css','04-v4-primitives.css','05-v41-components.css','06-v42-builder.css','07-v43-projects.css','08-v45-editor.css','09-v46-platform.css','10-v47-data.css','11-v48-interactive.css','12-v49-workflows.css','13-v50-backend.css','14-v55-components.css'];
const css = files.map(f => fs.readFileSync(path.join(cssDir,f),'utf8').trim()).join('\n\n') + '\n';
fs.writeFileSync(path.join(root,'aurora-ui.css'), css);
const js = fs.readFileSync(path.join(root,'src/js/legacy.js'),'utf8').trim() + '\n\n' + fs.readFileSync(path.join(root,'src/js/aurora-ui.v4.js'),'utf8') + '\n\n' + fs.readFileSync(path.join(root,'src/js/aurora-ui.v44.js'),'utf8') + '\n\n' + fs.readFileSync(path.join(root,'src/js/aurora-ui.v46.js'),'utf8') + '\n\n' + fs.readFileSync(path.join(root,'src/js/aurora-ui.v47.js'),'utf8') + '\n\n' + fs.readFileSync(path.join(root,'src/js/aurora-ui.v48.js'),'utf8') + '\n\n' + fs.readFileSync(path.join(root,'src/js/aurora-ui.v49.js'),'utf8') + '\n\n' + fs.readFileSync(path.join(root,'src/js/aurora-ui.v50.js'),'utf8') + '\n\n' + fs.readFileSync(path.join(root,'src/js/aurora-ui.v55.js'),'utf8');
fs.writeFileSync(path.join(root,'aurora-ui.js'), js);
console.log(`Built Aurora UI ${require('./package.json').version}: ${css.length} CSS chars, ${js.length} JS chars`);
