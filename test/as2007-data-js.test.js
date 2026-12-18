const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), vm = require('vm');
const { ROOT } = require('./helpers');
test('as2007_data.js are aceleași date ca as2007_data.json', () => {
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(ROOT + '/as2007_data.js', 'utf8'), ctx);
  assert.equal(JSON.stringify(ctx.window.AS2007_DATA), JSON.stringify(JSON.parse(fs.readFileSync(ROOT + '/as2007_data.json', 'utf8'))));   // alt context vm: se compară textul
});
test('as2007_machete.js are aceleași machete ca as2007_machete.json', () => {
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(ROOT + '/as2007_machete.js', 'utf8'), ctx);
  assert.equal(JSON.stringify(ctx.window.AS2007_MACHETE), JSON.stringify(JSON.parse(fs.readFileSync(ROOT + '/as2007_machete.json', 'utf8'))));
});
