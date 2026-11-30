import {BattleStreams, Dex, extractChannelMessages, TeamValidator, Teams, type PRNGSeed} from '@pkmn/sim';
import {LocalAgent} from './agent.ts';
import {difficulties, formats, freeRuleset, type Match, type WorkerCommand, type WorkerEvent} from './protocol.ts';

import {freeFormat, simulatorFormat, startLocalBattle, teamLimits} from './rules.ts';
const trainerFormats = /^gen(?:1|3|4)(?:doubles)?customgame$/;
const safeName = (name: string) => name.replace(/[|\r\n]/g, '').trim().slice(0, 30);

export class LocalBattle {
  private stream?: BattleStreams.BattleStream;
  private agent?: LocalAgent;
  private request = 0;
  private chosen = false;
  private aiRequest?: Parameters<LocalAgent['receiveRequest']>[0];
  private reply?: ReturnType<typeof setTimeout>;
  private initial: string[] | undefined = [];
  private ended = false;
  private turns = 0;
  private player = '';
  private active = false;

  constructor(private emit: (event: WorkerEvent) => void) {}

  async start(match: Match, seed?: PRNGSeed) {
    if (this.active) throw new Error('A battle is already active.');
    this.active = true;
    const pair = formats[match.game];
    if (!pair || !difficulties.includes(match.difficulty)) throw new Error('Unknown local battle configuration.');
    const chosenRules = match.mode === 'trainers' || match.mode === 'tower' ? undefined : match.ruleset;
    const free = chosenRules === freeRuleset;
    const standard = chosenRules && !free ? simulatorFormat(chosenRules, match.game) : undefined;
    const randomMatch = standard ? !!standard.team : !free && !match.player.team && !match.opponent.team;
    if (standard?.team && (match.player.team || match.opponent.team)) throw new Error('This ruleset generates both teams.');
    if (standard && !standard.team && (!match.player.team || !match.opponent.team)) throw new Error('Select two saved teams for this ruleset.');
    if (match.mode === 'custom' && (!match.player.team || !match.opponent.team)) throw new Error('Select both saved teams.');
    if (match.mode === 'tower' && !match.player.team) throw new Error('Select a saved team for the Battle Tower.');
    const trainerFormat = match.mode === 'trainers' ? match.trainerFormat : undefined;
    if (trainerFormat && (!trainerFormats.test(trainerFormat) || !Dex.formats.get(trainerFormat).exists)) {
      throw new Error('This trainer format is unavailable.');
    }
    const base = trainerFormat || standard?.id || (randomMatch ? pair.random : pair.custom);
    const sandbox = free ? freeFormat(match.game) : undefined;
    const format = sandbox || standard || Dex.formats.get(randomMatch ? base :
      Dex.formats.validate(base + '@@@' + (trainerFormat ? '' : 'Obtainable,') + teamLimits), true);
    const generation = Dex.forFormat(format).gen;
    const generator = trainerFormat ? 'gen' + generation + (match.game === 'doubles' ? 'randomdoublesbattle' : 'randombattle') : pair.random;
    const validator = TeamValidator.get(format);
    if (!match.player.team || !match.opponent.team) {
      const {TeamGenerators} = await import('@pkmn/randoms');
      Teams.setGeneratorFactory(TeamGenerators);
    }
    const stream = this.stream = new BattleStreams.BattleStream({noCatch: true});
    const submission = new BattleStreams.BattleStream();
    submission.write = async choice => { this.submitAI(choice); };
    this.agent = new LocalAgent(submission, match.difficulty, generation);
    this.player = safeName(match.player.name) || 'Player';
    let opponent = safeName(match.opponent.name) || 'CPU';
    if (opponent.toLowerCase() === this.player.toLowerCase()) opponent = (opponent.slice(0, 24) + ' · CPU').slice(0, 30);

    const playerSpec = [match.player, match.opponent].map((entry, index) => {
      const name = index ? opponent : this.player;
      if (randomMatch) return {name};
      const team = entry.team ? Teams.unpack(entry.team) : Teams.generate(generator);
      if (!team?.length || team.length > 6) throw new Error(name + ': expected 1–6 Pokémon.');
      const issues = validator.validateTeam(team);
      if (issues?.length) throw new Error(name + '\n' + issues.join('\n'));
      return {name, team: Teams.pack(team)};
    });

    const output = this.consume(stream);
    try {
      startLocalBattle(stream, format, seed);
      await stream.write(playerSpec.map((spec, index) =>
        '>player p' + (index + 1) + ' ' + JSON.stringify(spec)).join('\n'));
    } catch (error) {
      stream.destroy();
      throw error;
    }
    this.emit({type: 'ready', format: base});
    const lines = this.initial;
    this.initial = undefined;
    if (lines?.length) this.lines(lines.join('\n'));
    void output.catch(error => this.fail(error));
  }

  private async consume(stream: BattleStreams.BattleStream) {
    for await (const packet of stream) {
      const separator = packet.indexOf('\n');
      const type = packet.slice(0, separator);
      const text = packet.slice(separator + 1);
      if (type === 'update') {
        const channels = extractChannelMessages(text, [0, 1]);
        this.agent?.observe(channels[0]);
        this.lines(channels[1].join('\n'));
        for (const line of channels[0]) {
          if (line.startsWith('|turn|')) this.turns = Number(line.slice(6));
          if (line.startsWith('|win|')) this.finish(line.slice(5) === this.player ? 'win' : 'loss');
          if (line === '|tie') this.finish('tie');
        }
      }
      if (type === 'sideupdate') {
        const side = text.slice(0, 2);
        const line = text.slice(3);
        if (line.startsWith('|request|')) {
          const request = JSON.parse(line.slice(9));
          if (side === 'p1') {
            this.chosen = false;
            this.lines('|request|' + JSON.stringify({...request, rqid: ++this.request}));
          } else if (side === 'p2') {
            this.aiRequest = request.wait ? undefined : request;
            if (this.aiRequest && stream.battle?.p1.requestState === '') this.scheduleAI(150);
          }
        } else if (line.startsWith('|error|') && side === 'p1') {
          this.lines(line);
        }
      }
    }
  }

  command(command: Exclude<WorkerCommand, {type: 'start'}>) {
    const battle = this.stream?.battle;
    if (!battle || this.ended) return;
    if (command.type === 'forfeit') {
      battle.lose('p1');
      battle.sendUpdates();
      return;
    }
    if (command.request !== this.request || !battle.p1.requestState) return;
    if (command.type === 'undo') {
      if (!this.chosen || battle.p1.choice.cantUndo || !this.reply) return;
      clearTimeout(this.reply);
      this.reply = undefined;
      battle.undoChoice('p1');
      this.chosen = false;
      if (battle.p1.activeRequest) this.lines('|request|' + JSON.stringify({...battle.p1.activeRequest, rqid: ++this.request}));
      battle.sendUpdates();
      return;
    }
    if (this.chosen || !/^(?:default|team (?:[1-6]{1,6}|[1-6](?:, *[1-6]){1,5})|(?:move |switch |pass\b)[a-z0-9 ,+-]*)$/i.test(command.choice) ||
      command.choice.length > 90) return;
    this.chosen = battle.choose('p1', command.choice);
    battle.sendUpdates();
    if (this.chosen && battle.p2.requestState && !battle.p2.isChoiceDone()) this.scheduleAI(280);
  }

  private scheduleAI(delay: number) {
    if (this.reply) return;
    this.reply = setTimeout(() => {
      this.reply = undefined;
      const request = this.aiRequest;
      if (!request || this.ended) return;
      this.aiRequest = undefined;
      try { this.agent?.receiveRequest(request); } catch { this.submitAI('default'); }
    }, delay);
  }

  private submitAI(choice: string) {
    const battle = this.stream?.battle;
    if (!battle || this.ended) return;
    if (!battle.choose('p2', choice)) battle.choose('p2', 'default');
    battle.sendUpdates();
  }

  private lines(text: string) {
    if (!text) return;
    if (this.initial) this.initial.push(text);
    else this.emit({type: 'lines', text});
  }

  private finish(outcome: 'win' | 'loss' | 'tie') {
    if (this.ended) return;
    this.ended = true;
    clearTimeout(this.reply);
    this.emit({type: 'result', outcome, turns: this.turns});
  }

  fail(error: unknown) {
    this.ended = true;
    clearTimeout(this.reply);
    this.emit({type: 'error', message: error instanceof Error ? error.message : String(error)});
  }
}
