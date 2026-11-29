export type BeltColor = 'White' | 'Yellow' | 'Green' | 'Blue' | 'Red';

export type EpisodeStage =
  | 'backlog'
  | 'brief'
  | 'script'
  | 'storyboard'
  | 'production'
  | 'qa'
  | 'approved'
  | 'published';

export interface EpisodeGates {
  script_approved: boolean;
  instructor_signoff: boolean;
  kid_test: boolean;
  publish_approved: boolean;
}

export type GateKey = keyof EpisodeGates;

/**
 * Matches provisioned Hanzo Base collection: `pbm_episodes`
 */
export interface EpisodeRecord {
  id?: string;
  code: string; // EP001..EP016 (required)
  title: string; // (required)
  belt: BeltColor;
  pattern: string;
  tenet: string;
  safety_lesson: string;
  stage: EpisodeStage;
  synopsis: string;
  script_md: string;
  gates: EpisodeGates;
  budget_cents: number;
  order_num: number;
  created?: string;
  updated?: string;
}

export type DecisionStatus = 'open' | 'decided';

/**
 * Matches provisioned Hanzo Base collection: `pbm_decisions`
 */
export interface DecisionRecord {
  id?: string;
  code: string; // D1..D10 (required)
  topic: string; // (required)
  options: string;
  recommendation: string;
  decision: string;
  status: DecisionStatus;
  decided_by: string;
  created?: string;
  updated?: string;
}

export type LoreCategory = 'belt' | 'pattern' | 'tenet' | 'safety' | 'character';

/**
 * Matches provisioned Hanzo Base collection: `pbm_lore`
 */
export interface LoreRecord {
  id?: string;
  slug: string; // (required)
  category: LoreCategory;
  title: string; // (required)
  summary: string;
  body_md: string;
  verified: boolean;
  created?: string;
  updated?: string;
}

export type LedgerStatus = 'planned' | 'approved' | 'paid' | 'reimbursed';

/**
 * Matches provisioned Hanzo Base collection: `pbm_ledger`
 */
export interface LedgerRecord {
  id?: string;
  entry_date: string; // YYYY-MM-DD
  episode_code: string; // EP001..EP016 or ALL
  category: string;
  vendor: string;
  description: string;
  amount_cents: number; // negative for expense, positive for income
  status: LedgerStatus;
  created?: string;
  updated?: string;
}

export interface StudioDataset {
  episodes: EpisodeRecord[];
  decisions: DecisionRecord[];
  lore: LoreRecord[];
  ledger: LedgerRecord[];
}

export interface IamUser {
  sub: string;
  name: string;
  email?: string;
  preferredUsername?: string;
  picture?: string;
}

export interface IamSession {
  accessToken: string;
  idToken?: string;
  refreshToken?: string;
  expiresAt: number; // epoch ms
  user: IamUser;
}

export type StudioView = 'pipeline' | 'workspace' | 'decisions' | 'lore' | 'ledger';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'warning' | 'error' | 'info';
  title: string;
  detail?: string;
}
