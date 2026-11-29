import {formats, freeRuleset, type GameType, type Ruleset} from './protocol.ts';

type Translate = (en: string, es: string) => string;
const groups = (t: Translate): [Exclude<Ruleset['group'], 'custom'>, string][] => [
  ['free', t('Open play', 'Partida libre')],
  ['smogon', 'Smogon'],
  ['national', t('National Dex', 'Pokédex Nacional')],
  ['vgc', t('VGC and Stadium', 'VGC y Estadio')],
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

interface ViewBuild {
  t: Translate;
  icon?(name: string): SVGElement;
  node<K extends keyof HTMLElementTagNameMap>(tag: K, klass?: string, label?: string): HTMLElementTagNameMap[K];
  button(label: string, action: () => void, klass?: string): HTMLButtonElement;
}

export function renderRules(
  host: HTMLElement, confirm: HTMLButtonElement, available: Ruleset[], chosen: Ruleset, apply: (entry: Ruleset) => void, ui: ViewBuild,
) {
  const {t, icon, node, button} = ui;
  const categories = groups(t);
  const categoryOf = (entry: Ruleset) => entry.group === 'custom' ? 'free' : entry.group;
  let category = categoryOf(chosen);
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

  function preview(entry: Ruleset) {
    selected = entry;
    for (const choice of list.querySelectorAll('button')) {
      choice.setAttribute('aria-pressed', String(choice.value === entry.id));
    }
    const heading = node('h2', '', entry.name);
    const family = categories.find(([key]) => key === categoryOf(entry))?.[1] || '';
    const meta = node('p', 'offline-rules-meta', 'Gen ' + entry.generation + ' · ' + family);
    const limit = entry.pickedSize && entry.pickedSize < entry.teamSize ?
      t('Bring up to ', 'Lleva hasta ') + entry.teamSize + t(' · Pick ', ' · Elige ') + entry.pickedSize :
      t('Up to ', 'Hasta ') + entry.teamSize + ' Pokémon';
    info.replaceChildren(meta, heading, node('p', '', limit));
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
    const choices = [...new Set(available.filter(entry => categoryOf(entry) === category).map(entry => entry.generation))];
    generation.replaceChildren(new Option(t('All gens', 'Todas'), ''));
    for (const value of choices.sort((a, b) => b - a)) generation.add(new Option('Gen ' + value, String(value)));
  }

  function update() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    const entries = available.filter(entry => {
      const text = (entry.name + ' gen ' + entry.generation + ' ' + entry.id).toLowerCase();
      return categoryOf(entry) === category && (!generation.value || +generation.value === entry.generation) &&
        words.every(word => text.includes(word));
    }).sort((a, b) => b.generation - a.generation);
    list.replaceChildren(...entries.map(entry => {
      const row = button('', () => preview(entry), 'offline-rules-row');
      row.value = entry.id;
      row.append(node('strong', '', entry.name), node('small', '', 'Gen ' + entry.generation));
      row.addEventListener('focus', () => preview(entry));
      return row;
    }));
    list.scrollTop = 0;
    if (!entries.length) {
      list.append(node('p', 'offline-message', t('No matching rulesets.', 'No hay reglamentos que coincidan.')));
      info.replaceChildren();
      confirm.disabled = true;
    } else preview(entries.find(entry => entry.id === selected.id) || entries[0]);
  }

  for (const [key, label] of categories) {
    if (!available.some(entry => categoryOf(entry) === key)) continue;
    const tab = button('', () => {
      category = key;
      search.value = '';
      generations();
      for (const item of rail.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === tab));
      update();
    }, 'offline-rules-tab');
    const glyph = icon?.(({free: 'team', smogon: 'trophy', national: 'book', vgc: 'flag', other: 'grid', random: 'moves'})[key]);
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
