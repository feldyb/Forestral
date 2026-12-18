const test = require('node:test'), assert = require('node:assert');
const { req } = require('./helpers');

test('fisaLaAS dă aceeași ieșire ca înainte de extragere', () => {
  const ForestralAS = req('forestral-as.js');
  const data = require('./fixtures/fisa-5004-up4.json');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ForestralAS.fisaLaAS(data))), require('./fixtures/fisa-5004-up4.as.json'));
});
test('LISTE are 60 de liste, prima 011, ultima 305', () => {
  const { LISTE } = req('forestral-as.js');
  assert.equal(LISTE.length, 60);
  assert.equal(LISTE[0][0], '011'); assert.equal(LISTE.at(-1)[0], '305');
});
