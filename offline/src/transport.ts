import type {Match, Result, WorkerCommand, WorkerEvent} from './protocol.ts';

interface Room {
  id: string;
  connectMode?: string | null;
  connected?: boolean | string;
  connect?(): void;
  request?: {rqid: number};
  battle?: {atQueueEnd: boolean; ended: boolean; paused?: boolean};
}
export interface Showdown {
  rooms: Record<string, Room>;
  panel?: Room;
  room?: Room;
  teams: {list: {name: string; key: string; packedTeam: string; isBox?: boolean}[]};
  receive(message: string): void;
  send(message: string, room?: string): unknown;
  removeRoom(room: Room): unknown;
  focusRoom(id: string): void;
  subscribe(callback: () => void): unknown;
  user?: {name?: string};
}

export class RoomTransport {
  id?: string;
  private worker?: Worker;
  private deadline?: ReturnType<typeof setTimeout>;
  private settled = false;
  private serial = 0;

  constructor(
    private client: Showdown,
    private workerURL: URL,
    private callbacks: {ready(): void; error(message: string): void; result(result: Result): void},
  ) {
    const send = client.send;
    const remove = client.removeRoom;
    const transport = this;
    client.send = function (message, room) {
      if (room && room === transport.id) return transport.command(message, room);
      // The chat-room constructor and the reconnect path send a global /join.
      if (!room && transport.id) {
        if (message === '/join ' + transport.id) return;
        if (message === '/leave ' + transport.id || message === '/noreply /leave ' + transport.id) {
          return transport.command('/forfeit', transport.id);
        }
      }
      return send.call(this, message, room);
    };
    client.removeRoom = function (room) {
      if (room.id === transport.id && !transport.settled) {
        transport.command('/forfeit', room.id);
        return;
      }
      return remove.call(this, room);
    };
  }

  start(match: Match) {
    this.close();
    const worker = this.worker = new Worker(this.workerURL, {type: 'module', name: 'okayu-local-battle'});
    this.deadline = setTimeout(() => this.error('The battle engine did not start.'), 30000);
    worker.addEventListener('error', event => {
      event.preventDefault();
      this.error(event.message || 'The battle engine could not load.');
    });
    worker.addEventListener('message', ({data}: MessageEvent<WorkerEvent>) => {
      if (this.worker !== worker) return;
      if (data.type === 'ready') {
        clearTimeout(this.deadline);
        this.id = 'battle-' + data.format + '-' + Date.now() + (++this.serial);
        this.client.receive('>' + this.id + '\n|init|battle\n|title|Offline · ' + match.opponent.name.replace(/[|\n\r]/g, ''));
        const localRoom = this.client.rooms[this.id];
        if (localRoom) {
          localRoom.connect = () => {
            localRoom.connectMode = null;
            localRoom.connected = true;
          };
          localRoom.connect();
        }
        this.client.focusRoom(this.id);
        this.callbacks.ready();
      }
      if (data.type === 'lines' && this.id) this.client.receive('>' + this.id + '\n' + data.text);
      if (data.type === 'error') this.error(data.message);
      if (data.type === 'result') {
        this.settled = true;
        this.worker?.terminate();
        this.worker = undefined;
        this.callbacks.result(data);
      }
    });
    this.post({type: 'start', match});
  }

  private post(command: WorkerCommand) { this.worker?.postMessage(command); }

  private command(message: string, room: string) {
    const request = this.client.rooms[room]?.request?.rqid;
    if (message.startsWith('/choose ') && request) {
      this.post({type: 'choose', choice: message.slice(8).split('|')[0], request});
    }
    if (message === '/undo' && request) this.post({type: 'undo', request});
    if (message === '/forfeit' || message.startsWith('/noreply /leave ')) this.post({type: 'forfeit'});
  }

  private error(message: string) {
    this.close();
    this.callbacks.error(message);
  }

  close() {
    clearTimeout(this.deadline);
    this.worker?.terminate();
    this.worker = undefined;
    const room = this.id && this.client.rooms[this.id];
    this.settled = true;
    if (room) this.client.removeRoom(room);
    this.id = undefined;
    this.settled = false;
  }
}
