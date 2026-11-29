import {difficulties, type Match, type Result} from './protocol.ts';

export interface Entry {
  id: string;
  mode: Match['mode'];
  game: Match['game'];
  difficulty: Match['difficulty'];
  result: Result['outcome'];
  turns: number;
  at: number;
}
interface Tower {
  key: string;
  name: string;
  team: string;
  game: Match['game'];
  streak: number;
}
const key = 'okayu.offline.v1';
export class OfflineStore {
  private data: {
    history: Entry[];
    tower?: Tower;
    records: Partial<Record<Match['game'], number>>;
    difficulty?: Match['difficulty'];
    controls?: {threshold: number; swap: boolean};
  } = {history: [], records: {}};

  constructor(private storage: Pick<Storage, 'getItem' | 'setItem'>) {
    try {
      const loaded = JSON.parse(storage.getItem(key) || 'null');
      if (loaded && Array.isArray(loaded.history) && loaded.records) this.data = loaded;
    } catch { /* A failed read leaves a usable empty session. */ }
  }

  get history() { return this.data.history; }
  get tower() { return this.data.tower; }
  get records() { return this.data.records; }
  get difficulty() { return this.data.difficulty || 'normal'; }

  get controls() { return this.data.controls ?? {threshold: .60, swap: false}; }
  setControls(control: NonNullable<typeof this.data.controls>) {
    this.data.controls = control;
    this.save();
  }

  beginTower(tower: Omit<Tower, 'streak'>) {
    this.data.tower = {...tower, streak: 0};
    this.save();
  }

  towerDifficulty() {
    return difficulties[Math.min(4, Math.floor((this.tower?.streak || 0) / 3))];
  }

  record(id: string, match: Match, result: Result) {
    if (this.history.some(entry => entry.id === id)) return;
    this.data.difficulty = match.difficulty;
    this.data.history = [{id, mode: match.mode, game: match.game, difficulty: match.difficulty,
      result: result.outcome, turns: result.turns, at: Date.now()}, ...this.history].slice(0, 100);
    if (match.mode === 'tower' && this.tower) {
      if (result.outcome === 'win') {
        this.tower.streak++;
        this.records[this.tower.game] = Math.max(this.records[this.tower.game] || 0, this.tower.streak);
      } else if (result.outcome === 'loss') {
        delete this.data.tower;
      }
    }
    this.save();
  }

  private save() { this.storage.setItem(key, JSON.stringify(this.data)); }
}
