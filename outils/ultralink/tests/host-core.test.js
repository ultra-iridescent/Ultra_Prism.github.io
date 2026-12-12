// Simule ExtendScript (sans JSON natif) pour tester host/json.jsx et host/core.jsx :
// node tests/host-core.test.js
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', '..', '..', 'extension', 'UltraLink');
const ctx = { File: function (p) { this.fsName = p; this.exists = true; } };
ctx.$ = { global: ctx };
vm.createContext(ctx);
vm.runInContext('this.JSON = undefined;', ctx);
['host/json.jsx', 'host/core.jsx'].forEach((f) => {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});
vm.runInContext(
  'UL.adapter = {' +
  '  ping: function () { return { app: "TEST", projectOpen: true }; },' +
  '  getSelection: function () { UL.fail("E_NO_SELECTION", "Rien \\u00e9 \\"cit\\u00e9\\""); },' +
  '  exportMedia: function (job) { return { files: [job.payload.outPath], echo: job.selection.label }; },' +
  '  importMedia: function () { throw new Error("boom"); }' +
  '};', ctx);

const call = (expr) => JSON.parse(vm.runInContext(expr, ctx));
let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); } catch (e) { console.error('  ✕ ' + name + '\n    ' + e.message); process.exitCode = 1; }
}

console.log('Noyau ExtendScript (simulé)');

test('le polyfill a bien remplacé JSON', () => {
  assert.strictEqual(vm.runInContext('typeof JSON.parse', ctx), 'function');
});

test('ul_ping renvoie ok', () => {
  assert.deepStrictEqual(call('ul_ping()'), { ok: true, data: { app: 'TEST', projectOpen: true } });
});

test('UL.fail produit un code et un message', () => {
  assert.deepStrictEqual(call('ul_getSelection()').error, { code: 'E_NO_SELECTION', message: 'Rien é "cité"' });
});

test('aller-retour exact : antislashs, guillemets, accents, retours à la ligne', () => {
  const job = {
    payload: { outPath: 'C:\\Users\\Jé\\a "b"\\n.png' },
    selection: { label: 'Calque 1 · Doc\nligne ✓ 🎞' },
  };
  const enc = encodeURIComponent(JSON.stringify(job));
  const res = call('ul_export("' + enc + '")');
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.data.files[0], job.payload.outPath);
  assert.strictEqual(res.data.echo, job.selection.label);
});

test('une exception non prévue devient E_HOST', () => {
  const res = call('ul_import("' + encodeURIComponent('{}') + '")');
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.error.code, 'E_HOST');
});

test('JSON.parse refuse du code arbitraire', () => {
  assert.throws(() => vm.runInContext('JSON.parse("alert(1)")', ctx));
});

console.log('\n' + passed + ' test(s) réussi(s).');
