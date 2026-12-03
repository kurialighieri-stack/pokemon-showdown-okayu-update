export const formats = {
  singles: {custom: 'gen9customgame', random: 'gen9randombattle'},
  doubles: {custom: 'gen9doublescustomgame', random: 'gen9randomdoublesbattle'},
} as const;

export const difficulties = ['beginner', 'easy', 'normal', 'hard', 'expert'] as const;
export type Difficulty = typeof difficulties[number];
export type GameType = keyof typeof formats;
export type CatalogGame = GameType | 'triples' | 'multi' | 'freeforall';
export type BattleMode = 'custom' | 'random' | 'trainers' | 'tower';

export const freeRuleset = 'okayufree';

export interface Ruleset<G extends CatalogGame = GameType> {
  id: string;
  name: string;
  game: G;
  generation: number;
  group: 'free' | 'custom' | 'smogon' | 'national' | 'vgc' | 'other' | 'random' | 'champions' | 'om' | 'draft' | 'events';
  section?: string;
  reference?: boolean;
  teamSize: number;
  pickedSize: number;
  clauses: string[];
  bans: readonly string[];
}

export interface Match {
  game: GameType;
  mode: BattleMode;
  difficulty: Difficulty;
  trainerFormat?: string;
  ruleset?: string;
  player: {name: string; team: string | null};
  opponent: {name: string; team: string | null};
}

export type ValidationCommand = {type: 'validate'; packed: string; game: CatalogGame; ruleset: string};
export type ValidationEvent = {issues: string[]} | {error: string};

export type WorkerCommand =
  | {type: 'start'; match: Match}
  | {type: 'choose'; choice: string; request: number}
  | {type: 'undo'; request: number}
  | {type: 'forfeit'};

export type WorkerEvent =
  | {type: 'ready'; format: string}
  | {type: 'lines'; text: string}
  | {type: 'error'; message: string}
  | {type: 'result'; outcome: 'win' | 'loss' | 'tie'; turns: number};

export type Result = Extract<WorkerEvent, {type: 'result'}>;
