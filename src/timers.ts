import { downtimer, Downtimer, TimerId } from 'downtimer';

const timers: Downtimer = downtimer();

const pendingCountdownTimers: Map<number, TimerId> = new Map<number, TimerId>(); // maps gameId to timerId
const pendingQuestionTimers: Map<number, TimerId> = new Map<number, TimerId>(); // maps gameId to timerId

function getTimers(): Downtimer {
  return timers;
}

function getPendingCountdownTimers(): Map<number, TimerId> {
  return pendingCountdownTimers;
}

function getPendingQuestionTimers(): Map<number, TimerId> {
  return pendingQuestionTimers;
}

export { getTimers, getPendingCountdownTimers, getPendingQuestionTimers };
