// The Apps Script build of the adapter (server/adapter.js) over a stub sheet.
// The one thing the fake adapter cannot show: what a rewrite leaves behind when
// Google's write call fails halfway.
const test = require('node:test');
const assert = require('node:assert/strict');
const { appsScriptAdapter_ } = require('../server/adapter.js');

// A sheet as a grid of cells. `failNextWrite` makes the next setValues throw
// before it writes, as a Sheets service error does.
function stubSheet(values) {
  const width = values[0].length;
  const cells = values.map((r) => r.slice());
  const s = { failNextWrite: false };
  const filled = () => cells.reduce((last, r, i) => (r.some((v) => v !== '') ? i + 1 : last), 0);
  s.sheet = {
    getLastRow: filled,
    getLastColumn: () => width,
    getMaxRows: () => cells.length,
    insertRowsAfter: (after, count) => { for (let i = 0; i < count; i++) cells.push(Array(width).fill('')); },
    getRange: (row, col, rows, cols) => ({
      getValues: () => cells.slice(row - 1, row - 1 + rows).map((r) => r.slice(col - 1, col - 1 + cols)),
      clearContent: () => { for (let i = 0; i < rows; i++) cells[row - 1 + i].fill('', col - 1, col - 1 + cols); },
      setNumberFormat: () => {},
      setValues: (block) => {
        if (s.failNextWrite) { s.failNextWrite = false; throw new Error('Service Spreadsheets failed'); }
        block.forEach((r, i) => cells[row - 1 + i].splice(col - 1, cols, ...r));
      },
    }),
  };
  return s;
}

function adapterOver(stub) {
  globalThis.SpreadsheetApp = { getActiveSpreadsheet: () => ({ getSheetByName: () => stub.sheet }) };
  globalThis.LockService = { getScriptLock: () => ({}) };
  return appsScriptAdapter_();
}

const HEADERS = ['question_id', 'note'];
const OLD = [{ question_id: 'q_1', note: 'mine' }, { question_id: 'q_2', note: '' }];

function stateTab() {
  return stubSheet([HEADERS, ...OLD.map((o) => HEADERS.map((h) => o[h]))]);
}

test('a rewrite leaves exactly the new rows, also when they are fewer or more than before', () => {
  for (const rows of [[{ question_id: 'q_9', note: 'new' }], [...OLD, { question_id: 'q_3', note: 'c' }], []]) {
    const adapter = adapterOver(stateTab());
    adapter.tabs.rewrite('QuestionState', rows);
    assert.deepEqual(adapter.tabs.read('QuestionState').rows, rows);
  }
});

test('a rewrite whose write call fails keeps the rows that were there', () => {
  const stub = stateTab();
  const adapter = adapterOver(stub);
  stub.failNextWrite = true;
  assert.throws(() => adapter.tabs.rewrite('QuestionState', [{ question_id: 'q_1', note: 'edited' }, OLD[1]]));
  assert.deepEqual(adapter.tabs.read('QuestionState').rows, OLD);
});
