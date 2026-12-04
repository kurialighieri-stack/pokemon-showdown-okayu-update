const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/android/startup.js'), 'utf8');

function startup(route = '') {
 const dataset = {okayuStartup: ''};
 const mainmenu = {id: ''};
 const PS = {mainmenu, panel: route ? {id: route} : mainmenu};
 const model = {mounted: false, dashboard: false, styled: false, cover: true, reloaded: false};
 const frames = [];
 const events = {};
 const status = {};
 const retry = {hidden: true};
 const cover = {dataset: {}, remove() { model.cover = false; }, querySelector: selector => selector === 'button' ? retry : status};
 const room = {firstElementChild: {}, querySelector: () => model.dashboard ? {parentElement: {}} : null};
 const renderer = {contains: node => node === room};
 let receive;
 const window = {PS};
 vm.runInNewContext(source, {
  window, PS, navigator: {language: 'es'}, location: {reload() { model.reloaded = true; }},
  requestAnimationFrame: action => frames.push(action),
  getComputedStyle: () => ({display: model.styled ? 'grid' : 'block'}),
  MutationObserver: class {
   constructor(update) {receive = update;}
   observe() {}
   disconnect() {receive = () => {};}
  },
  document: {
   documentElement: {dataset, hasAttribute: name => name === 'data-okayu-home' && model.dashboard},
   querySelector: () => model.mounted ? renderer : null,
   getElementById: id => id === 'room-' + route ? room : id === 'okayu-startup' && model.cover ? cover : null,
   addEventListener: (event, action) => {events[event] = action;},
  },
 });
 return {
  dataset, model, retry, status, changed: () => receive(),
  load() {events.DOMContentLoaded(); while (frames.length) frames.shift()();},
  prepareClient() {
   model.mounted = true;
   dataset.showdownProThemeReady = dataset.okayuTheme = 'okayu';
   window.okayuOffline = {};
  },
 };
}

test('keeps the upstream shell covered until the themed home route has rendered', () => {
 const page = startup();
 page.changed();
 assert.equal(page.model.cover, true);
 page.prepareClient();
 page.changed();
 assert.equal(page.model.cover, true);
 page.model.dashboard = true;
 page.changed();
 assert.equal(page.model.cover, true);
 page.model.styled = true;
 page.changed();
 assert.equal(page.model.cover, false);
 assert.equal(page.dataset.okayuStartup, undefined);
});

test('reveals an already mounted non-home route', () => {
 const page = startup('teambuilder');
 page.prepareClient();
 page.changed();
 assert.equal(page.model.cover, false);
});

test('offers retry after the initial document completes without a mounted dashboard', () => {
 const page = startup();
 page.prepareClient();
 page.load();
 assert.equal(page.model.cover, true);
 assert.equal(page.retry.hidden, false);
 assert.match(page.status.textContent, /No se pudo abrir/);
 page.retry.onclick();
 assert.equal(page.model.reloaded, true);
});
