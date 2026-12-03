import {Battle, Dex, Teams, TeamValidator, type BattleStreams, type PRNGSeed} from '@pkmn/sim';
import {formats, freeRuleset, type CatalogGame, type GameType, type Ruleset} from './protocol.ts';

export const teamLimits = '!!Max Team Size = 6,!!Max Move Count = 4,!!Max Level = 100';

export function simulatorFormat(id: string, game: GameType) {
  const format = Dex.formats.get(id);
  if (!format.exists || format.effectType !== 'Format' || !format.challengeShow || format.playerCount !== 2 ||
      format.gameType !== game) {
    throw new Error('This ruleset is unavailable for the selected battle type.');
  }
  return format;
}

export function freeFormat(game: GameType) {
  const id = Dex.formats.validate(formats[game].custom + '@@@+Past,+Future,+Unobtainable,HP Percentage Mod,' + teamLimits);
  const base = Dex.formats.get(id, true);
  return Object.assign(Object.create(Object.getPrototypeOf(base)), base, {
    name: 'Okayu · National Dex Sandbox',
    debug: false,
    onBegin(this: Battle) {
      // Keep Gen 9 resolution and the original Gen 8 Dynamax request, effects and turn limit.
      // Enable that request for each side of this battle only.
      for (const side of this.sides) {
        side.dynamaxUsed = false;
        side.canDynamaxNow = () => !side.dynamaxUsed;
      }
    },
  }) as typeof base;
}

export function validateSavedTeam(packed: string, game: CatalogGame, ruleset: string) {
  const team = Teams.unpack(packed);
  if (!team?.length) throw new Error('Add at least one Pokémon.');
  let format;
  if (game === 'singles' || game === 'doubles') {
    if (ruleset === freeRuleset) format = freeFormat(game);
    else if (!ruleset) format = Dex.formats.get(Dex.formats.validate(formats[game].custom + '@@@Obtainable,' + teamLimits), true);
  }
  format ??= Dex.formats.get(ruleset);
  if (!format.exists || format.effectType !== 'Format' || format.gameType !== game) {
    throw new Error('This ruleset is unavailable for team validation.');
  }
  if (format.team) throw new Error('This ruleset generates its own teams.');
  return TeamValidator.get(format).validateTeam(team) ?? [];
}

export function startLocalBattle(stream: BattleStreams.BattleStream, format: ReturnType<typeof simulatorFormat>, seed?: PRNGSeed) {
  stream.battle = new Battle({
    formatid: format.id,
    format,
    seed,
    send(type, data) {
      stream.pushMessage(type, Array.isArray(data) ? data.join('\n') : data);
      if (type === 'end') stream.pushEnd();
    },
  });
}

export function validationCatalog(): Ruleset<CatalogGame>[] {
  return Dex.formats.all().filter(format => !format.team).map(format => {
    const table = Dex.formats.getRuleTable(format);
    return {
      id: format.id, name: format.name, generation: Dex.forFormat(format).gen,
      game: format.gameType as CatalogGame, group: 'smogon',
      teamSize: table.maxTeamSize, pickedSize: table.pickedTeamSize || 0,
      clauses: format.ruleset.filter(rule => !rule.startsWith('!')), bans: format.banlist,
    };
  });
}

export function supportsGeneratedTeam(id: string) {
  try { return !!Teams.generate(id, {seed: '1,2,3,4'}).length; } catch { return false; }
}

export function formatCatalog(supportsGeneration: (id: string) => boolean): Ruleset[] {
  const entries: Ruleset[] = [];
  for (const format of Dex.formats.all()) {
    const game = format.gameType;
    if (game !== 'singles' && game !== 'doubles') continue;
    try {
      simulatorFormat(format.id, game);
      const table = Dex.formats.getRuleTable(format);
      if (format.team && !supportsGeneration(format.id)) continue;
      const generation = Dex.forFormat(format).gen;
      const id = format.id;
      const group = format.team ? 'random' : id.endsWith('customgame') ? 'custom' : id.includes('nationaldex') ? 'national' :
        /vgc|bss|battlespot|battlestadium|battlefestival/.test(id) ? 'vgc' :
        /hackmons|cap|tradebacks|gby|gbu/.test(id) ? 'other' : 'smogon';
      entries.push({
        id, game, generation, group,
        name: format.name.replace(/^\[Gen \d+\] /, ''),
        teamSize: table.maxTeamSize,
        pickedSize: table.pickedTeamSize || 0,
        clauses: format.ruleset.filter(rule => !rule.startsWith('!')),
        bans: format.banlist,
      });
    } catch { /* A format absent from the pinned simulator cannot be played offline. */ }
  }
  return entries;
}
