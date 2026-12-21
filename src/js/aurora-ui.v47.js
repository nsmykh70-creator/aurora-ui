/* Aurora UI 4.7 — linked global components and project JSON data bindings. */
(function(){
  'use strict';
  var root=document.querySelector('[data-a42-builder]'),platform=document.querySelector('[data-a46-platform]');
  if(!root||!platform||!window.Aurora||!window.Aurora.builder)return;
  var api=window.Aurora.builder,select=platform.querySelector('[data-a46-global-select]'),dataInput=platform.querySelector('[data-a47-data]'),status=platform.querySelector('[data-a46-status]');
  var baseGetProject=api.getProject;
  var project=baseGetProject?baseGetProject.call(api):null;
  if(!project){try{project=JSON.parse(localStorage.getItem('aurora-project-v46')||'null');}catch(e){project=null;}}
  if(!project||!Array.isArray(project.pages))return;
  project.version='4.8.0';project.data=project.data&&typeof project.data==='object'?project.data:{};
  var globals=[];try{var raw=localStorage.getItem('aurora-global-components-v46');globals=raw?JSON.parse(raw):[];}catch(e){globals=[];}if(!Array.isArray(globals))globals=[];
  function say(s){if(status)status.textContent=s;}
  function clone(x){return JSON.parse(JSON.stringify(x));}
  function uid(){return 'node-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
  function walk(list,fn){(list||[]).forEach(function(n,i){fn(n,list,i);if(n.children)walk(n.children,fn);});}
  function find(list,id){var out=null;walk(list,function(n){if(n.id===id)out=n;});return out;}
  function selectedNode(){var el=root.querySelector('[data-a44-node].is-selected');var id=el&&el.getAttribute('data-a44-node');var c=api.getConfig();return id?find(c.components,id):null;}
  function refresh(){select.innerHTML=globals.length?globals.map(function(g,i){return '<option value="'+i+'">'+String(g.name||'Компонент '+(i+1)).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);})+'</option>';}).join(''):'<option value="">Нет сохранённых компонентов</option>';}
  function persist(){try{if(baseGetProject){var fresh=baseGetProject.call(api);if(fresh&&Array.isArray(fresh.pages)){project.pages=fresh.pages;project.current=fresh.current;project.tokens=fresh.tokens||project.tokens;project.data=fresh.data&&typeof fresh.data==='object'?fresh.data:project.data;}}var c=api.getConfig();var p=project.pages.find(function(x){return x.id===project.current;});if(p)p.config=c;localStorage.setItem('aurora-project-v46',JSON.stringify(project));localStorage.setItem('aurora-project-v47',JSON.stringify(project));localStorage.setItem('aurora-global-components-v46',JSON.stringify(globals));}catch(e){say('Не удалось сохранить: '+e.message);}}
  function rekey(n){n.id=uid();(n.children||[]).forEach(rekey);}
  platform.querySelector('[data-a46-global-save]').addEventListener('click',function(){try{var stored=JSON.parse(localStorage.getItem('aurora-global-components-v46')||'[]');if(Array.isArray(stored))globals=stored;refresh();}catch(e){say('Не удалось перечитать библиотеку компонентов.');}},false);
  platform.querySelector('[data-a47-global-linked]').addEventListener('click',function(){var g=globals[Number(select.value)];if(!g){say('Сначала выберите мастер-компонент.');return;}var c=api.getConfig(),node=clone(g.node);rekey(node);node.auroraGlobalId=g.id;c.components.push(node);api.loadConfig(c);persist();say('Добавлен связанный экземпляр. Он будет обновляться вместе с мастером.');});
  platform.querySelector('[data-a47-global-update]').addEventListener('click',function(){var g=globals[Number(select.value)],node=selectedNode();if(!g||!node){say('Выберите мастер в списке и элемент на холсте.');return;}var source=clone(node);delete source.auroraGlobalId;g.node=source;var count=0;project.pages.forEach(function(page){walk(page.config.components,function(n,list,index){if(n.auroraGlobalId===g.id){var id=n.id,replacement=clone(source);replacement.id=id;replacement.auroraGlobalId=g.id;list[index]=replacement;count++;}});});if(api.replaceProjectPages)api.replaceProjectPages(project.pages);var current=project.pages.find(function(p){return p.id===project.current;});if(current){api.loadConfig(current.config);}persist();say('Мастер обновлён. Связанных экземпляров: '+count+'.');});
  function safeData(value,depth){if(depth>8)throw new Error('Глубина JSON ограничена 8 уровнями');if(value===null||typeof value==='boolean'||typeof value==='number')return value;if(typeof value==='string')return value.slice(0,5000);if(Array.isArray(value)){if(value.length>200)throw new Error('В массиве допускается не более 200 элементов');return value.map(function(v){return safeData(v,depth+1);});}if(typeof value==='object'){var keys=Object.keys(value);if(keys.length>100)throw new Error('В объекте допускается не более 100 ключей');var out={};keys.forEach(function(k){if(k.length>80)throw new Error('Слишком длинное имя ключа');out[k]=safeData(value[k],depth+1);});return out;}throw new Error('JSON содержит неподдерживаемый тип данных');}
  dataInput.value=JSON.stringify(project.data,null,2);
  platform.querySelector('[data-a47-data-apply]').addEventListener('click',function(){try{var parsed=JSON.parse(dataInput.value||'{}');if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')throw new Error('Корневое значение должно быть JSON-объектом');project.data=safeData(parsed,0);if(api.setProjectData)api.setProjectData(project.data);persist();say('Источник данных применён. Доступно ключей верхнего уровня: '+Object.keys(project.data).length+'.');}catch(e){say('Ошибка JSON: '+e.message);}});
  api.getProject=function(){persist();return clone(project);};
  var originalSave=api.saveProject;api.saveProject=function(){persist();if(originalSave)originalSave();};
  var saveButton=document.querySelector('[data-a43-save]');if(saveButton)saveButton.addEventListener('click',persist,true);
  // Exported text placeholders are resolved with text nodes only, never innerHTML.
  var bundleButton=root.querySelector('[data-a45-export-bundle]');if(bundleButton){bundleButton.addEventListener('click',function(){persist();},true);}
  var downloadProject=api.exportProject;api.getData=function(){return clone(project.data);};var baseSetProjectData=api.setProjectData;api.setProjectData=function(data){project.data=data&&typeof data==='object'&&!Array.isArray(data)?clone(data):{};if(baseSetProjectData)baseSetProjectData.call(api,project.data);persist();return clone(project.data);};api.getLinkedComponents=function(){return clone(globals);};
  refresh();persist();
  window.Aurora.version='4.8.0';window.Aurora.builder.version='4.8.0';
})();
