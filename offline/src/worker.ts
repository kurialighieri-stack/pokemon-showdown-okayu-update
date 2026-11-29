import {LocalBattle} from './session.ts';
import type {WorkerCommand, WorkerEvent} from './protocol.ts';

const battle = new LocalBattle((event: WorkerEvent) => postMessage(event));
self.onmessage = ({data}: MessageEvent<WorkerCommand>) => {
  try {
    if (data.type === 'start') void battle.start(data.match).catch(error => battle.fail(error));
    else battle.command(data);
  } catch (error) {
    battle.fail(error);
  }
};
