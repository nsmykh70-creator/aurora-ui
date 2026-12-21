/* Aurora UI 5.4.0 — проверка HTML: дубликаты ID и целостность локальных ресурсов.
   Запуск: node tests/check-html.js */
'use strict';

var fs = require('fs');
var path = require('path');

var pages = ['index.html', 'studio.html', 'showcase.html'];
var failures = 0;

pages.forEach(function (page) {
  var file = path.join(__dirname, '..', page);
  var html = fs.readFileSync(file, 'utf8');
  /* тела инлайн-скриптов вырезаем: в JS-строках бывают совпадения вида src="..."
     (внешние теги script с src остаются, их ресурсы проверяются) */
  var markup = html.replace(/(<script(?![^>]*\bsrc=)[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');

  var ids = [];
  var re = /\sid="([^"]+)"/g;
  var m;
  while ((m = re.exec(markup)) !== null) ids.push(m[1]);
  var dup = ids.filter(function (v, i) { return ids.indexOf(v) !== i; });
  if (dup.length) {
    failures++;
    console.error('FAIL  ' + page + ': дубликаты ID — ' + dup.join(', '));
  } else {
    console.log('  ok  ' + page + ': дубликатов ID нет (' + ids.length + ' ID)');
  }

  var reRef = /(?:src|href)="([^"]+)"/g;
  while ((m = reRef.exec(markup)) !== null) {
    var ref = m[1];
    if (/^(https?:|data:|mailto:|#|\/\/)/.test(ref)) continue;
    var p = path.join(__dirname, '..', ref.split('?')[0].split('#')[0]);
    if (!fs.existsSync(p)) {
      failures++;
      console.error('FAIL  ' + page + ': отсутствует ресурс ' + ref);
    }
  }
  console.log('  ok  ' + page + ': локальные ресурсы на месте');
});

if (failures > 0) {
  console.error('\nПроверка HTML провалена: ' + failures + ' проблем(ы)');
  process.exit(1);
}
console.log('\nПроверка HTML пройдена');
