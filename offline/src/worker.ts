import {LocalBattle} from './session.ts';
import {validateSavedTeam} from './rules.ts';
import type {ValidationCommand, ValidationEvent, WorkerCommand, WorkerEvent} from './protocol.ts';

const battle = new LocalBattle((event: WorkerEvent) => postMessage(event));
self.onmessage = ({data}: MessageEvent<WorkerCommand | ValidationCommand>) => {
  if (data.type === 'validate') {
    let result: ValidationEvent;
    try { result = {issues: validateSavedTeam(data.packed, data.game, data.ruleset)}; }
    catch (error) { result = {error: error instanceof Error ? error.message : String(error)}; }
    postMessage(result);
    return;
  }
  try {
    if (data.type === 'start') void battle.start(data.match).catch(error => battle.fail(error));
    else battle.command(data);
  } catch (error) {
    battle.fail(error);
  }
};
