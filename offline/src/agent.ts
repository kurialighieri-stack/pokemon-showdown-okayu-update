import {Dex, RandomPlayerAI, type Streams} from '@pkmn/sim';
import {calculate, Field, Generations, Move, Pokemon} from '@smogon/calc';
import type {Difficulty} from './protocol.ts';

type Request = Parameters<RandomPlayerAI['receiveRequest']>[0];
type Candidate = Parameters<RandomPlayerAI['chooseMove']>[1][number];
type Active = Parameters<RandomPlayerAI['chooseMove']>[0];
type Switch = Parameters<RandomPlayerAI['chooseSwitch']>[1][number];
const budgets: Record<Difficulty, number> = {beginner: 50, easy: 50, normal: 150, hard: 300, expert: 600};

function health(value: string) {
  const [hp, max] = value.split(' ')[0].split('/').map(Number);
  return max ? hp / max : hp ? 1 : 0;
}

interface Foe {species: string; level: number; hp: number; moves: Set<string>; tera?: string}

export class LocalAgent extends RandomPlayerAI {
  private readonly foes = new Map<string, Foe>();
  private readonly seenMoves = new Map<string, Set<string>>();
  private readonly hazards = new Set<string>();
  private weather: 'Rain' | 'Sun' | 'Sand' | 'Snow' | undefined;
  private deadline = 0;
  private readonly generation: ReturnType<typeof Generations.get>;
  private mine: {species: string; hp: number; level: number; ability?: string; item?: string}[] = [];
  private activeRequests: unknown[] = [];
  private terrain: 'Electric' | 'Grassy' | 'Psychic' | 'Misty' | undefined;

  constructor(stream: Streams.ObjectReadWriteStream<string>, private readonly difficulty: Difficulty, gen: number) {
    super(stream, {move: difficulty === 'beginner' ? 0.75 : 1, mega: 0});
    this.generation = Generations.get(gen as Parameters<typeof Generations.get>[0]);
  }

  observe(lines: string[]) {
    for (const line of lines) {
      const [, kind, actor = '', detail = '', condition = ''] = line.split('|');
      if (kind === '-weather') {
        this.weather = ({RainDance: 'Rain', SunnyDay: 'Sun', Sandstorm: 'Sand', Snowscape: 'Snow'} as const)[actor as 'RainDance'];
      }
      if (kind === '-fieldstart' && /Terrain$/.test(actor)) {
        this.terrain = actor.replace(/^move: /, '').replace(/ Terrain$/, '') as typeof this.terrain;
      }
      if (kind === '-fieldend' && /Terrain$/.test(actor)) this.terrain = undefined;
      if (kind === '-sidestart' && actor.startsWith('p1')) this.hazards.add(detail);
      if (kind === '-sideend' && actor.startsWith('p1')) this.hazards.delete(detail);
      if (!/^p1[ab]: /.test(actor)) continue;
      const slot = actor.slice(0, 3);
      const id = actor.slice(5);
      if (kind === 'switch' || kind === 'drag' || kind === 'replace') {
        const moves = this.seenMoves.get(id) ?? new Set<string>();
        this.seenMoves.set(id, moves);
        this.foes.set(slot, {species: detail.split(',')[0], level: Number(detail.match(/, L(\d+)/)?.[1] ?? 100), hp: health(condition), moves});
      }
      const foe = this.foes.get(slot);
      if (!foe) continue;
      if (kind === '-damage' || kind === '-heal') foe.hp = health(detail);
      if (kind === 'faint') foe.hp = 0;
      if (kind === 'move') foe.moves.add(detail);
      if (kind === '-terastallize') foe.tera = detail;
    }
  }

  override receiveRequest(request: Request) {
    this.deadline = performance.now() + budgets[this.difficulty];
    this.activeRequests = 'active' in request ? request.active : [];
    this.mine = request.side.pokemon.filter(p => p.active).map(p => ({
      species: p.details.split(',')[0],
      level: Number(p.details.match(/, L(\d+)/)?.[1] ?? 100),
      hp: health(p.condition),
      ability: p.ability,
      item: p.item,
    }));
    super.receiveRequest(request);
  }

  private damage(moveName: string, from: {species: string; level: number; ability?: string; item?: string}, to: Foe) {
    const move = Dex.moves.get(moveName);
    const generation = this.generation;
    if (!move.exists || move.category === 'Status') return 0;
    try {
      const attacker = new Pokemon(generation, from.species, {level: from.level, ability: from.ability as never, item: from.item as never});
      const defender = new Pokemon(generation, to.species, {level: to.level, teraType: to.tera as never});
      const range = calculate(generation, attacker, defender, new Move(generation, move.name), new Field({weather: this.weather, terrain: this.terrain})).range();
      const hp = defender.maxHP();
      const accuracy = move.accuracy === true ? 1 : move.accuracy / 100;
      return ((range[0] + range[1]) / 2 / hp + (range[0] / hp >= to.hp ? .45 : 0)) * accuracy;
    } catch {
      return move.basePower / 300;
    }
  }

  protected override chooseMove(active: Active, moves: Candidate[]) {
    if (this.difficulty === 'beginner') return super.chooseMove(active, moves);
    const attacker = this.mine[this.activeRequests.indexOf(active)];
    if (!attacker) return super.chooseMove(active, moves);
    const opponents = [...this.foes.values()].filter(foe => foe.hp > 0);
    let best = moves[0];
    let top = -Infinity;
    for (const candidate of moves) {
      if (performance.now() >= this.deadline) break;
      const move = Dex.moves.get(candidate.move.move);
      const slot = candidate.choice.match(/^move \d+ ([12])/)?.[1];
      const foe = (slot && this.foes.get(slot === '1' ? 'p1a' : 'p1b')) || opponents[0];
      let score = foe ? this.damage(move.name, attacker, foe) : move.basePower / 300;
      if (this.difficulty !== 'easy') {
        if (move.heal || move.flags.heal) score += attacker.hp < .55 ? .33 : .02;
        if (move.boosts && attacker.hp > .65) score += .18;
        if (move.status || move.volatileStatus === 'leechseed') score += .15;
        if (move.sideCondition && !this.hazards.has('move: ' + move.name)) score += .15;
        if (move.weather && !this.weather) score += .10;
        score += Math.max(0, move.priority) * .025;
        if (candidate.choice.match(/^move \d+ -/) && move.category !== 'Status') score -= 1;
        if (foe && score > 0 && (this.difficulty === 'hard' || this.difficulty === 'expert')) {
          const remaining = Math.max(0, foe.hp - score);
          const own = {...attacker, moves: new Set<string>()};
          let reply = 0;
          for (const revealed of foe.moves) {
            if (performance.now() >= this.deadline) break;
            reply = Math.max(reply, this.damage(revealed, foe, own));
          }
          const foeFaster = Dex.species.get(foe.species).baseStats.spe > Dex.species.get(attacker.species).baseStats.spe;
          const takesReply = remaining > 0 || (foeFaster && move.priority <= 0);
          if (takesReply) score -= reply * .35;
          if (this.difficulty === 'expert' && remaining > 0 && (!takesReply || reply < attacker.hp)) {
            let followUp = 0;
            for (const action of moves) {
              if (performance.now() >= this.deadline) break;
              const damage = this.damage(action.move.move, attacker, {...foe, hp: remaining});
              followUp = Math.max(followUp, Math.min(remaining, damage));
            }
            score += followUp * .45 - (followUp < remaining ? reply * .15 : 0);
          }
        }
      }
      if (score > top) { best = candidate; top = score; }
    }
    return best.choice;
  }

  protected override chooseSwitch(active: Active | undefined, switches: Switch[]) {
    if (this.difficulty === 'beginner' || this.difficulty === 'easy') return super.chooseSwitch(active, switches);
    const foe = [...this.foes.values()].find(p => p.hp > 0);
    let best = switches[0].slot;
    let top = -Infinity;
    for (const {slot, pokemon} of switches) {
      if (performance.now() >= this.deadline) break;
      const species = Dex.species.get(pokemon.details.split(',')[0]);
      let score = health(pokemon.condition);
      if (foe && species.exists) {
        score -= Math.max(0, ...Dex.species.get(foe.species).types.map(type => Dex.getEffectiveness(type, species))) * .20;
        score += Math.max(0, ...species.types.map(type => Dex.getEffectiveness(type, Dex.species.get(foe.species)))) * .15;
      }
      if (score > top) { best = slot; top = score; }
    }
    return best;
  }
}
