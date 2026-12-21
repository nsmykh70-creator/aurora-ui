const fs = require('fs');
const vm = require('vm');
const source = fs.readFileSync(require('path').join(__dirname, '../src/js/aurora-ui.v49.js'), 'utf8');
const store = new Map();
const events = [];
const context = {
  window: { Aurora: {} },
  document: { querySelector: () => null, dispatchEvent: e => events.push(e) },
  localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k,v) => store.set(k,String(v)) },
  CustomEvent: function(type, init){ this.type=type; this.detail=init&&init.detail; },
  URL,
  AbortController,
  setTimeout,
  clearTimeout,
  fetch: async () => ({ ok:true, text:async()=>'{"ok":true}' }),
  location: { hash:'' },
  console
};
vm.runInNewContext(source, context);
const A = context.window.Aurora;
function assert(value, message){ if(!value) throw new Error(message); console.log('✓ '+message); }
const created=A.data.create('customers',{name:'Ada',active:true});
assert(created.id && A.data.all('customers').length===1, 'CRUD create and list work');
assert(A.data.find('customers',created.id).name==='Ada', 'CRUD find returns matching record');
assert(A.data.update('customers',created.id,{active:false}).active===false, 'CRUD update preserves record identity');
assert(A.data.remove('customers',created.id)===true && A.data.all('customers').length===0, 'CRUD delete removes record');
let rejected=false;try{A.data.create('../bad',{x:1});}catch(e){rejected=true;}
assert(rejected, 'collection names reject path-like input');
A.setState('panel','open');
assert(A.getState('panel')==='open' && events.some(e=>e.type==='aurora:statechange'), 'application state emits reactive change event');
A.request({url:'http://example.com'}).then(()=>{throw new Error('insecure HTTP URL was accepted');}).catch(e=>{
  assert(/HTTPS/.test(e.message), 'REST client rejects non-HTTPS endpoints');
});
