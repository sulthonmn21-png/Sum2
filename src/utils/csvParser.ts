import type { FilmCounts, RtDataset, RtJointRecord, RtProjectMetadata } from '../types/rt';
import { calculateRtSummary, deriveOriginalRemark, normalizeRemarkStatus } from './rtCalculations';

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function toInt(val: string | undefined): number {
  if (!val) return 0;
  const n = Number.parseInt(val.trim(), 10);
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

function escapeCsvCell(val: string | number): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function parseRtSummaryCsv(csvText: string): RtDataset {
  const rawLines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);

  const rows = rawLines.map(parseCsvLine);

  const metadata: RtProjectMetadata = {
    company: 'PT INTERGY INDONESIA',
    title: 'SUMMARY RADIOGRAPHY TEST',
    client: '',
    project: '',
    periode: '',
    contractor: '',
    accCriteria: '',
  };

  let headerEndIndex = -1;

  for (let i = 0; i < Math.min(rows.length, 15); i += 1) {
    const r = rows[i];
    const col0 = (r[0] ?? '').toLowerCase();
    const col2 = (r[2] ?? '').trim();

    if (i <= 3 && col2 && !col0) {
      if (col2.toUpperCase().includes('SUMMARY')) {
        metadata.title = col2;
      } else if (col2.length > 2) {
        metadata.company = col2;
      }
    }
    if (col0.startsWith('client')) {
      metadata.client = col2;
    }
    if (col0.startsWith('project')) {
      metadata.project = col2;
      if ((r[5] ?? '').toLowerCase().includes('periode')) {
        metadata.periode = (r[6] ?? '').trim();
      }
    }
    if (col0.startsWith('contractor')) {
      metadata.contractor = col2;
      if ((r[5] ?? '').toLowerCase().includes('criteria')) {
        metadata.accCriteria = (r[6] ?? '').trim();
      }
    }
    if ((r[4] ?? '').toLowerCase().includes('dia') || (r[8] ?? '').toLowerCase() === 'acc') {
      headerEndIndex = i;
    }
  }

  // Fallback if standard CSV without merged preamble
  if (headerEndIndex === -1) {
    const idx = rows.findIndex((r) => (r[0] ?? '').toLowerCase() === 'no' || /^\d+$/.test((r[0] ?? '').trim()));
    headerEndIndex = idx >= 0 ? (rows[idx][0].toLowerCase() === 'no' ? idx : idx - 1) : 0;
  }

  const records: RtJointRecord[] = [];

  for (let i = headerEndIndex + 1; i < rows.length; i += 1) {
    const r = rows[i];
    const firstCol = (r[0] ?? '').trim();
    if (!firstCol) continue;
    if (firstCol.toUpperCase().startsWith('KESIMPULAN')) break;
    if (/^(original|after rep|all accepted)/i.test(firstCol)) break;

    // Must look like a joint row (has report number or joint or numeric No)
    if (!/^\d+$/.test(firstCol) && !(r[2] ?? '').trim() && !(r[6] ?? '').trim()) {
      continue;
    }

    const film4x10: FilmCounts = {
      origAcc: toInt(r[8]),
      origRep: toInt(r[9]),
      origRsc: toInt(r[10]),
      film2Acc: toInt(r[11]),
      film2Rep: toInt(r[12]),
      filmNAcc: toInt(r[13]),
      filmNRep: toInt(r[14]),
    };

    const film4x15: FilmCounts = {
      origAcc: toInt(r[15]),
      origRep: toInt(r[16]),
      origRsc: toInt(r[17]),
      film2Acc: toInt(r[18]),
      film2Rep: toInt(r[19]),
      filmNAcc: toInt(r[20]),
      filmNRep: toInt(r[21]),
    };

    const explicitOrig = normalizeRemarkStatus(r[22]);
    const remarksOriginal = explicitOrig || deriveOriginalRemark(film4x10, film4x15);

    records.push({
      id: `rt-${firstCol}-${i}-${(r[6] ?? '').replace(/\s+/g, '')}`,
      no: firstCol.padStart(2, '0'),
      date: r[1] ?? '',
      reportNumber: r[2] ?? '',
      lineNo: r[3] ?? '',
      diameterInch: r[4] ?? '',
      idNoKp: r[5] ?? '',
      jointNumber: r[6] ?? '',
      welderStamp: r[7] ?? '',
      film4x10,
      film4x15,
      remarksOriginal,
      remarksAfterRepR1: normalizeRemarkStatus(r[23]),
      remarksAfterRepRn: normalizeRemarkStatus(r[24]),
      driveUrl: (r[25] ?? '').trim(),
    });
  }

  return {
    metadata,
    records,
    updatedAt: new Date().toISOString(),
  };
}

export function exportRtSummaryCsv(dataset: RtDataset): string {
  const { metadata, records } = dataset;
  const summary = calculateRtSummary(records);
  const lines: string[] = [];

  const padRow = (cells: Array<string | number>, width = 26): string => {
    const arr = [...cells];
    while (arr.length < width) arr.push('');
    return arr.map(escapeCsvCell).join(',');
  };

  lines.push(padRow([]));
  lines.push(padRow(['', '', metadata.company]));
  lines.push(padRow(['', '', metadata.title]));
  lines.push(padRow([]));
  lines.push(padRow(['Client', '', metadata.client]));
  lines.push(padRow(['Project', '', metadata.project, '', '', 'Periode', metadata.periode]));
  lines.push(padRow(['Contractor', '', metadata.contractor, '', '', 'Acc. Criteria', metadata.accCriteria]));
  lines.push(
    padRow([
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'FILM 4 X 10"',
      '',
      '',
      '',
      '',
      '',
      '',
      'FILM 4 X 15"',
      '',
      '',
      '',
      '',
      '',
      '',
      'Remarks Original',
      'Remarks AfterRep',
    ])
  );
  lines.push(
    padRow([
      'No',
      'Date',
      'Report Number',
      'Line No.',
      'Inchi',
      'ID. No./KP',
      'Joint',
      'Welder',
      'Radiography',
      '',
      '',
      'Film-2',
      '',
      'Film-n',
      '',
      'Radiography',
      '',
      '',
      'Film-2',
      '',
      'Film-n',
      '',
      '',
      '',
      '',
      'Drive Link',
    ])
  );
  lines.push(
    padRow([
      '',
      '',
      '',
      '',
      'Dia.',
      '',
      'Number',
      'Stamp',
      'Acc',
      'Rep',
      'Rsc',
      'Acc',
      'Rep',
      'Acc',
      'Rep',
      'Acc',
      'Rep',
      'Rsc',
      'Acc',
      'Rep',
      'Acc',
      'Rep',
      '',
      'R1',
      'Rn',
      '',
    ])
  );

  const numOrBlank = (n: number): string => (n > 0 ? String(n) : '');

  for (const r of records) {
    lines.push(
      padRow([
        r.no,
        r.date,
        r.reportNumber,
        r.lineNo,
        r.diameterInch,
        r.idNoKp,
        r.jointNumber,
        r.welderStamp,
        numOrBlank(r.film4x10.origAcc),
        numOrBlank(r.film4x10.origRep),
        numOrBlank(r.film4x10.origRsc),
        numOrBlank(r.film4x10.film2Acc),
        numOrBlank(r.film4x10.film2Rep),
        numOrBlank(r.film4x10.filmNAcc),
        numOrBlank(r.film4x10.filmNRep),
        numOrBlank(r.film4x15.origAcc),
        numOrBlank(r.film4x15.origRep),
        numOrBlank(r.film4x15.origRsc),
        numOrBlank(r.film4x15.film2Acc),
        numOrBlank(r.film4x15.film2Rep),
        numOrBlank(r.film4x15.filmNAcc),
        numOrBlank(r.film4x15.filmNRep),
        r.remarksOriginal,
        r.remarksAfterRepR1,
        r.remarksAfterRepRn,
        r.driveUrl,
      ])
    );
  }

  lines.push(padRow([]));
  lines.push(
    padRow([
      'KESIMPULAN DATA (PROGRES RATE)',
      '',
      'Total',
      'Accepted',
      'Repair',
      'Reshoot',
      'Rate ACC',
      '',
      'REKAP FILM',
      '4X10"',
      '4X15"',
      'Total',
    ])
  );
  lines.push(
    padRow([
      'Original',
      '',
      summary.original.total,
      summary.original.accepted,
      summary.original.repair,
      summary.original.reshoot,
      `${summary.original.rateAcc.toFixed(1)}%`,
      '',
      'Original',
      summary.filmRecap.original4x10,
      summary.filmRecap.original4x15,
      summary.filmRecap.originalTotal,
    ])
  );
  lines.push(
    padRow([
      'After Rep 1',
      '',
      summary.afterRep1.total,
      summary.afterRep1.accepted,
      summary.afterRep1.repair,
      summary.afterRep1.reshoot,
      `${summary.afterRep1.rateAcc.toFixed(1)}%`,
      '',
      'AfterRep',
      summary.filmRecap.afterRep4x10,
      summary.filmRecap.afterRep4x15,
      summary.filmRecap.afterRepTotal,
    ])
  );
  lines.push(
    padRow([
      'After Rep N',
      '',
      summary.afterRepN.total,
      summary.afterRepN.accepted,
      summary.afterRepN.repair,
      summary.afterRepN.reshoot,
      `${summary.afterRepN.rateAcc.toFixed(1)}%`,
      '',
      'Total Film',
      summary.filmRecap.total4x10,
      summary.filmRecap.total4x15,
      summary.filmRecap.grandTotal,
    ])
  );
  lines.push(
    padRow([
      'All Accepted',
      '',
      summary.allAccepted,
      'Rem Repair',
      summary.remainingRepair,
      'Reshoot',
      summary.remainingReshoot,
    ])
  );

  return lines.join('\n');
}
