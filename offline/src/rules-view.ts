import {formats, freeRuleset, type CatalogGame, type GameType, type Ruleset} from './protocol.ts';

type Translate = (en: string, es: string) => string;
const groups = (t: Translate): [Exclude<Ruleset['group'], 'custom'>, string][] => [
  ['free', t('Open play', 'Partida libre')],
  ['smogon', 'Smogon'],
  ['national', t('National Dex', 'Pokédex Nacional')],
  ['vgc', t('VGC and Stadium', 'VGC y Estadio')],
  ['champions', 'Pokémon Champions'],
  ['om', t('Other Metagames', 'Otros metajuegos')],
  ['draft', 'Draft'],
  ['events', t('Spotlights and tournaments', 'Destacados y torneos')],
  ['other', t('Other formats', 'Otros formatos')],
  ['random', t('Random formats', 'Formatos aleatorios')],
];

export function defaultRules(game: GameType, random: boolean, t: Translate): Ruleset {
  return {id: '', game, generation: 9, name: random ? t('Flexible teams', 'Equipos flexibles') : t('Custom game', 'Personalizado'),
    group: 'custom', teamSize: 6, pickedSize: 0, clauses: [], bans: []};
}

export async function loadRules(game: GameType, random: boolean, t: Translate): Promise<Ruleset[]> {
  const fallback: Ruleset[] = [
    {id: freeRuleset, game, generation: 9, name: t('Unrestricted', 'Sin restricciones'), group: 'free',
      teamSize: 6, pickedSize: 0, clauses: [], bans: []},
    defaultRules(game, random, t),
  ];
  try {
    const response = await fetch(new URL('./formats.json', import.meta.url));
    if (!response.ok) throw new Error('Ruleset catalog unavailable');
    const catalog: Ruleset[] = await response.json();
    const entries = catalog.filter(r => r.game === game &&
      (random ? r.group === 'random' : r.group !== 'random' && r.id !== formats[game].custom));
    return [...fallback, ...entries.map(r => r.group === 'custom' ? {...r, name: t('Custom game', 'Personalizado')} : r)];
  } catch {
    return fallback;
  }
}

export async function loadValidationCatalog(game: CatalogGame | 'all', t: Translate): Promise<Ruleset<CatalogGame>[]> {
  const fallback = game === 'all' ? [...await loadRules('singles', false, t), ...await loadRules('doubles', false, t)] :
    game === 'singles' || game === 'doubles' ? await loadRules(game, false, t) : [];
  try {
    const response = await fetch(new URL('./smogon-catalog.json', import.meta.url));
    if (!response.ok) return fallback;
    const {entries}: {entries: Ruleset<CatalogGame>[]} = await response.json();
    return [...fallback.filter(entry => entry.group === 'free' || !entry.id),
      ...entries.filter(entry => game === 'all' || entry.game === game)];
  } catch {
    return fallback;
  }
}

export const modeLabel = (game: CatalogGame, t: Translate) => ({
  singles: t('Singles', 'Individual'), doubles: t('Doubles', 'Dobles'),
  triples: t('Triples', 'Triples'), multi: t('Multi Battle', 'Combate múltiple'),
  freeforall: t('Free-for-all', 'Todos contra todos'),
})[game];

interface ViewBuild {
  t: Translate;
  icon?(name: string): SVGElement;
  node<K extends keyof HTMLElementTagNameMap>(tag: K, klass?: string, label?: string): HTMLElementTagNameMap[K];
  button(label: string, action: () => void, klass?: string): HTMLButtonElement;
}

export function renderRules<G extends CatalogGame>(
  host: HTMLElement, confirm: HTMLButtonElement, available: Ruleset<G>[], chosen: Ruleset<G>, apply: (entry: Ruleset<G>) => void, ui: ViewBuild, teamPicker?: 'assigned' | 'all',
) {
  const {t, icon, node, button} = ui;
  const categories = groups(t);
  const tabs: ['all' | Exclude<Ruleset['group'], 'custom'>, string][] = teamPicker ? [['all', t('All formats', 'Todos los formatos')], ...categories] : categories;
  const keyOf = (entry: Ruleset<G>) => teamPicker ? entry.game + ':' + entry.id : entry.id;
  const categoryOf = (entry: Ruleset<G>) => entry.group === 'custom' ? 'free' : entry.group;
  let category: typeof tabs[number][0] = teamPicker === 'all' ? 'all' : categoryOf(chosen);
  const inCategory = (entry: Ruleset<G>) => category === 'all' || categoryOf(entry) === category;
  let selected = chosen;
  const rail = node('nav', 'offline-rules-rail');
  rail.setAttribute('aria-label', t('Ruleset family', 'Familia de reglamentos'));
  const middle = node('div', 'offline-rules-middle');
  const search = node('input', 'offline-rules-search');
  search.type = 'search';
  search.placeholder = t('Search rulesets…', 'Buscar reglamento…');
  search.setAttribute('aria-label', search.placeholder);
  const generation = node('select', 'offline-rules-generation');
  generation.setAttribute('aria-label', t('Generation', 'Generación'));
  const filters = node('div', 'offline-rules-filters');
  filters.append(search, generation);
  const list = node('div', 'offline-rules-list');
  const info = node('aside', 'offline-rules-info');
  info.setAttribute('aria-label', t('Ruleset details', 'Detalles del reglamento'));
  middle.append(filters, list);
  host.replaceChildren(rail, middle, info);

  function preview(entry: Ruleset<G>) {
    selected = entry;
    for (const choice of list.querySelectorAll('button')) {
      choice.setAttribute('aria-pressed', String(choice.dataset.rulesKey === keyOf(entry)));
    }
    const heading = node('h2', '', entry.name);
    const family = categories.find(([key]) => key === categoryOf(entry))?.[1] || '';
    const meta = node('p', 'offline-rules-meta', 'Gen ' + entry.generation + ' · ' + family + (teamPicker ? ' · ' + modeLabel(entry.game, t) : ''));
    const limit = entry.pickedSize && entry.pickedSize < entry.teamSize ?
      t('Bring up to ', 'Lleva hasta ') + entry.teamSize + t(' · Pick ', ' · Elige ') + entry.pickedSize :
      t('Up to ', 'Hasta ') + entry.teamSize + ' Pokémon';
    info.replaceChildren(meta, heading);
    if (entry.section && teamPicker) info.append(node('p', 'offline-rules-meta', entry.section));
    info.append(node('p', '', limit));
    if (entry.reference) info.append(node('small', '', t('This format is listed by Showdown.',
      'Este reglamento figura en Showdown.')));
    if (entry.group === 'free') {
      info.append(node('p', '', t('All National Dex species and forms, including Legendary and Mythical Pokémon.',
        'Todas las especies y formas de la Pokédex Nacional, incluidos legendarios y singulares.')));
      const mechanics = node('div', 'offline-mechanics');
      for (const name of [t('Mega Evolution', 'Megaevolución'), 'Dynamax', t('Z-Moves', 'Movimientos Z'), t('Terastallization', 'Teracristalización')]) {
        const tag = node('span', '', name);
        if (name === 'Dynamax') tag.textContent = t('Dynamax', 'Dinamax');
        mechanics.append(tag);
      }
      info.append(mechanics);
      info.append(node('p', '', t('Includes Mega Evolutions from Pokémon Champions.',
        'Incluye las megaevoluciones de Pokémon Champions.')));
      info.append(node('small', '', t('Each mechanic retains its item and species requirements.',
        'Cada mecánica conserva sus requisitos de objeto y especie.')));
    } else if (entry.group === 'custom') {
      info.append(node('p', '', t('Gen 9 species, learnsets and battle mechanics.', 'Especies, movimientos y mecánicas de Gen 9.')));
    } else if (entry.group === 'random') {
      info.append(node('p', '', t('The simulator generates both teams for this ruleset.',
        'El simulador genera ambos equipos para este reglamento.')));
    } else {
      if (entry.clauses.length) info.append(node('h3', '', t('Rules and clauses', 'Reglas y cláusulas')),
        node('p', 'offline-rules-clauses', entry.clauses.join(' · ')));
      if (entry.bans.length) {
        const bans = node('details', 'offline-rules-bans');
        bans.append(node('summary', '', t('Specific bans', 'Restricciones específicas') + ' · ' + entry.bans.length),
          node('p', '', entry.bans.join(' · ')));
        info.append(bans);
      }
    }
    confirm.disabled = false;
  }

  function generations() {
    const choices = [...new Set(available.filter(inCategory).map(entry => entry.generation))];
    generation.replaceChildren(new Option(t('All gens', 'Todas'), ''));
    for (const value of choices.sort((a, b) => b - a)) generation.add(new Option('Gen ' + value, String(value)));
  }

  function update() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    const entries = available.filter(entry => {
      const text = (entry.name + ' gen ' + entry.generation + ' ' + entry.id + ' ' + (entry.section || '') + ' ' + modeLabel(entry.game, t)).toLowerCase();
      return inCategory(entry) && (!generation.value || +generation.value === entry.generation) &&
        words.every(word => text.includes(word));
    }).sort((a, b) => b.generation - a.generation ||
      (category === 'all' ? categories.findIndex(([key]) => key === categoryOf(a)) -
        categories.findIndex(([key]) => key === categoryOf(b)) : 0));
    list.replaceChildren(...entries.map(entry => {
      const row = button('', () => preview(entry), 'offline-rules-row');
      row.value = entry.id;
      row.dataset.rulesKey = keyOf(entry);
      row.append(node('strong', '', entry.name), node('small', '',
        teamPicker ? modeLabel(entry.game, t) : 'Gen ' + entry.generation));
      row.addEventListener('focus', () => preview(entry));
      return row;
    }));
    list.scrollTop = 0;
    if (!entries.length) {
      list.append(node('p', 'offline-message', t('No matching rulesets.', 'No hay reglamentos que coincidan.')));
      info.replaceChildren();
      confirm.disabled = true;
    } else preview(entries.find(entry => keyOf(entry) === keyOf(selected)) || entries[0]);
  }

  for (const [key, label] of tabs) {
    if (key !== 'all' && !available.some(entry => categoryOf(entry) === key)) continue;
    const tab = button('', () => {
      category = key;
      search.value = '';
      generations();
      for (const item of rail.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === tab));
      update();
    }, 'offline-rules-tab');
    const glyph = icon?.(({all: 'rooms', free: 'team', smogon: 'trophy', national: 'book', vgc: 'flag', other: 'grid', random: 'moves', champions: 'trophy', om: 'grid', draft: 'team', events: 'flag'})[key]);
    if (glyph) tab.append(glyph);
    tab.append(node('span', '', label));
    tab.setAttribute('aria-pressed', String(category === key));
    rail.append(tab);
  }
  search.oninput = generation.onchange = update;
  generations();
  confirm.onclick = () => apply(selected);
  update();
  (rail.querySelector('button[aria-pressed=true]') as HTMLButtonElement | null)?.focus();
}
