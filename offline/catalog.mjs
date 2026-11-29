import {writeFile} from 'node:fs/promises';
import {Dex, TeamValidator, Teams} from '@pkmn/sim';

const revision = '96107bb60fc031b699602483ce67fe201443af1d';
const base = 'https://raw.githubusercontent.com/Scotts-Thoughts/pokemon-data/' + revision + '/trainers/';
const definitions = [
  ['red_blue', 'Kanto', ['Red / Blue', 'Rojo / Azul'], 1, [
    ['BROCK 1', 'Brock', 'gym'], ['MISTY 1', 'Misty', 'gym'],
    ['ERIKA 1', 'Erika', 'gym'], ['LANCE 1', 'Lance', 'elite'], ['GIOVANNI 3', 'Giovanni', 'villain'],
  ]],
  ['yellow', 'Kanto', ['Yellow', 'Amarillo'], 1, [
    ['BROCK 1', 'Brock', 'gym'], ['MISTY 1', 'Misty', 'gym'],
  ]],
  ['emerald', 'Hoenn', ['Emerald', 'Esmeralda'], 3, [
    ['265', 'Roxanne', 'gym'], ['770', 'Roxanne', 'gym', ['Rematch 1', 'Revancha 1']],
    ['335', 'Wallace', 'champion'],
  ]],
  ['platinum', 'Sinnoh', ['Platinum', 'Platino'], 4, [
    ['267', 'Cynthia', 'champion'], ['870', 'Cynthia', 'champion', ['Rematch', 'Revancha']],
  ]],
];

function selectSet(pokemon, dex, gen) {
  const species = dex.species.get(pokemon.species);
  if (!species.exists) throw new Error('Unknown species ' + pokemon.species);
  const moves = pokemon.moves.filter(move => move && move !== 'None').map(name => {
    const move = dex.moves.get(name);
    if (!move.exists) throw new Error('Unknown move ' + name);
    return move.name;
  });
  const item = dex.items.get(pokemon.held_item || '');
  const ability = dex.abilities.get(pokemon.ability || '');
  const nature = dex.natures.get(pokemon.nature || '');
  return {
    species: species.name, name: species.name, level: pokemon.level, moves,
    ability: gen >= 3 ? ability.exists ? ability.name : species.abilities[0] : '',
    item: item.exists ? item.name : '',
    nature: gen >= 3 ? nature.exists ? nature.name : 'Serious' : '',
    ...(pokemon.gender === 'Male' || pokemon.gender === 'Female' ? {gender: pokemon.gender[0]} : {}),
    evs: gen <= 2 ? undefined : {hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0},
  };
}

function competitive(team, dex, gen) {
  return team.map(set => {
    const species = dex.species.get(set.species);
    const physical = species.baseStats.atk >= species.baseStats.spa;
    return {
      ...set,
      level: 100,
      moves: [...set.moves].sort((a, b) => dex.moves.get(b).basePower - dex.moves.get(a).basePower),
      ...(gen >= 3 ? {
        nature: physical ? 'Adamant' : 'Modest',
        evs: {hp: 4, atk: physical ? 252 : 0, def: 0, spa: physical ? 0 : 252, spd: 0, spe: 252},
      } : {}),
    };
  });
}

const limits = '!!Max Team Size = 6,!!Max Move Count = 4,!!Max Level = 100';
const trainers = [];
for (const [file, region, game, generation, entries] of definitions) {
  const response = await fetch(base + file + '.js');
  if (!response.ok) throw new Error('Missing trainer source ' + file);
  const json = (await response.text()).replace(/^export const trainers\s*=\s*/, '').trim().replace(/;$/, '');
  const source = JSON.parse(json);
  const dex = Dex.mod('gen' + generation);
  for (const [sourceId, name, category, appearance] of entries) {
    const record = source[sourceId];
    const gameType = record.is_double_battle ? 'doubles' : 'singles';
    const format = 'gen' + generation + (gameType === 'doubles' ? 'doubles' : '') + 'customgame';
    if (!Dex.formats.get(format).exists) continue;
    const team = record.party.map(pokemon => selectSet(pokemon, dex, generation));
    const originalRules = Dex.formats.validate(format + '@@@' + limits);
    const originalValidator = TeamValidator.get(Dex.formats.get(originalRules, true));
    const errors = originalValidator.validateTeam(structuredClone(team));
    if (errors?.length) throw new Error(name + ': ' + errors.join('\n'));
    const competitiveRules = Dex.formats.validate(format + '@@@Obtainable,' + limits);
    const competitiveValidator = TeamValidator.get(Dex.formats.get(competitiveRules, true));
    const strategy = competitive(team, dex, generation);
    const competitiveErrors = competitiveValidator.validateTeam(structuredClone(strategy));
    trainers.push({
      id: file + '-' + sourceId, region, game, generation, name, category, appearance,
      source: 'https://github.com/Scotts-Thoughts/pokemon-data/blob/' + revision + '/trainers/' + file + '.js',
      sourceId, inferred: ['IVs', 'EVs', 'missing ability, nature or gender'],
      variants: [
        {kind: 'original', team: Teams.pack(team), format, layout: gameType},
        {kind: 'normalized', levels: Object.fromEntries([50, 75, 100].map(level =>
          [level, Teams.pack(team.map(pokemon => ({...pokemon, level})))])), format, layout: gameType},
        ...(!competitiveErrors?.length ? [{kind: 'competitive', team: Teams.pack(strategy), format, layout: gameType}] : []),
      ],
    });
  }
}
await writeFile(new URL('./data/trainers.json', import.meta.url), JSON.stringify(trainers, null, 2) + '\n');
