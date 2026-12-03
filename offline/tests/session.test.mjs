import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Teams} from '@pkmn/sim';
import {validateSavedTeam} from '../src/rules.ts';
import {LocalBattle} from '../src/session.ts';
import {OfflineStore} from '../src/store.ts';

const manaphy = Teams.pack(Teams.import(`Marinado (Manaphy) @ Heavy-Duty Boots
Ability: Hydration
Tera Type: Water
EVs: 144 HP / 252 SpA / 112 Spe
Modest Nature
IVs: 0 Atk
- Tail Glow
- Surf
- Ice Beam
- Substitute

Amortentia (Alomomola) (F) @ Heavy-Duty Boots
Ability: Regenerator
Tera Type: Water
EVs: 252 HP / 252 Def / 4 SpD
Relaxed Nature
IVs: 0 Spe
- Scald
- Wish
- Protect
- Flip Turn

Veracruz (Empoleon) (M) @ Heavy-Duty Boots
Ability: Competitive
Tera Type: Water
EVs: 252 HP / 4 SpA / 252 SpD
Sassy Nature
- Flash Cannon
- Knock Off
- Flip Turn
- Roost

Pink Venom (Toxapex) (F) @ Rocky Helmet
Ability: Regenerator
Shiny: Yes
Tera Type: Poison
EVs: 248 HP / 252 Def / 8 SpA
Bold Nature
IVs: 0 Atk
- Sludge Bomb
- Iron Defense
- Recover
- Toxic

Michellangello (Samurott-Hisui) (M) @ Choice Scarf
Ability: Sharpness
Tera Type: Water
EVs: 252 Atk / 4 SpD / 252 Spe
Jolly Nature
- Ceaseless Edge
- Razor Shell
- Sucker Punch
- Sacred Sword

Rimuru (Gastrodon-East) (M) @ Heavy-Duty Boots
Ability: Sticky Hold
Tera Type: Water
EVs: 252 HP / 4 SpA / 252 SpD
Calm Nature
IVs: 0 Atk
- Earth Power
- Ice Beam
- Stealth Rock
- Recover`));

const delay = (ms = 20) => new Promise(resolve => setTimeout(resolve, ms));
function makeBattle() {
  const events = [];
  const battle = new LocalBattle(event => events.push(event));
  const current = () => events.filter(event => event.type === 'lines').flatMap(event => event.text.split('\n'))
    .filter(line => line.startsWith('|request|')).map(line => JSON.parse(line.slice(9))).at(-1);
  const until = async predicate => {
    for (let i = 0; i < 200; i++) {
      const error = events.find(event => event.type === 'error');
      if (error) assert.fail(error.message);
      if (predicate()) return;
      await delay();
    }
    assert.fail(JSON.stringify(events.slice(-5)));
  };
  return {events, battle, current, until};
}

test('Gen 9 Aquamarine vs saved team runs doubles and handles an old or duplicate choice', async () => {
  const {events, battle, current, until} = makeBattle();
  await battle.start({game: 'doubles', mode: 'custom', difficulty: 'normal',
    player: {name: 'Test', team: manaphy}, opponent: {name: 'CPU', team: manaphy}}, [1, 2, 3, 4]);
  assert.equal(events[0].format, 'gen9doublescustomgame');
  await until(() => current()?.teamPreview);
  assert.equal(current().side.pokemon.length, 6);
  const preview = current().rqid;
  battle.command({type: 'choose', request: preview - 1, choice: 'team 123456'});
  await delay(50);
  assert.equal(current().rqid, preview);
  battle.command({type: 'choose', request: preview, choice: 'team 123456'});
  battle.command({type: 'choose', request: preview, choice: 'team 123456'});
  await until(() => current()?.active?.length === 2);
  const move = current().rqid;
  battle.command({type: 'choose', request: move, choice: 'move 3 1 terastallize, move 1 2'});
  battle.command({type: 'undo', request: move});
  await until(() => current()?.rqid > move);
  battle.command({type: 'choose', request: current().rqid, choice: 'move 3 1 terastallize, move 1 2'});
  await until(() => events.some(event => event.text?.includes('|-terastallize|p1a')));
  battle.command({type: 'forfeit'});
  await until(() => events.some(event => event.type === 'result'));
  assert.equal(events.find(event => event.type === 'result').outcome, 'loss');
  assert.equal(events.filter(event => event.type === 'result').length, 1);
  assert.ok(!events.some(event => event.text?.includes('"id":"p2"')));
});

for (const game of ['singles', 'doubles']) {
  test('generated ' + game + ' battle with the official format', async () => {
    const {battle, events, current, until} = makeBattle();
    await battle.start({game, mode: 'random', difficulty: 'easy',
      player: {name: 'Test', team: null}, opponent: {name: 'CPU', team: null}}, [1, 2, 3, 4]);
    await until(() => current());
    for (let turn = 0; turn < 3; turn++) {
      const request = current().rqid;
      battle.command({type: 'choose', request, choice: 'default'});
      await until(() => current().rqid > request || events.some(event => event.type === 'result'));
      if (events.some(event => event.type === 'result')) break;
    }
    battle.command({type: 'forfeit'});
    await until(() => events.some(event => event.type === 'result'));
  });
}

test('trainer original loads rules from the source generation', async () => {
  const {battle, events, current, until} = makeBattle();
  const trainer = JSON.parse(readFileSync(new URL('../data/trainers.json', import.meta.url)))[0];
  const original = trainer.variants[0];
  await battle.start({game: 'singles', mode: 'trainers', difficulty: 'beginner', trainerFormat: original.format,
    player: {name: 'Test', team: null}, opponent: {name: trainer.name, team: original.team}}, [1, 2, 3, 4]);
  await until(() => current());
  assert.equal(events[0].format, 'gen1customgame');
  battle.command({type: 'forfeit'});
  await until(() => events.some(event => event.type === 'result'));
});

test('validates the selected teams before opening a room', async () => {
  const {battle, events} = makeBattle();
  await assert.rejects(battle.start({game: 'singles', mode: 'custom', difficulty: 'normal',
    player: {name: 'Test', team: 'NotAPokemon'}, opponent: {name: 'CPU', team: manaphy}}));
  assert.equal(events.length, 0);
});

test('tower persists the record and applies each result once', () => {
  const memory = new Map();
  const persistence = {getItem: key => memory.get(key), setItem: (key, value) => memory.set(key, value)};
  const first = new OfflineStore(persistence);
  first.beginTower({name: 'Aquamarine', key: 'test', team: manaphy, game: 'doubles'});
  const match = {game: 'doubles', mode: 'tower', difficulty: 'beginner'};
  for (const id of ['a', 'a', 'b', 'c']) first.record(id, match, {outcome: 'win', turns: 5});
  const reopened = new OfflineStore(persistence);
  assert.equal(reopened.tower.streak, 3);
  assert.equal(reopened.records.doubles, 3);
  assert.equal(reopened.towerDifficulty(), 'easy');
  reopened.record('loss', match, {outcome: 'loss', turns: 5});
  assert.equal(new OfflineStore(persistence).tower, undefined);
});

test('a battle can finish from normal turn resolution', async () => {
  const {battle, events, current, until} = makeBattle();
  const player = Teams.pack(Teams.import('Mewtwo\nAbility: Pressure\nEVs: 252 SpA / 4 HP / 252 Spe\n- Psystrike'));
  const rival = Teams.pack(Teams.import('Magikarp\nAbility: Swift Swim\nLevel: 5\nEVs: 0 HP\n- Splash'));
  await battle.start({game: 'singles', mode: 'custom', difficulty: 'expert',
    player: {name: 'Test', team: player}, opponent: {name: 'CPU', team: rival}}, [1, 2, 3, 4]);
  await until(() => current()?.teamPreview);
  battle.command({type: 'choose', request: current().rqid, choice: 'team 1'});
  await until(() => current()?.active);
  battle.command({type: 'choose', request: current().rqid, choice: 'move 1'});
  await until(() => events.some(event => event.type === 'result'));
  assert.deepEqual(events.find(event => event.type === 'result'), {type: 'result', outcome: 'win', turns: 1});
});

test('national sandbox executes Mega, Z, Dynamax and Tera in one battle', async () => {
  const {battle, events, current, until} = makeBattle();
  const team = Teams.pack(Teams.import(`Charizard @ Charizardite X
Ability: Blaze
- Flamethrower

Pikachu @ Electrium Z
Ability: Static
- Thunderbolt

Centiskorch
Ability: Flash Fire
Gigantamax: Yes
- Flamethrower

Manaphy
Ability: Hydration
Tera Type: Water
- Surf

Mewtwo
Ability: Pressure
- Psystrike`));
  const opponent = Teams.pack(Teams.import('Blissey\nAbility: Natural Cure\n- Splash'));
  await battle.start({game: 'singles', mode: 'custom', ruleset: 'okayufree', difficulty: 'easy',
    player: {name: 'Test', team}, opponent: {name: 'CPU', team: opponent}}, [1, 2, 3, 4]);
  const line = from => events.some(event => event.text?.includes(from));
  const choose = async choice => {
    const request = current().rqid;
    battle.command({type: 'choose', request, choice});
    await until(() => current().rqid > request || events.some(event => event.type === 'result'));
  };
  await until(() => current()?.teamPreview);
  await choose('team 1, 2, 3, 4, 5');
  assert.ok(current().active[0].canMegaEvo);
  await choose('move 1 mega');
  assert.ok(line('|-mega|p1a: Charizard|'));
  await choose('switch 2');
  assert.ok(current().active[0].canZMove?.[0]);
  await choose('move 1 zmove');
  assert.ok(line('|-zpower|p1a: Pikachu'));
  await choose('switch 3');
  assert.ok(current().active[0].canDynamax);
  await choose('move 1 dynamax');
  assert.ok(line('|-start|p1a: Centiskorch|Dynamax'));
  await choose('switch 4');
  assert.equal(current().active[0].canTerastallize, 'Water');
  await choose('move 1 terastallize');
  assert.ok(line('|-terastallize|p1a: Manaphy|Water'));
  battle.command({type: 'forfeit'});
  await until(() => events.some(event => event.type === 'result'));
});

test('Open Play activates Champions Mega Stones in singles and doubles', async () => {
  const cases = [
    ['Meganium', 'Overgrow', 'Meganiumite', 'Meganium-Mega'],
    ['Absol', 'Pressure', 'Absolite Z', 'Absol-Mega-Z'],
    ['Salamence', 'Intimidate', 'Salamencite', 'Salamence-Mega'],
    ['Garchomp', 'Sand Veil', 'Garchompite Z', 'Garchomp-Mega-Z'],
    ['Lucario', 'Inner Focus', 'Lucarionite Z', 'Lucario-Mega-Z'],
    ['Golisopod', 'Emergency Exit', 'Golisopite', 'Golisopod-Mega'],
    ['Baxcalibur', 'Thermal Exchange', 'Baxcalibrite', 'Baxcalibur-Mega'],
    ['Heatran', 'Flash Fire', 'Heatranite', 'Heatran-Mega'],
    ['Tatsugiri', 'Commander', 'Tatsugirinite', 'Tatsugiri-Curly-Mega'],
    ['Tatsugiri-Droopy', 'Commander', 'Tatsugirinite', 'Tatsugiri-Droopy-Mega'],
    ['Tatsugiri-Stretchy', 'Commander', 'Tatsugirinite', 'Tatsugiri-Stretchy-Mega'],
  ];
  await Promise.all(cases.flatMap(([species, ability, item, form]) =>
    ['singles', 'doubles'].map(async game => {
      const {battle, events, current, until} = makeBattle();
      const team = Teams.unpack(manaphy);
      team[0] = {species, ability, item, moves: ['Protect']};
      await battle.start({game, mode: 'custom', ruleset: 'okayufree', difficulty: 'beginner',
        player: {name: 'Test', team: Teams.pack(team)}, opponent: {name: 'CPU', team: manaphy}}, [1, 2, 3, 4]);
      try {
        await until(() => current()?.teamPreview);
        battle.command({type: 'choose', request: current().rqid, choice: 'team 123456'});
        await until(() => current()?.active);
        assert.equal(current().active[0].canMegaEvo, true, game + ': ' + form);
        const choice = game === 'doubles' ? 'move 1 mega, move 3' : 'move 1 mega';
        battle.command({type: 'choose', request: current().rqid, choice});
        await until(() => events.some(event => event.text?.split('\n').some(line => {
          const [, command, target, details] = line.split('|');
          return command === 'detailschange' && target?.startsWith('p1a: ') && details?.split(',')[0] === form;
        })));
      } finally {
        battle.command({type: 'forfeit'});
      }
    })));
});

test('Smogon rules still reject teams that violate their competitive clauses', async () => {
  const {battle, events} = makeBattle();
  const illegal = Teams.pack(Teams.import('Mewtwo\nAbility: Pressure\n- Psystrike'));
  await assert.rejects(battle.start({game: 'singles', mode: 'custom', ruleset: 'gen9ou', difficulty: 'normal',
    player: {name: 'Test', team: illegal}, opponent: {name: 'CPU', team: manaphy}}), /Mewtwo.*banned/i);
  assert.equal(events.length, 0);
});

test('an official Gen 9 ruleset keeps Tera and its original single-generation mechanics', async () => {
  const {battle, events, current, until} = makeBattle();
  await battle.start({game: 'singles', mode: 'custom', ruleset: 'gen9anythinggoes', difficulty: 'normal',
    player: {name: 'Test', team: manaphy}, opponent: {name: 'CPU', team: manaphy}}, [1, 2, 3, 4]);
  assert.equal(events[0].format, 'gen9anythinggoes');
  await until(() => current()?.teamPreview);
  battle.command({type: 'choose', request: current().rqid, choice: 'team 123456'});
  await until(() => current()?.active);
  const lead = current().active[0];
  assert.equal(lead.canTerastallize, 'Water');
  assert.ok(!lead.canDynamax);
  battle.command({type: 'forfeit'});
  await until(() => events.some(event => event.type === 'result'));
});

test('unrestricted doubles can assign different mechanics to the two active Pokémon', async () => {
  const {battle, events, current, until} = makeBattle();
  const player = Teams.pack(Teams.import(`Manaphy
Ability: Hydration
Tera Type: Water
- Surf

Centiskorch
Ability: Flash Fire
- Flamethrower`));
  await battle.start({game: 'doubles', mode: 'custom', ruleset: 'okayufree', difficulty: 'easy',
    player: {name: 'Test', team: player}, opponent: {name: 'CPU', team: manaphy}}, [1, 2, 3, 4]);
  await until(() => current()?.teamPreview);
  battle.command({type: 'choose', request: current().rqid, choice: 'team 1, 2'});
  await until(() => current()?.active?.length === 2);
  battle.command({type: 'choose', request: current().rqid, choice: 'move 1 terastallize, move 1 2 dynamax'});
  const saw = text => events.some(event => event.text?.includes(text));
  await until(() => saw('|-terastallize|p1a: Manaphy') && saw('|-start|p1b: Centiskorch|Dynamax'));
  battle.command({type: 'forfeit'});
  await until(() => events.some(event => event.type === 'result'));
});

test('unrestricted accepts past species, held items and moves against a generated team', async t => {
  for (const game of ['singles', 'doubles']) {
    await t.test(game, async () => {
      const {battle, current, until} = makeBattle();
      const team = Teams.pack(Teams.import(`Mawile-Mega @ Mawilite
Ability: Huge Power
- Swords Dance
- Return

Xerneas @ Power Herb
Ability: Fairy Aura
- Geomancy
- Moonblast

Magearna @ Fairium Z
Ability: Soul-Heart
- Fleur Cannon

Togekiss
Ability: Serene Grace
- Air Slash`));
      await battle.start({game, mode: 'random', ruleset: 'okayufree', difficulty: 'easy',
        player: {name: 'Test', team}, opponent: {name: 'CPU', team: null}}, [1, 2, 3, 4]);
      await until(() => current()?.teamPreview);
      battle.command({type: 'choose', request: current().rqid, choice: 'team 1234'});
      await until(() => current()?.active?.length === (game === 'doubles' ? 2 : 1));
      battle.command({type: 'forfeit'});
    });
  }
});


test('standalone validation reports every incompatible member and accepts the same team in unrestricted play', () => {
  const team = Teams.pack(Teams.import('Xerneas\n- Geomancy\n\nTogekiss\n- Air Slash'));
  const errors = validateSavedTeam(team, 'singles', 'gen9ou');
  assert.ok(errors.some(issue => issue.includes('Xerneas')));
  assert.ok(errors.some(issue => issue.includes('Togekiss')));
  assert.deepEqual(validateSavedTeam(team, 'singles', 'okayufree'), []);
});
