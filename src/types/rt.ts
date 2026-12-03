export type RtRemarkStatus = 'ACC' | 'REP' | 'RSC' | '';

export interface FilmCounts {
  origAcc: number;
  origRep: number;
  origRsc: number;
  film2Acc: number;
  film2Rep: number;
  filmNAcc: number;
  filmNRep: number;
}

export interface RtJointRecord {
  id: string;
  no: string;
  date: string;
  reportNumber: string;
  lineNo: string;
  diameterInch: string;
  idNoKp: string;
  jointNumber: string;
  welderStamp: string;
  film4x10: FilmCounts;
  film4x15: FilmCounts;
  remarksOriginal: RtRemarkStatus;
  remarksAfterRepR1: RtRemarkStatus;
  remarksAfterRepRn: RtRemarkStatus;
  driveUrl: string;
}

export interface RtProjectMetadata {
  company: string;
  title: string;
  client: string;
  project: string;
  periode: string;
  contractor: string;
  accCriteria: string;
}

export interface RtDataset {
  metadata: RtProjectMetadata;
  records: RtJointRecord[];
  updatedAt: string;
}

export interface ProgressStageSummary {
  total: number;
  accepted: number;
  repair: number;
  reshoot: number;
  rateAcc: number;
}

export interface FilmRecapSummary {
  original4x10: number;
  original4x15: number;
  originalTotal: number;
  afterRep4x10: number;
  afterRep4x15: number;
  afterRepTotal: number;
  total4x10: number;
  total4x15: number;
  grandTotal: number;
}

export interface WelderSummary {
  welderStamp: string;
  totalJoints: number;
  origAcc: number;
  origRep: number;
  origRsc: number;
  finalAcc: number;
  pendingRepair: number;
  origPassRate: number;
  finalPassRate: number;
  totalFilms: number;
}

export interface RtAnalyticsSummary {
  original: ProgressStageSummary;
  afterRep1: ProgressStageSummary;
  afterRepN: ProgressStageSummary;
  allAccepted: number;
  remainingRepair: number;
  remainingReshoot: number;
  overallRateAcc: number;
  filmRecap: FilmRecapSummary;
  byWelder: WelderSummary[];
}

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  token: string;
}
