import type { TaskStatus, WorldId } from '../lib/types';

export interface WorldSpec {
  id: WorldId;
  index: string;
  label: string;
  giantWord: string;
  tagline: string;
  description: string;
  ctaLabel: string;
  filterQuery: string;
  dashboardStatus?: 'All' | TaskStatus;
  dashboardOverdue?: boolean;
  inkHex: string;
  deepHex: string;
  textHex: string;
  mutedHex: string;
  watermarkHex: string;
  accentHex: string;
  /** Flip button/surface style for light-value marigold world */
  isLightInk: boolean;
  /** Static transparent WebP fallback rendered from the live Three.js model */
  fallbackImage: string;
  ledgerTitle: string;
  ledgerItems: Array<{ code: string; label: string; detail: string }>;
  metaStrip: string;
}

export const WORLDS: WorldSpec[] = [
  {
    id: 'all',
    index: '01',
    label: 'All Tasks',
    giantWord: 'LEDGER',
    tagline: 'EVERY COMMITMENT ON ONE SLATE.',
    description:
      'Review every drafted task across status, priority, and due date inside a single calm, database-backed index.',
    ctaLabel: 'Open Full Ledger',
    filterQuery: '?status=All',
    dashboardStatus: 'All',
    inkHex: '#1D2220',
    deepHex: '#0F1211',
    textHex: '#FAFAF7',
    mutedHex: '#D6DAD5',
    watermarkHex: '#68736D',
    accentHex: '#E0B65E',
    isLightInk: false,
    fallbackImage: '/assets/world-all.webp',
    ledgerTitle: 'BOARD COMPOSITION',
    ledgerItems: [
      { code: '01', label: 'Search', detail: 'Title & description regex query' },
      { code: '02', label: 'Filter', detail: 'Status, priority & overdue state' },
      { code: '03', label: 'Sort', detail: 'Due date, priority rank, created' },
      { code: '04', label: 'Isolation', detail: 'Scoped strictly by JWT user ID' },
    ],
    metaStrip: 'MONGO · INDEXED · REAL-TIME',
  },
  {
    id: 'pending',
    index: '02',
    label: 'Pending',
    giantWord: 'QUEUED',
    tagline: 'STAGED, NOT FORGOTTEN.',
    description:
      'Capture incoming work with explicit priority and due dates before it competes for active focus on the board.',
    ctaLabel: 'View Pending Tasks',
    filterQuery: '?status=Pending',
    dashboardStatus: 'Pending',
    inkHex: '#8A3E12',
    deepHex: '#522208',
    textHex: '#FAFAF7',
    mutedHex: '#F4DCCB',
    watermarkHex: '#DC976D',
    accentHex: '#E0B65E',
    isLightInk: false,
    fallbackImage: '/assets/world-pending.webp',
    ledgerTitle: 'STAGING DISCIPLINE',
    ledgerItems: [
      { code: '01', label: 'Triage', detail: 'Assign Low, Medium, or High' },
      { code: '02', label: 'Schedule', detail: 'Pin an explicit UTC due date' },
      { code: '03', label: 'Context', detail: 'Up to 2,000 chars of notes' },
      { code: '04', label: 'Promote', detail: 'One click into In Progress' },
    ],
    metaStrip: 'STATE · PENDING · READY',
  },
  {
    id: 'in-progress',
    index: '03',
    label: 'In Progress',
    giantWord: 'ACTIVE',
    tagline: 'WORK IN SHARP MOTION.',
    description:
      'Isolate the tasks currently on the drafting table so execution stays deliberate, visible, and uninterrupted.',
    ctaLabel: 'View Active Work',
    filterQuery: '?status=In%20Progress',
    dashboardStatus: 'In Progress',
    inkHex: '#E09A14',
    deepHex: '#A97006',
    textHex: '#111110',
    mutedHex: '#362708',
    watermarkHex: '#6B4B0B',
    accentHex: '#111110',
    isLightInk: true,
    fallbackImage: '/assets/world-in-progress.webp',
    ledgerTitle: 'DRAFTING CADENCE',
    ledgerItems: [
      { code: '01', label: 'Focus', detail: 'Filter away queued noise' },
      { code: '02', label: 'Update', detail: 'Edit scope & priority inline' },
      { code: '03', label: 'Deadline', detail: 'Live day-distance readout' },
      { code: '04', label: 'Close', detail: 'Mark Completed in one click' },
    ],
    metaStrip: 'STATE · ACTIVE · MARIGOLD',
  },
  {
    id: 'completed',
    index: '04',
    label: 'Completed',
    giantWord: 'SEALED',
    tagline: 'FINISHED. RECORDED. CLEAR.',
    description:
      'Every finished item receives a quiet archive mark while feeding your live completion ratio from MongoDB.',
    ctaLabel: 'Review Completed',
    filterQuery: '?status=Completed',
    dashboardStatus: 'Completed',
    inkHex: '#0B4F3B',
    deepHex: '#062F23',
    textHex: '#FAFAF7',
    mutedHex: '#CFE6DD',
    watermarkHex: '#5EA38C',
    accentHex: '#E0B65E',
    isLightInk: false,
    fallbackImage: '/assets/world-completed.webp',
    ledgerTitle: 'ARCHIVE LEDGER',
    ledgerItems: [
      { code: '01', label: 'Verified', detail: 'Excluded from overdue counts' },
      { code: '02', label: 'Ratio', detail: 'Drives live completion % bar' },
      { code: '03', label: 'Reopen', detail: 'Toggle back anytime if needed' },
      { code: '04', label: 'Audit', detail: 'Automatic created/updated dates' },
    ],
    metaStrip: 'STATE · CLOSED · ARCHIVED',
  },
  {
    id: 'overdue',
    index: '05',
    label: 'Overdue',
    giantWord: 'URGENT',
    tagline: 'PAST THE MARK. ACT NOW.',
    description:
      'Surfaces incomplete items whose UTC due date has passed, computed cleanly via MongoDB aggregation pipelines.',
    ctaLabel: 'Inspect Overdue',
    filterQuery: '?overdue=true',
    dashboardOverdue: true,
    inkHex: '#9A2818',
    deepHex: '#5E150B',
    textHex: '#FAFAF7',
    mutedHex: '#F2DDD8',
    watermarkHex: '#DF9284',
    accentHex: '#E0B65E',
    isLightInk: false,
    fallbackImage: '/assets/world-overdue.webp',
    ledgerTitle: 'RECOVERY SIGNALS',
    ledgerItems: [
      { code: '01', label: 'Exact', detail: 'Computed at UTC midnight boundary' },
      { code: '02', label: 'Accurate', detail: 'Completed items never trigger alert' },
      { code: '03', label: 'Reschedule', detail: 'Update due date in slide drawer' },
      { code: '04', label: 'Resolve', detail: 'Direct transition to Completed' },
    ],
    metaStrip: 'ALERT · PAST DUE · AGGREGATED',
  },
];

export const WORLD_BY_ID: Record<WorldId, WorldSpec> = WORLDS.reduce(
  (acc, world) => {
    acc[world.id] = world;
    return acc;
  },
  {} as Record<WorldId, WorldSpec>
);
