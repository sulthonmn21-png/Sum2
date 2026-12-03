import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_FORM_SUMMARY_CSV } from '../data/seedCsv';
import { exportRtSummaryCsv, parseRtSummaryCsv } from './csvParser';
import {
  calculateRtSummary,
  deriveOriginalRemark,
  suggestNextJointLabel,
  suggestNextJointNo,
} from './rtCalculations';

test('parses all 46 rows and project metadata from PT INTERGY INDONESIA CSV', () => {
  const dataset = parseRtSummaryCsv(SEED_FORM_SUMMARY_CSV);
  assert.equal(dataset.metadata.company, 'PT INTERGY INDONESIA');
  assert.equal(dataset.metadata.client, 'ESDM');
  assert.equal(dataset.metadata.project, 'JARGAS DEMAK');
  assert.equal(dataset.metadata.periode, 'April 2026');
  assert.equal(dataset.metadata.contractor, 'NOOREL IDEA');
  assert.equal(dataset.metadata.accCriteria, 'API 1104-ASME VIII');
  assert.equal(dataset.records.length, 46);
  assert.equal(dataset.records[0].jointNumber, 'J. 07');
  assert.equal(dataset.records[0].film4x10.origAcc, 3);
  assert.equal(dataset.records[43].date, 'Sabtu, Juni 06, 2026');
  assert.equal(dataset.records[45].jointNumber, 'J. 37');
});

test('computes Kesimpulan Data and Rekap Film accurately without #ERROR!', () => {
  const dataset = parseRtSummaryCsv(SEED_FORM_SUMMARY_CSV);
  const summary = calculateRtSummary(dataset.records);

  assert.equal(summary.original.total, 46);
  assert.equal(summary.original.accepted, 37);
  assert.equal(summary.original.repair, 9);
  assert.equal(summary.original.reshoot, 0);
  assert.equal(Number(summary.original.rateAcc.toFixed(1)), 80.4);

  assert.equal(summary.filmRecap.original4x10, 138);
  assert.equal(summary.filmRecap.original4x15, 0);
  assert.equal(summary.filmRecap.originalTotal, 138);
  assert.equal(summary.filmRecap.afterRepTotal, 0);
  assert.equal(summary.filmRecap.grandTotal, 138);
});

test('updates After Rep 1 and All Accepted when repair joint passes re-test', () => {
  const dataset = parseRtSummaryCsv(SEED_FORM_SUMMARY_CSV);
  const repIndex = dataset.records.findIndex((r) => r.jointNumber === 'J. 14' && r.lineNo === 'PIPELINE');
  assert.notEqual(repIndex, -1);

  dataset.records[repIndex] = {
    ...dataset.records[repIndex],
    film4x10: {
      ...dataset.records[repIndex].film4x10,
      film2Acc: 1,
    },
    remarksAfterRepR1: 'ACC',
  };

  const summary = calculateRtSummary(dataset.records);
  assert.equal(summary.afterRep1.total, 1);
  assert.equal(summary.afterRep1.accepted, 1);
  assert.equal(summary.allAccepted, 38);
  assert.equal(summary.remainingRepair, 8);
  assert.equal(summary.filmRecap.afterRep4x10, 1);
  assert.equal(summary.filmRecap.grandTotal, 139);
});

test('round-trips CSV export and re-import cleanly', () => {
  const dataset = parseRtSummaryCsv(SEED_FORM_SUMMARY_CSV);
  const exported = exportRtSummaryCsv(dataset);
  assert.equal(exported.includes('#ERROR!'), false);

  const reparsed = parseRtSummaryCsv(exported);
  assert.equal(reparsed.records.length, dataset.records.length);
  assert.equal(reparsed.metadata.project, 'JARGAS DEMAK');
  assert.equal(reparsed.records[7].remarksOriginal, 'REP');
});

test('derives remarks and next joint numbers correctly', () => {
  assert.equal(
    deriveOriginalRemark(
      { origAcc: 2, origRep: 1, origRsc: 0, film2Acc: 0, film2Rep: 0, filmNAcc: 0, filmNRep: 0 },
      { origAcc: 0, origRep: 0, origRsc: 0, film2Acc: 0, film2Rep: 0, filmNAcc: 0, filmNRep: 0 }
    ),
    'REP'
  );
  assert.equal(suggestNextJointNo([{ no: '09' } as never, { no: '46' } as never]), '47');
  assert.equal(suggestNextJointLabel('J. 37'), 'J. 38');
});
