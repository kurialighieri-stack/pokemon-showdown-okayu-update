const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'modules/moemon/addon.json')));
const files = ['moemon-pack.json', 'moemon-unleashed.json', 'moemon-beta.json'];
const [original, unleashed, beta] = files.map(file => {
  const source = manifest.sharedSources['app/assets/okayu-moemon/' + file];
  return JSON.parse(fs.readFileSync(path.join(root, source)));
});
// Simulate overlap without changing the canonical catalogs.
unleashed.species.oinkologne = [{...unleashed.species.glastrier[0], id: 'a1b2c3d4e5f67901'}];
let source = fs.readFileSync(path.join(root, manifest.sharedSources['app/moemon-runtime.js']), 'utf8');
for (const edit of manifest.edits.filter(edit => edit.path === 'app/moemon-runtime.js')) {
  assert.equal(source.split(edit.find).length, 2);
  source = source.replace(edit.find, edit.replace);
}
const packs = {'moemon-pack.json': original, 'moemon-unleashed.json': unleashed, 'moemon-beta.json': beta};
const browser = {
  atob, Blob, DataView, Event, Uint8Array, URL,
  localStorage: {getItem: () => null},
  dispatchEvent() {},
  fetch: async url => ({ok: true, json: async () => packs[path.basename(url)]}),
  Dex: {species: {get: name => ({id: name, exists: true})}},
};
browser.window = browser;
vm.runInNewContext(source, browser, {filename: 'moemon-runtime.js'});

(async () => {
  const moemon = browser.okayuMoemon;
  const sprite = (id, front, shiny) => moemon.sprite({
    getSpeciesForme: () => id, volatiles: {}, shiny,
  }, front, {}, undefined, false);

  assert.equal(sprite('oinkologne', true, false), undefined);
  await moemon.setPreference('moemonEnabled', true);
  assert.equal(sprite('oinkologne', false, true).okayuMoemon, original.species.oinkologne[0].id);
  assert.equal(sprite('charizardgmax', false, true), undefined);
  await moemon.setPreference('moemonBeta', true);
  assert.equal(sprite('calyrexice', false, true).okayuMoemon, unleashed.species.calyrexice[0].id);

  let frames = 0;
  for (const [id, variants] of Object.entries(unleashed.species)) {
    const expected = original.species[id]?.[0] || variants[0];
    for (const front of [true, false]) for (const shiny of [false, true]) {
      const art = sprite(id, front, shiny);
      assert.equal(art.okayuMoemon, expected.id, id);
      const pixels = Buffer.from(await fetch(art.url).then(response => response.arrayBuffer()));
      assert.deepEqual(pixels, Buffer.from(expected.frames[(front ? 0 : 2) + Number(shiny)], 'base64'), id);
      frames++;
    }
  }
  const darkrai = sprite('darkraimega', false, true);
  const rear = Buffer.from(await fetch(darkrai.url).then(response => response.arrayBuffer()));
  assert.deepEqual(rear, Buffer.from(original.species.darkrai[0].frames[2], 'base64'));
  console.log('Moemon shared resolver verified:', frames, 'frames, Original → Unleashed → Beta');
})().catch(error => {console.error(error); process.exitCode = 1;});
