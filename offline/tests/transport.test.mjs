import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RoomTransport} from '../src/transport.ts';

test('a local battle never joins the server when its room opens or reconnects', t => {
  let worker;
  t.mock.method(globalThis, 'setTimeout', () => undefined);
  const restoreWorker = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  globalThis.Worker = class extends EventTarget {
    constructor() { super(); worker = this; }
    commands = [];
    postMessage(command) { this.commands.push(command); }
    terminate() {}
    receive(data) { this.dispatchEvent(new MessageEvent('message', {data})); }
  };
  t.after(() => {
    if (restoreWorker) Object.defineProperty(globalThis, 'Worker', restoreWorker);
    else delete globalThis.Worker;
  });

  const server = [];
  const client = {
    rooms: {},
    send(message, room) { server.push([message, room]); },
    receive(message) {
      const id = message.slice(1, message.indexOf('\n'));
      this.send('/join ' + id);
      this.rooms[id] = {id, connect() { client.send('/join ' + id); }};
    },
    focusRoom() {},
    removeRoom(room) { delete this.rooms[room.id]; },
  };
  const transport = new RoomTransport(client, new URL('file:///worker.js'), {
    ready() {}, error: assert.fail, result() {},
  });
  transport.start({opponent: {name: 'CPU'}});
  worker.receive({type: 'ready', format: 'gen9randomdoublesbattle'});

  const room = client.rooms[transport.id];
  room.connectMode = 'pending-reconnect';
  room.connected = false;
  room.connect();
  client.send('/join ' + room.id);
  assert.equal(room.connectMode, null);
  assert.equal(room.connected, true);
  assert.deepEqual(server, []);

  client.send('/join battle-gen9ou-123');
  assert.deepEqual(server, [['/join battle-gen9ou-123', undefined]]);
  room.request = {rqid: 2};
  client.send('/choose move 1, move 1', room.id);
  assert.deepEqual(worker.commands.at(-1), {type: 'choose', request: 2, choice: 'move 1, move 1'});
  transport.close();
});
