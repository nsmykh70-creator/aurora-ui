/* Aurora UI 4.2 visual builder. No dependencies; all exported content is generated from a fixed component schema. */
(function () {
  'use strict';
  var root = document.querySelector('[data-a42-builder]');
  if (!root) return;
  var canvas = root.querySelector('[data-a42-canvas]');
  var empty = root.querySelector('[data-a42-empty]');
  var blocks = [];
  var viewport = 'desktop';
  var selected = null;
  var sequence = 0;
  var color = root.querySelector('[data-a42-color]');
  var radius = root.querySelector('[data-a42-radius]');
  var radiusValue = root.querySelector('[data-a42-radius-value]');
  var surface = root.querySelector('[data-a42-surface]');
  var templates = {
    heading: {label:'Заголовок', title:'Ваш новый интерфейс', text:'Заголовок секции'},
    text: {label:'Описание', title:'', text:'Добавьте краткое описание вашего продукта или сервиса. Измените этот текст прямо в рабочей области.'},
    button: {label:'Кнопка', title:'', text:'Начать работу'},
    card: {label:'Карточка', title:'Новая возможность', text:'Опишите преимущество или ключевую функцию вашего продукта.'},
    stats: {label:'Метрики', title:'Ключевые показатели', text:'24|48|98%'}
  };
  function escapeHtml(value) { return String(value).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); }
  function makeBlock(type) {
    if (!templates[type]) return;
    sequence += 1;
    blocks.push({id:'block-'+sequence,type:type,title:templates[type].title,text:templates[type].text});
    selected = 'block-'+sequence;
    render();
  }
  function markup(block, exportMode) {
    var body = '';
    if (block.type === 'heading') body = '<h2 '+(exportMode?'':'data-a42-edit="title"')+'>'+escapeHtml(block.title || 'Заголовок')+'</h2>';
    if (block.type === 'text') body = '<p '+(exportMode?'':'data-a42-edit="text"')+'>'+escapeHtml(block.text)+'</p>';
    if (block.type === 'button') body = '<a class="aurora-button" href="#" '+(exportMode?'':'data-a42-edit="text"')+'>'+escapeHtml(block.text)+'</a>';
    if (block.type === 'card') body = '<article class="aurora-card"><h3 '+(exportMode?'':'data-a42-edit="title"')+'>'+escapeHtml(block.title)+'</h3><p '+(exportMode?'':'data-a42-edit="text"')+'>'+escapeHtml(block.text)+'</p></article>';
    if (block.type === 'stats') body = '<div class="aurora-stats"><div><b>'+escapeHtml((block.text.split('|')[0]||'24'))+'</b><span>Проекты</span></div><div><b>'+escapeHtml((block.text.split('|')[1]||'48'))+'</b><span>Команда</span></div><div><b>'+escapeHtml((block.text.split('|')[2]||'98%'))+'</b><span>Результат</span></div></div>';
    if (exportMode) return '<section class="aurora-block aurora-'+block.type+'">'+body+'</section>';
    return '<div class="a42-canvas-block'+(selected===block.id?' is-selected':'')+'" data-a42-block="'+block.id+'" draggable="true" tabindex="0" aria-label="'+templates[block.type].label+'; выберите для редактирования">'+body+'<button type="button" class="a42-block-remove" data-a42-remove="'+block.id+'" aria-label="Удалить компонент">×</button></div>';
  }
  function render() {
    canvas.innerHTML = blocks.length ? blocks.map(function (b) { return markup(b,false); }).join('') : '';
    if (!blocks.length && empty) canvas.appendChild(empty);
    canvas.style.setProperty('--a42-primary', color.value);
    canvas.style.setProperty('--a42-radius', radius.value+'px');
    canvas.style.background = surface.value === 'dark' ? '#182238' : (surface.value === 'soft' ? '#f5f7fc' : '#fff');
    canvas.querySelectorAll('[data-a42-block]').forEach(function (el) {
      var block = blocks.find(function (b) { return b.id === el.getAttribute('data-a42-block'); });
      var editable = el.querySelector('[data-a42-edit]');
      if (editable) {
        editable.contentEditable = 'true';
        editable.spellcheck = true;
        editable.addEventListener('input', function () { var field=editable.getAttribute('data-a42-edit'); block[field]=editable.textContent; });
        editable.addEventListener('keydown', function (e) { if (e.key === 'Enter' && block.type === 'heading') e.preventDefault(); });
      }
      el.addEventListener('click', function (e) { if (e.target.closest('[data-a42-remove]')) return; selected=block.id; canvas.querySelectorAll('[data-a42-block]').forEach(function (n) { n.classList.toggle('is-selected',n===el); }); });
      el.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/a42-block',block.id); e.dataTransfer.effectAllowed='move'; });
      el.addEventListener('dragover', function (e) { e.preventDefault(); });
      el.addEventListener('drop', function (e) { e.preventDefault(); var moving=e.dataTransfer.getData('text/a42-block'); if(!moving||moving===block.id)return; var from=blocks.findIndex(function(x){return x.id===moving;}); var to=blocks.findIndex(function(x){return x.id===block.id;}); if(from<0||to<0)return; var item=blocks.splice(from,1)[0]; blocks.splice(to,0,item); selected=moving; render(); });
    });
  }
  function download(name, content, mime) {
    var blob = new Blob([content], {type:mime+';charset=utf-8'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function(){URL.revokeObjectURL(url);},1000);
  }
  function exportHtml() {
    var css=':root{--aurora-primary:'+color.value+';--aurora-radius:'+radius.value+'px}body{font-family:Inter,system-ui,sans-serif;margin:0;padding:40px;background:'+(surface.value==='dark'?'#182238':surface.value==='soft'?'#f5f7fc':'#fff')+';color:'+(surface.value==='dark'?'#f5f7ff':'#17233b')+'}.aurora-block{margin:0 0 16px;padding:20px;border:1px solid #e5eaf2;border-radius:var(--aurora-radius);background:'+(surface.value==='dark'?'#222f48':'#fff')+'}.aurora-block h2{font-size:30px;margin:0 0 10px}.aurora-block p{line-height:1.65;color:#718096}.aurora-button{display:inline-block;padding:11px 18px;background:var(--aurora-primary);color:white;text-decoration:none;border-radius:var(--aurora-radius);font-weight:700}.aurora-stats{display:flex;gap:28px}.aurora-stats div{display:grid;gap:4px}.aurora-stats b{font-size:28px}.aurora-stats span{font-size:12px;color:#718096}.aurora-card{padding:4px}';
    var html='<!doctype html>\n<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aurora UI export</title><link rel="stylesheet" href="aurora-styles.css"></head><body>\n'+blocks.map(function(b){return markup(b,true);}).join('\n')+'\n</body></html>';
    download('aurora-page.html',html,'text/html'); download('aurora-styles.css',css,'text/css');
  }
  root.querySelectorAll('[data-a42-add]').forEach(function (button) {
    button.addEventListener('click',function(){makeBlock(button.getAttribute('data-a42-add'));});
    button.addEventListener('dragstart',function(e){e.dataTransfer.setData('text/a42-type',button.getAttribute('data-a42-add'));e.dataTransfer.effectAllowed='copy';});
  });
  canvas.addEventListener('dragover',function(e){e.preventDefault();canvas.classList.add('is-dragover');});
  canvas.addEventListener('dragleave',function(e){if(!canvas.contains(e.relatedTarget))canvas.classList.remove('is-dragover');});
  canvas.addEventListener('drop',function(e){e.preventDefault();canvas.classList.remove('is-dragover');var type=e.dataTransfer.getData('text/a42-type');if(type)makeBlock(type);});
  canvas.addEventListener('click',function(e){var remove=e.target.closest('[data-a42-remove]');if(!remove)return;var id=remove.getAttribute('data-a42-remove');blocks=blocks.filter(function(b){return b.id!==id;});if(selected===id)selected=null;render();});
  root.querySelector('[data-a42-reset]').addEventListener('click',function(){blocks=[];selected=null;render();});
  root.querySelector('[data-a42-export-html]').addEventListener('click',exportHtml);
  root.querySelector('[data-a42-export-json]').addEventListener('click',function(){download('aurora-config.json',JSON.stringify({version:'4.3.0',theme:{primary:color.value,radius:Number(radius.value),surface:surface.value},components:blocks},null,2),'application/json');});
  color.addEventListener('input',function(){root.querySelector('.a42-color-control code').textContent=color.value.toUpperCase();render();});
  radius.addEventListener('input',function(){radiusValue.textContent=radius.value+' px';render();});
  surface.addEventListener('change',render);
  render();
  window.Aurora = window.Aurora || {};
  window.Aurora.builder = {
    reset:function(){blocks=[];selected=null;render();},
    getConfig:function(){return {version:'4.3.0',theme:{primary:color.value,radius:Number(radius.value),surface:surface.value},viewport:viewport,components:blocks.map(function(b){return Object.assign({},b);})};},
    loadConfig:function(config){if(!config||!Array.isArray(config.components)||config.components.length>500||!config.theme||typeof config.theme!=='object')throw new Error('Некорректная конфигурация Aurora');blocks=config.components.filter(function(b){return b&&templates[b.type]&&typeof b.id==='string';}).map(function(b){return {id:b.id.slice(0,80),type:b.type,title:String(b.title||'').slice(0,5000),text:String(b.text||'').slice(0,10000)};});sequence=blocks.reduce(function(max,b){var match=/^block-(\d+)$/.exec(b.id);return match?Math.max(max,Number(match[1])):max;},0);selected=blocks.length?blocks[0].id:null;color.value=/^#[0-9a-f]{6}$/i.test(config.theme.primary)?config.theme.primary:'#356df3';radius.value=Math.max(4,Math.min(28,Number(config.theme.radius)||16));surface.value=['light','soft','dark'].indexOf(config.theme.surface)>=0?config.theme.surface:'light';root.querySelector('.a42-color-control code').textContent=color.value.toUpperCase();radiusValue.textContent=radius.value+' px';render();},
    applyTemplate:function(name){var presets={
      dashboard:[['heading','Панель управления','Ваш бизнес — под контролем'],['stats','Ключевые показатели','24|48|98%'],['card','Активность команды','Проекты, задачи и результаты собраны в одном месте.'],['text','','Следите за динамикой и принимайте решения на основе актуальных данных.']],
      crm:[['heading','CRM-система','Клиенты и сделки в одном пространстве'],['stats','Воронка продаж','128|36|72%'],['card','Новые лиды','Управляйте контактами, историей коммуникаций и задачами менеджеров.'],['button','','Добавить клиента']],
      commerce:[['heading','Интернет-магазин','Покупки, которые хочется совершать'],['card','Новая коллекция','Каталог товаров, подборки и персональные предложения.'],['stats','Результаты магазина','842|126|4.9'],['button','','Перейти в каталог']],
      booking:[['heading','Сервис бронирования','Найдите идеальное место для поездки'],['text','','Выберите даты, направление и подходящий вариант размещения.'],['card','Популярные направления','Отели, апартаменты и уникальные места для отдыха.'],['button','','Найти варианты']],
      saas:[['heading','Платформа для вашей команды','Всё необходимое для эффективной работы'],['text','','Запускайте процессы быстрее с гибкими инструментами и понятной аналитикой.'],['stats','Нам доверяют','1200|48|99.9%'],['button','','Начать бесплатно']]
    };var preset=presets[name];if(!preset)throw new Error('Шаблон не найден');blocks=[];selected=null;preset.forEach(function(row){sequence++;blocks.push({id:'block-'+sequence,type:row[0],title:row[1],text:row[2]});});selected=blocks[0].id;render();}
  };
  var status=root.parentNode.querySelector('[data-a43-status]');
  function say(message){if(status)status.textContent=message;}
  var templateSelect=document.querySelector('[data-a43-template]');
  var applyTemplate=document.querySelector('[data-a43-apply-template]');
  if(applyTemplate)applyTemplate.addEventListener('click',function(){window.Aurora.builder.applyTemplate(templateSelect.value);say('Шаблон загружен');});
  var saveButton=document.querySelector('[data-a43-save]');
  if(saveButton)saveButton.addEventListener('click',function(){var config=window.Aurora.builder.getConfig();try{localStorage.setItem('aurora-project-v43',JSON.stringify(config));say('Проект сохранён в этом браузере');}catch(e){say('Не удалось сохранить: хранилище недоступно');}});
  var loadButton=document.querySelector('[data-a43-load]'), fileInput=document.querySelector('[data-a43-file]');
  if(loadButton&&fileInput){loadButton.addEventListener('click',function(){fileInput.click();});fileInput.addEventListener('change',function(){var file=fileInput.files&&fileInput.files[0];if(!file)return;var reader=new FileReader();reader.onload=function(){try{window.Aurora.builder.loadConfig(JSON.parse(String(reader.result)));say('Проект загружен');}catch(e){say('Ошибка JSON: проверьте файл');}};reader.readAsText(file);fileInput.value='';});}
  try{var saved=localStorage.getItem('aurora-project-v43');if(saved){window.Aurora.builder.loadConfig(JSON.parse(saved));say('Восстановлен последний проект');}}catch(e){say('Локальное сохранение недоступно');}
  document.querySelectorAll('[data-a43-viewport]').forEach(function(button){button.addEventListener('click',function(){viewport=button.getAttribute('data-a43-viewport');canvas.setAttribute('data-a43-viewport',viewport);document.querySelectorAll('[data-a43-viewport]').forEach(function(b){b.setAttribute('aria-pressed',String(b===button));});});});

})();
