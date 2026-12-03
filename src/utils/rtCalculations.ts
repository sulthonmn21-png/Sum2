import type {
  FilmCounts,
  FilmRecapSummary,
  ProgressStageSummary,
  RtAnalyticsSummary,
  RtJointRecord,
  RtRemarkStatus,
  WelderSummary,
} from '../types/rt';

export function emptyFilmCounts(): FilmCounts {
  return {
    origAcc: 0,
    origRep: 0,
    origRsc: 0,
    film2Acc: 0,
    film2Rep: 0,
    filmNAcc: 0,
    filmNRep: 0,
  };
}

export function normalizeRemarkStatus(value: string | undefined | null): RtRemarkStatus {
  const cleaned = (value ?? '').trim().toUpperCase();
  if (cleaned === 'ACC' || cleaned === 'ACCEPT' || cleaned === 'ACCEPTED') return 'ACC';
  if (cleaned === 'REP' || cleaned === 'REPAIR') return 'REP';
  if (cleaned === 'RSC' || cleaned === 'RESHOOT') return 'RSC';
  return '';
}

export function deriveOriginalRemark(
  film4x10: FilmCounts,
  film4x15: FilmCounts,
  explicitRemark?: RtRemarkStatus
): RtRemarkStatus {
  const totalRep = film4x10.origRep + film4x15.origRep;
  const totalRsc = film4x10.origRsc + film4x15.origRsc;
  const totalAcc = film4x10.origAcc + film4x15.origAcc;

  if (totalRsc > 0) return 'RSC';
  if (totalRep > 0) return 'REP';
  if (totalAcc > 0) return 'ACC';
  return explicitRemark ?? '';
}

export function deriveAfterRepRemark(
  film4x10: FilmCounts,
  film4x15: FilmCounts,
  stage: 'r1' | 'rn',
  explicitRemark?: RtRemarkStatus
): RtRemarkStatus {
  if (explicitRemark) return explicitRemark;
  const acc = stage === 'r1' ? film4x10.film2Acc + film4x15.film2Acc : film4x10.filmNAcc + film4x15.filmNAcc;
  const rep = stage === 'r1' ? film4x10.film2Rep + film4x15.film2Rep : film4x10.filmNRep + film4x15.filmNRep;
  if (rep > 0) return 'REP';
  if (acc > 0) return 'ACC';
  return '';
}

export function getEffectiveJointStatus(record: RtJointRecord): RtRemarkStatus {
  if (record.remarksAfterRepRn) return record.remarksAfterRepRn;
  if (record.remarksAfterRepR1) return record.remarksAfterRepR1;
  return record.remarksOriginal;
}

export function sumRecordOriginalFilms(film: FilmCounts): number {
  return film.origAcc + film.origRep + film.origRsc;
}

export function sumRecordAfterRepFilms(film: FilmCounts): number {
  return film.film2Acc + film.film2Rep + film.filmNAcc + film.filmNRep;
}

function calcStageSummary(statuses: RtRemarkStatus[]): ProgressStageSummary {
  const valid = statuses.filter((s) => s !== '');
  const total = valid.length;
  const accepted = valid.filter((s) => s === 'ACC').length;
  const repair = valid.filter((s) => s === 'REP').length;
  const reshoot = valid.filter((s) => s === 'RSC').length;
  const rateAcc = total > 0 ? (accepted / total) * 100 : 0;
  return { total, accepted, repair, reshoot, rateAcc };
}

export function calculateRtSummary(records: RtJointRecord[]): RtAnalyticsSummary {
  const origStatuses = records.map((r) => r.remarksOriginal || deriveOriginalRemark(r.film4x10, r.film4x15));
  const r1Statuses = records
    .map((r) => deriveAfterRepRemark(r.film4x10, r.film4x15, 'r1', r.remarksAfterRepR1))
    .filter((s) => s !== '');
  const rnStatuses = records
    .map((r) => deriveAfterRepRemark(r.film4x10, r.film4x15, 'rn', r.remarksAfterRepRn))
    .filter((s) => s !== '');

  const original = calcStageSummary(origStatuses);
  const afterRep1 = calcStageSummary(r1Statuses);
  const afterRepN = calcStageSummary(rnStatuses);

  let allAccepted = 0;
  let remainingRepair = 0;
  let remainingReshoot = 0;

  for (const r of records) {
    const effective = getEffectiveJointStatus(r);
    if (effective === 'ACC') allAccepted += 1;
    else if (effective === 'REP') remainingRepair += 1;
    else if (effective === 'RSC') remainingReshoot += 1;
  }

  const totalJoints = records.length;
  const overallRateAcc = totalJoints > 0 ? (allAccepted / totalJoints) * 100 : 0;

  let original4x10 = 0;
  let original4x15 = 0;
  let afterRep4x10 = 0;
  let afterRep4x15 = 0;

  const welderMap = new Map<string, WelderSummary>();

  for (const r of records) {
    const o10 = sumRecordOriginalFilms(r.film4x10);
    const o15 = sumRecordOriginalFilms(r.film4x15);
    const a10 = sumRecordAfterRepFilms(r.film4x10);
    const a15 = sumRecordAfterRepFilms(r.film4x15);

    original4x10 += o10;
    original4x15 += o15;
    afterRep4x10 += a10;
    afterRep4x15 += a15;

    const stamp = r.welderStamp.trim() || 'Unassigned';
    const current = welderMap.get(stamp) ?? {
      welderStamp: stamp,
      totalJoints: 0,
      origAcc: 0,
      origRep: 0,
      origRsc: 0,
      finalAcc: 0,
      pendingRepair: 0,
      origPassRate: 0,
      finalPassRate: 0,
      totalFilms: 0,
    };

    current.totalJoints += 1;
    if (r.remarksOriginal === 'ACC') current.origAcc += 1;
    if (r.remarksOriginal === 'REP') current.origRep += 1;
    if (r.remarksOriginal === 'RSC') current.origRsc += 1;

    const effective = getEffectiveJointStatus(r);
    if (effective === 'ACC') current.finalAcc += 1;
    if (effective === 'REP' || effective === 'RSC') current.pendingRepair += 1;

    current.totalFilms += o10 + o15 + a10 + a15;
    welderMap.set(stamp, current);
  }

  const byWelder = Array.from(welderMap.values())
    .map((w) => ({
      ...w,
      origPassRate: w.totalJoints > 0 ? (w.origAcc / w.totalJoints) * 100 : 0,
      finalPassRate: w.totalJoints > 0 ? (w.finalAcc / w.totalJoints) * 100 : 0,
    }))
    .sort((a, b) => a.welderStamp.localeCompare(b.welderStamp));

  const filmRecap: FilmRecapSummary = {
    original4x10,
    original4x15,
    originalTotal: original4x10 + original4x15,
    afterRep4x10,
    afterRep4x15,
    afterRepTotal: afterRep4x10 + afterRep4x15,
    total4x10: original4x10 + afterRep4x10,
    total4x15: original4x15 + afterRep4x15,
    grandTotal: original4x10 + original4x15 + afterRep4x10 + afterRep4x15,
  };

  return {
    original,
    afterRep1,
    afterRepN,
    allAccepted,
    remainingRepair,
    remainingReshoot,
    overallRateAcc,
    filmRecap,
    byWelder,
  };
}

export function suggestNextJointNo(records: RtJointRecord[]): string {
  let maxNo = 0;
  for (const r of records) {
    const parsed = Number.parseInt(r.no, 10);
    if (!Number.isNaN(parsed) && parsed > maxNo) {
      maxNo = parsed;
    }
  }
  return String(maxNo + 1).padStart(2, '0');
}

export function suggestNextJointLabel(lastJoint: string): string {
  const match = lastJoint.trim().match(/^(.*?)(\d+)(\s*)$/);
  if (!match) return '';
  const prefix = match[1];
  const num = Number.parseInt(match[2], 10);
  const width = match[2].length;
  return `${prefix}${String(num + 1).padStart(width, '0')}`;
}
