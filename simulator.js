/**
 * Tabletop Pump-Control Simulator State Machine
 * Pure, dependency-free ES module for managing two-channel liquid dispensing.
 */

export const MAX_PER_LIQUID_ML = 50;
export const MIN_TOTAL_ML = 1;
export const MAX_TOTAL_ML = 80;
export const TICK_STEP_ML = 5;

export const STATES = Object.freeze({
  IDLE: 'IDLE',
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  FAULT: 'FAULT',
});

export const CHANNELS = Object.freeze({
  A: 'A',
  B: 'B',
  NONE: 'NONE',
});

export const EVENTS = Object.freeze({
  START_ACCEPTED: 'START_ACCEPTED',
  TRANSFER: 'TRANSFER',
  COMPLETED: 'COMPLETED',
  FAULT: 'FAULT',
  RESET: 'RESET',
  REJECTED: 'REJECTED',
});

function appendLog(logs, entry) {
  return [
    ...logs,
    {
      tick: entry.tick,
      orderId: entry.orderId,
      event: entry.event,
      deliveredA: entry.deliveredA,
      deliveredB: entry.deliveredB,
      reason: entry.reason || '',
    },
  ];
}

/**
 * Creates a fresh initial simulator state for a new session.
 */
export function createInitialState() {
  return {
    state: STATES.IDLE,
    cupPresent: true,
    orderId: '',
    requestedA: 0,
    requestedB: 0,
    deliveredA: 0,
    deliveredB: 0,
    activeChannel: CHANNELS.NONE,
    faultReason: '',
    statusMessage: 'Ready. Enter an order and click Start Order.',
    statusType: 'info', // 'info' | 'success' | 'error' | 'warning'
    tickCount: 0,
    usedIds: [],
    logs: [],
  };
}

/**
 * Determines which channel should be active given requested and delivered amounts.
 * Delivers A before B and skips any zero target.
 */
function computeActiveChannel(requestedA, requestedB, deliveredA, deliveredB) {
  if (deliveredA < requestedA) {
    return CHANNELS.A;
  }
  if (deliveredB < requestedB) {
    return CHANNELS.B;
  }
  return CHANNELS.NONE;
}

/**
 * Validates order inputs:
 * - Non-empty orderId
 * - Whole numbers 0..50 for A and B
 * - Total 1..80 mL
 */
export function validateOrder(orderId, rawA, rawB) {
  const trimmedId = typeof orderId === 'string' ? orderId.trim() : '';
  if (!trimmedId) {
    return { valid: false, reason: 'Order ID is required and cannot be empty.' };
  }

  const amountA = Number(rawA);
  const amountB = Number(rawB);

  if (rawA === '' || rawA === null || rawA === undefined || !Number.isInteger(amountA)) {
    return { valid: false, reason: 'Liquid A must be a whole number (0 to 50 mL).' };
  }
  if (amountA < 0 || amountA > MAX_PER_LIQUID_ML) {
    return {
      valid: false,
      reason: `Liquid A must be between 0 and ${MAX_PER_LIQUID_ML} mL (got ${amountA} mL).`,
    };
  }

  if (rawB === '' || rawB === null || rawB === undefined || !Number.isInteger(amountB)) {
    return { valid: false, reason: 'Liquid B must be a whole number (0 to 50 mL).' };
  }
  if (amountB < 0 || amountB > MAX_PER_LIQUID_ML) {
    return {
      valid: false,
      reason: `Liquid B must be between 0 and ${MAX_PER_LIQUID_ML} mL (got ${amountB} mL).`,
    };
  }

  const total = amountA + amountB;
  if (total < MIN_TOTAL_ML || total > MAX_TOTAL_ML) {
    return {
      valid: false,
      reason: `Total volume must be between ${MIN_TOTAL_ML} and ${MAX_TOTAL_ML} mL (got ${total} mL).`,
    };
  }

  return {
    valid: true,
    reason: '',
    orderId: trimmedId,
    amountA,
    amountB,
  };
}

/**
 * Attempts to start a new order.
 * Rejected orders leave quantities and usedIds completely unchanged.
 */
export function startOrder(currentState, orderId, rawA, rawB) {
  const attemptedId = typeof orderId === 'string' ? orderId.trim() : '';
  const reject = (reason) => ({
    ...currentState,
    statusMessage: reason,
    statusType: 'error',
    logs: appendLog(currentState.logs, {
      tick: currentState.tickCount,
      orderId: attemptedId,
      event: EVENTS.REJECTED,
      deliveredA: currentState.deliveredA,
      deliveredB: currentState.deliveredB,
      reason,
    }),
  });

  if (!currentState.cupPresent) {
    return reject('Cannot start: cup is not present.');
  }

  if (currentState.state === STATES.RUNNING) {
    return reject('Cannot start: a run is already active.');
  }

  if (currentState.state === STATES.FAULT) {
    return reject('Cannot start: clear the active fault with Reset first.');
  }

  const validation = validateOrder(orderId, rawA, rawB);
  if (!validation.valid) {
    return reject(`Order rejected: ${validation.reason}`);
  }

  if (currentState.usedIds.includes(validation.orderId)) {
    return reject(
      `Order rejected: Order ID "${validation.orderId}" has already been used in this session.`
    );
  }

  const nextActive = computeActiveChannel(validation.amountA, validation.amountB, 0, 0);

  return {
    ...currentState,
    state: STATES.RUNNING,
    orderId: validation.orderId,
    requestedA: validation.amountA,
    requestedB: validation.amountB,
    deliveredA: 0,
    deliveredB: 0,
    activeChannel: nextActive,
    faultReason: '',
    tickCount: 0,
    usedIds: [...currentState.usedIds, validation.orderId],
    logs: appendLog(currentState.logs, {
      tick: 0,
      orderId: validation.orderId,
      event: EVENTS.START_ACCEPTED,
      deliveredA: 0,
      deliveredB: 0,
      reason: `Requested A=${validation.amountA} mL, B=${validation.amountB} mL`,
    }),
    statusMessage: `Order "${validation.orderId}" started. Pump ${nextActive} is active.`,
    statusType: 'info',
  };
}

/**
 * Advances the simulation by one manual tick (up to 5 mL from a single active channel).
 * B starts transferring on the tick after A finishes.
 */
export function tick(currentState) {
  if (currentState.state !== STATES.RUNNING) {
    return {
      ...currentState,
      statusMessage:
        currentState.state === STATES.COMPLETED
          ? 'Run already completed. Totals unchanged.'
          : currentState.state === STATES.FAULT
            ? 'Cannot tick while in Fault state. Reset with cup present first.'
            : 'No active run. Start an order first.',
      statusType: currentState.state === STATES.COMPLETED ? 'info' : 'warning',
    };
  }

  let { deliveredA, deliveredB } = currentState;
  const { requestedA, requestedB } = currentState;
  let transferredChannel = CHANNELS.NONE;
  let transferredAmount = 0;

  if (deliveredA < requestedA) {
    transferredChannel = CHANNELS.A;
    transferredAmount = Math.min(TICK_STEP_ML, requestedA - deliveredA);
    deliveredA += transferredAmount;
  } else if (deliveredB < requestedB) {
    transferredChannel = CHANNELS.B;
    transferredAmount = Math.min(TICK_STEP_ML, requestedB - deliveredB);
    deliveredB += transferredAmount;
  }

  const nextTickCount = currentState.tickCount + 1;
  const isCompleted = deliveredA === requestedA && deliveredB === requestedB;

  let nextLogs = appendLog(currentState.logs, {
    tick: nextTickCount,
    orderId: currentState.orderId,
    event: EVENTS.TRANSFER,
    deliveredA,
    deliveredB,
    reason: `Pump ${transferredChannel} +${transferredAmount} mL`,
  });

  if (isCompleted) {
    nextLogs = appendLog(nextLogs, {
      tick: nextTickCount,
      orderId: currentState.orderId,
      event: EVENTS.COMPLETED,
      deliveredA,
      deliveredB,
      reason: 'Order completed',
    });

    return {
      ...currentState,
      state: STATES.COMPLETED,
      deliveredA,
      deliveredB,
      activeChannel: CHANNELS.NONE,
      tickCount: nextTickCount,
      logs: nextLogs,
      statusMessage: `Tick ${nextTickCount}: dispensed ${transferredAmount} mL from Pump ${transferredChannel}. Order "${currentState.orderId}" completed! Both pumps off.`,
      statusType: 'success',
    };
  }

  const nextActive = computeActiveChannel(requestedA, requestedB, deliveredA, deliveredB);

  return {
    ...currentState,
    deliveredA,
    deliveredB,
    activeChannel: nextActive,
    tickCount: nextTickCount,
    logs: nextLogs,
    statusMessage: `Tick ${nextTickCount}: dispensed ${transferredAmount} mL from Pump ${transferredChannel}. Next active: Pump ${nextActive}.`,
    statusType: 'info',
  };
}

/**
 * Removes the cup. During an active run, turns both pumps off and enters FAULT,
 * preserving delivered amounts.
 */
export function removeCup(currentState) {
  if (!currentState.cupPresent) {
    return currentState;
  }

  if (currentState.state === STATES.RUNNING) {
    const faultReason = 'Cup removed during active run.';
    return {
      ...currentState,
      cupPresent: false,
      state: STATES.FAULT,
      activeChannel: CHANNELS.NONE,
      faultReason,
      logs: appendLog(currentState.logs, {
        tick: currentState.tickCount,
        orderId: currentState.orderId,
        event: EVENTS.FAULT,
        deliveredA: currentState.deliveredA,
        deliveredB: currentState.deliveredB,
        reason: faultReason,
      }),
      statusMessage: 'FAULT: Cup removed during active run. Both pumps turned off.',
      statusType: 'error',
    };
  }

  return {
    ...currentState,
    cupPresent: false,
    statusMessage: 'Cup removed. Place the cup back before starting or resetting.',
    statusType: 'warning',
  };
}

/**
 * Replaces the cup. Leaves any existing FAULT in place until Reset.
 */
export function replaceCup(currentState) {
  if (currentState.cupPresent) {
    return currentState;
  }

  if (currentState.state === STATES.FAULT) {
    return {
      ...currentState,
      cupPresent: true,
      statusMessage: 'Cup replaced, but fault remains active. Click Reset to clear the fault.',
      statusType: 'warning',
    };
  }

  return {
    ...currentState,
    cupPresent: true,
    statusMessage: 'Cup replaced and ready.',
    statusType: 'info',
  };
}

/**
 * Resets the device when the cup is present, clearing any fault and allowing a new order.
 * Preserves usedIds for the current session.
 */
export function reset(currentState) {
  if (!currentState.cupPresent) {
    return {
      ...currentState,
      statusMessage: 'Cannot reset: place the cup on the device first.',
      statusType: 'error',
    };
  }

  return {
    ...currentState,
    state: STATES.IDLE,
    orderId: '',
    requestedA: 0,
    requestedB: 0,
    deliveredA: 0,
    deliveredB: 0,
    activeChannel: CHANNELS.NONE,
    faultReason: '',
    tickCount: 0,
    logs: appendLog(currentState.logs, {
      tick: 0,
      orderId: currentState.orderId,
      event: EVENTS.RESET,
      deliveredA: 0,
      deliveredB: 0,
      reason: 'Device reset',
    }),
    statusMessage: 'Device reset. Ready for a new order.',
    statusType: 'info',
  };
}
