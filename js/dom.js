const byId = (id) => document.getElementById(id);

export const dom = {
  orderForm: byId('order-form'),
  inputOrderId: byId('order-id'),
  inputAmountA: byId('amount-a'),
  inputAmountB: byId('amount-b'),

  btnStart: byId('btn-start'),
  btnTick: byId('btn-tick'),
  btnCup: byId('btn-cup'),
  btnReset: byId('btn-reset'),
  btnExportCsv: byId('btn-export-csv'),
  btnTheme: byId('btn-theme'),

  siteHeader: byId('site-header'),
  statusBanner: byId('status-banner'),
  displayState: byId('display-state'),
  displayChannel: byId('display-channel'),
  displayCup: byId('display-cup'),
  displayOrder: byId('display-order'),

  faultBox: byId('fault-box'),
  displayFault: byId('display-fault'),

  pumpACard: byId('pump-a-card'),
  pumpAStatus: byId('pump-a-status'),
  pumpBCard: byId('pump-b-card'),
  pumpBStatus: byId('pump-b-status'),

  visualCup: byId('visual-cup'),
  cupFillA: byId('cup-fill-a'),
  cupFillB: byId('cup-fill-b'),

  deliveredA: byId('delivered-a'),
  requestedA: byId('requested-a'),
  progressA: byId('progress-a'),

  deliveredB: byId('delivered-b'),
  requestedB: byId('requested-b'),
  progressB: byId('progress-b'),

  deliveredTotal: byId('delivered-total'),
  requestedTotal: byId('requested-total'),

  usedIdsCount: byId('used-ids-count'),
  usedIdsList: byId('used-ids-list'),

  logCount: byId('log-count'),
  logTableWrap: byId('log-table-wrap'),
  logTableBody: byId('log-table-body'),
};
