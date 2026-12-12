// Tests des règles de compatibilité : node tests/rules.test.js
'use strict';

const assert = require('assert');
const { availability } = require('../../../extension/UltraLink/js/rules.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ✓ ' + name);
  } catch (e) {
    console.error('  ✕ ' + name + '\n    ' + e.message);
    process.exitCode = 1;
  }
}

const modes = (sel, opts) => {
  const a = availability(sel, opts || {});
  const out = {};
  Object.keys(a).forEach((t) => { out[t] = a[t].enabled ? a[t].mode : null; });
  return out;
};

console.log('Règles de compatibilité');

test('rien de sélectionné → tout grisé', () => {
  assert.deepStrictEqual(modes({ app: 'PHXS', kind: 'NONE' }), { PHXS: null, PPRO: null, AEFT: null, AME: null });
  assert.deepStrictEqual(modes(null), { PHXS: null, PPRO: null, AEFT: null, AME: null });
});

test('Photoshop image → AE et Premiere en PNG', () => {
  assert.deepStrictEqual(modes({ app: 'PHXS', kind: 'IMAGE' }), { PHXS: null, PPRO: 'PNG_EXPORT', AEFT: 'PNG_EXPORT', AME: null });
});

test('Premiere clip avec source → AE fichier source, AME séquence', () => {
  const sel = { app: 'PPRO', kind: 'VIDEO', hasSourceFile: true, sequenceName: 'Seq 01' };
  assert.deepStrictEqual(modes(sel), { PHXS: null, PPRO: null, AEFT: 'SOURCE_FILE', AME: 'AME_QUEUE' });
});

test('Premiere clip sans source (imbriqué) → AE via .prproj', () => {
  const sel = { app: 'PPRO', kind: 'VIDEO', hasSourceFile: false, sequenceName: 'Seq 01' };
  assert.strictEqual(modes(sel).AEFT, 'PRPROJ');
});

test('Premiere + image courante → Photoshop seulement (plus AME)', () => {
  const sel = { app: 'PPRO', kind: 'VIDEO', hasSourceFile: true, sequenceName: 'Seq 01' };
  assert.deepStrictEqual(modes(sel, { frameCapture: true }), { PHXS: 'FRAME_PNG', PPRO: null, AEFT: null, AME: 'AME_QUEUE' });
});

test('Premiere séquence → AE via .prproj, AME actif', () => {
  const sel = { app: 'PPRO', kind: 'SEQUENCE', sequenceName: 'Seq 01' };
  assert.deepStrictEqual(modes(sel), { PHXS: null, PPRO: null, AEFT: 'PRPROJ', AME: 'AME_QUEUE' });
});

test('Premiere sélection multiple → AE via .prproj (séquence entière)', () => {
  const a = availability({ app: 'PPRO', kind: 'MULTI', sequenceName: 'Seq 01' }, {});
  assert.strictEqual(a.AEFT.mode, 'PRPROJ');
  assert.ok(/séquence active entière/.test(a.AEFT.reason));
});

test('After Effects calque avec source → Premiere fichier source', () => {
  const sel = { app: 'AEFT', kind: 'VIDEO', hasSourceFile: true, compName: 'Comp 1' };
  assert.deepStrictEqual(modes(sel), { PHXS: null, PPRO: 'SOURCE_FILE', AEFT: null, AME: 'AME_QUEUE' });
});

test('After Effects comp → Premiere rendu .mov', () => {
  const sel = { app: 'AEFT', kind: 'COMP', hasSourceFile: false, compName: 'Comp 1' };
  assert.deepStrictEqual(modes(sel), { PHXS: null, PPRO: 'RENDER_MOV', AEFT: null, AME: 'AME_QUEUE' });
});

test('After Effects comp + image courante → Photoshop', () => {
  const sel = { app: 'AEFT', kind: 'COMP', compName: 'Comp 1' };
  assert.strictEqual(modes(sel, { frameCapture: true }).PHXS, 'FRAME_PNG');
  assert.strictEqual(modes(sel, { frameCapture: true }).PPRO, null);
});

test('After Effects image fixe → Photoshop et Premiere en fichier source', () => {
  const sel = { app: 'AEFT', kind: 'IMAGE', hasSourceFile: true, compName: 'Comp 1' };
  const m = modes(sel);
  assert.strictEqual(m.PHXS, 'SOURCE_FILE');
  assert.strictEqual(m.PPRO, 'SOURCE_FILE');
});

test('After Effects métrage du projet sans comp → pas de capture ni AME', () => {
  const sel = { app: 'AEFT', kind: 'VIDEO', hasSourceFile: true };
  const m = modes(sel, { frameCapture: true });
  assert.strictEqual(m.PHXS, null);
  assert.strictEqual(m.AME, null);
  assert.strictEqual(m.PPRO, 'SOURCE_FILE');
});

test('chaque cible grisée donne une raison', () => {
  const a = availability({ app: 'PHXS', kind: 'IMAGE' }, {});
  Object.keys(a).forEach((t) => {
    if (!a[t].enabled) assert.ok(a[t].reason, 'raison manquante pour ' + t);
  });
});

console.log('\n' + passed + ' test(s) réussi(s).');
