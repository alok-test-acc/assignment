import {
  removeCup,
  replaceCup,
  reset,
  startOrder,
  tick,
} from './simulator.js';
import { dom } from './js/dom.js';
import { initTheme } from './js/theme.js';
import { loadState, saveState } from './js/storage.js';
import { render } from './js/render.js';
import { downloadCsv } from './js/csv.js';

initTheme(dom.btnTheme);

function updateHeaderScroll() {
  dom.siteHeader.classList.toggle('scrolled', window.scrollY > 0);
}
updateHeaderScroll();
window.addEventListener('scroll', updateHeaderScroll, { passive: true });

let simState = loadState();

function updateState(nextState) {
  simState = nextState;
  saveState(simState);
  render(simState);
}

dom.orderForm.addEventListener('submit', (event) => {
  event.preventDefault();
  updateState(
    startOrder(
      simState,
      dom.inputOrderId.value,
      dom.inputAmountA.value,
      dom.inputAmountB.value
    )
  );
});

dom.btnTick.addEventListener('click', () => {
  updateState(tick(simState));
});

dom.btnCup.addEventListener('click', () => {
  updateState(simState.cupPresent ? removeCup(simState) : replaceCup(simState));
});

dom.btnReset.addEventListener('click', () => {
  updateState(reset(simState));
});

dom.btnExportCsv.addEventListener('click', () => {
  downloadCsv(simState.logs, 'pump-simulator-log.csv');
});

render(simState);
