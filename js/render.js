import { CHANNELS, MAX_TOTAL_ML, STATES } from '../simulator.js';
import { dom } from './dom.js';

const CHANNEL_LABELS = {
  [CHANNELS.A]: 'Pump A',
  [CHANNELS.B]: 'Pump B',
  [CHANNELS.NONE]: 'None (Both off)',
};

export function render(state) {
  dom.displayState.textContent = state.state;
  dom.displayState.className = `state-badge state-${state.state.toLowerCase()}`;

  dom.displayChannel.textContent = CHANNEL_LABELS[state.activeChannel];

  dom.displayCup.textContent = state.cupPresent ? 'Present' : 'Removed';
  dom.displayCup.className = `stat-value ${state.cupPresent ? 'cup-present' : 'cup-absent'}`;
  dom.visualCup.classList.toggle('removed', !state.cupPresent);

  dom.displayOrder.textContent = state.orderId ? `${state.orderId} (Tick ${state.tickCount})` : 'None';

  dom.faultBox.classList.toggle('hidden', !state.faultReason);
  dom.displayFault.textContent = state.faultReason;

  const pumpAActive = state.state === STATES.RUNNING && state.activeChannel === CHANNELS.A;
  const pumpBActive = state.state === STATES.RUNNING && state.activeChannel === CHANNELS.B;

  dom.pumpACard.classList.toggle('active', pumpAActive);
  dom.pumpAStatus.textContent = pumpAActive ? 'ON' : 'OFF';

  dom.pumpBCard.classList.toggle('active', pumpBActive);
  dom.pumpBStatus.textContent = pumpBActive ? 'ON' : 'OFF';

  const fillAPct = Math.min(100, (state.deliveredA / MAX_TOTAL_ML) * 100);
  const fillBPct = Math.min(100 - fillAPct, (state.deliveredB / MAX_TOTAL_ML) * 100);
  dom.cupFillA.style.height = `${fillAPct}%`;
  dom.cupFillB.style.height = `${fillBPct}%`;

  dom.deliveredA.textContent = String(state.deliveredA);
  dom.requestedA.textContent = String(state.requestedA);
  dom.progressA.style.width =
    state.requestedA > 0 ? `${(state.deliveredA / state.requestedA) * 100}%` : '0%';

  dom.deliveredB.textContent = String(state.deliveredB);
  dom.requestedB.textContent = String(state.requestedB);
  dom.progressB.style.width =
    state.requestedB > 0 ? `${(state.deliveredB / state.requestedB) * 100}%` : '0%';

  dom.deliveredTotal.textContent = String(state.deliveredA + state.deliveredB);
  dom.requestedTotal.textContent = String(state.requestedA + state.requestedB);

  dom.usedIdsCount.textContent = String(state.usedIds.length);
  dom.usedIdsList.textContent = state.usedIds.length > 0 ? state.usedIds.join(', ') : 'None';

  dom.statusBanner.textContent = state.statusMessage;
  dom.statusBanner.className = `status-banner status-${state.statusType}`;

  dom.btnStart.disabled =
    !state.cupPresent || state.state === STATES.RUNNING || state.state === STATES.FAULT;
  dom.btnTick.disabled = state.state !== STATES.RUNNING;
  dom.btnReset.disabled = !state.cupPresent || state.state === STATES.IDLE;
  dom.btnCup.textContent = state.cupPresent ? 'Remove cup' : 'Replace cup';

  dom.logCount.textContent = String(state.logs.length);
  dom.btnExportCsv.disabled = state.logs.length === 0;
  renderLogs(state.logs);
}

function renderLogs(logs) {
  dom.logTableBody.textContent = '';

  if (logs.length === 0) {
    const emptyRow = document.createElement('tr');
    emptyRow.className = 'log-empty-row';
    const td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = 'No events recorded yet.';
    emptyRow.appendChild(td);
    dom.logTableBody.appendChild(emptyRow);
    return;
  }

  for (const entry of logs) {
    const tr = document.createElement('tr');

    const tdTick = document.createElement('td');
    tdTick.textContent = String(entry.tick);

    const tdOrder = document.createElement('td');
    tdOrder.textContent = entry.orderId || 'None';

    const tdEvent = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `event-badge event-${entry.event.toLowerCase()}`;
    badge.textContent = entry.event;
    tdEvent.appendChild(badge);

    const tdA = document.createElement('td');
    tdA.textContent = String(entry.deliveredA);

    const tdB = document.createElement('td');
    tdB.textContent = String(entry.deliveredB);

    const tdReason = document.createElement('td');
    tdReason.textContent = entry.reason || 'None';

    tr.append(tdTick, tdOrder, tdEvent, tdA, tdB, tdReason);
    dom.logTableBody.appendChild(tr);
  }

  dom.logTableWrap.scrollTop = dom.logTableWrap.scrollHeight;
}
