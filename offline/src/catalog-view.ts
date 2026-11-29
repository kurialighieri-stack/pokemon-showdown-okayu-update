import type {BattleMode, GameType} from './protocol.ts';

interface Variant {
  kind: 'original' | 'normalized' | 'competitive';
  team?: string;
  levels?: Record<string, string>;
  format?: string;
  layout: GameType;
}
interface Trainer {
  name: string;
  region: string;
  game: [string, string];
  source: string;
  appearance?: [string, string];
  category: string;
  variants: Variant[];
}

export function renderCatalog(body: HTMLElement, data: Trainer[], ui: {
  t(en: string, es: string): string;
  node<K extends keyof HTMLElementTagNameMap>(tag: K, klass?: string, label?: string): HTMLElementTagNameMap[K];
  button(label: string, action: () => void, klass?: string): HTMLButtonElement;
  select(label: string, options: ReadonlyArray<readonly [string, string]>, selected?: string):
    {row: HTMLLabelElement; input: HTMLSelectElement};
  choose(mode: BattleMode, trainer: {name: string; label: string; team: string; format?: string; layout: GameType}): void;
}) {
  const {t, node, button, select} = ui;
  const all = ['', t('All', 'Todos')] as const;
  const options = (values: string[]) => [all, ...Array.from(new Set(values), value => [value, value] as const)];
  const region = select(t('Region', 'Región'), options(data.map(item => item.region)));
  const game = select(t('Game', 'Videojuego'), options(data.map(item => t(...item.game))));
  const translation = (values: [string, string]) => t(...values);
  const categoryName = (id: string) => ({
    gym:t('Gym leaders','Líderes de gimnasio'), elite:t('Elite Four','Alto Mando'),
    champion:t('Champions','Campeones'), villain:t('Villains','Villanos'),
  })[id] || id;
  const kindName = (kind: Variant['kind']) => ({
    original:t('Original','Original'), normalized:t('Normalized','Normalizada'), competitive:t('Competitive','Competitiva'),
  })[kind];
  const category = select(t('Category', 'Categoría'), [all, ...Array.from(new Set(data.map(item => item.category)), value => [value, categoryName(value)] as const)]);
  const list = node('section', 'offline-trainers');
  function update() {
    const matches = data.filter(item => (!region.input.value || item.region === region.input.value)
      && (!game.input.value || translation(item.game) === game.input.value) && (!category.input.value || item.category === category.input.value));
    list.replaceChildren(...matches.map(item => button(item.name + ' · ' + translation(item.game) + (item.appearance ? ' · ' + translation(item.appearance) : ''), () => {
      const variant = select(t('Team variant', 'Variante de equipo'), item.variants.map((value, i) => [String(i), kindName(value.kind)]));
      const level = select(t('Level', 'Nivel'), ['50', '75', '100'].map(value => [value, value]));
      const notes = node('p', 'offline-message', t(
        'Game roster and moves. Unrecorded training values use simulator defaults. Source: Pokémon Data.',
        'Composición y movimientos del juego. Los valores de entrenamiento ausentes usan los del simulador. Fuente: Pokémon Data.',
      ));
      const updateVariant = () => {
        level.row.hidden = item.variants[+variant.input.value].kind !== 'normalized';
        notes.hidden = item.variants[+variant.input.value].kind !== 'original';
      };
      variant.input.onchange = updateVariant;
      updateVariant();
      list.replaceChildren(
        node('h2', '', item.name),
        node('p', 'offline-message', item.region + ' · ' + translation(item.game) + ' · ' + categoryName(item.category)),
        variant.row, level.row, notes,
        button(t('Select opponent', 'Elegir rival'), () => {
          const choice = item.variants[+variant.input.value];
          const team = choice.levels?.[level.input.value] || choice.team;
          if (team) ui.choose('trainers', {...choice, team, name: item.name, label: kindName(choice.kind)});
        }, 'offline-primary'),
        button(t('Trainer list', 'Lista de entrenadores'), update),
      );
      variant.input.focus();
    })));
    if (!matches.length) list.append(node('p', 'offline-message', t('No trainers found.', 'No hay entrenadores con esos filtros.')));
  }
  for (const field of [region, game, category]) field.input.onchange = update;
  body.replaceChildren(region.row, game.row, category.row, list);
  update();
}
