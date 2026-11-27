export type UserRole = 'public' | 'member' | 'editor' | 'admin';

export type OpportunityCategory =
  | 'internship'
  | 'scholarship'
  | 'training'
  | 'funding'
  | 'programme';

export type EducationLevel = 'SHS' | 'tertiary' | 'graduate' | 'any';

export type OpportunityStatus = 'draft' | 'published' | 'archived' | 'rejected';

export type ReviewStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'requires_clarification'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'expired'
  | 'archived';

export type ProofCheckKey =
  | 'domain_match'
  | 'source_live'
  | 'contact_confirmed'
  | 'deadline_confirmed'
  | 'no_fee';

export type ProofCheckStatus = 'pass' | 'fail' | 'unknown';

export type ProofConfidence = 'Verified' | 'Partially verified' | 'Unconfirmed';

export interface ProofCheck {
  key: ProofCheckKey;
  label: string;
  status: ProofCheckStatus;
  note?: string;
}

export interface ProofData {
  checks: ProofCheck[];
  confidence: ProofConfidence;
  lastChecked: string | null; // ISO string in client state
  checkedBy: string | null;
  missing: string[];
}

export interface ScamFlag {
  type: 'application_fee' | 'free_email' | 'urgency' | 'domain_mismatch' | 'other';
  explanation: string;
  excerpt?: string;
}

export interface ScamRisk {
  score: number; // 0-100
  flags: ScamFlag[];
}

export interface EligibilityRule {
  field: 'level' | 'region' | 'age' | 'field' | 'other';
  operator: 'eq' | 'in' | 'lte' | 'gte' | 'contains';
  value: string | number | string[];
  label: string;
  sourceExcerpt: string;
}

export type CriterionType = 'level' | 'region' | 'age' | 'field' | 'yes_no' | 'other';

export interface MandatoryCriterion {
  id: string;
  label: string;
  description: string;
  criterionType: CriterionType;
  operator: 'eq' | 'in' | 'lte' | 'gte' | 'contains';
  expectedValue: string | number | string[];
  alternatives?: Array<{
    operator: 'eq' | 'in' | 'lte' | 'gte' | 'contains';
    expectedValue: string | number | string[];
    label: string;
  }>;
  sourceReference: string;
  isAmbiguous?: boolean;
}

export interface PreferredCriterion {
  id: string;
  label: string;
  description: string;
  criterionType: CriterionType;
  operator: 'eq' | 'in' | 'lte' | 'gte' | 'contains';
  expectedValue: string | number | string[];
  sourceReference: string;
}

export interface ApplicationRequirement {
  label: string;
  sourceReference?: string;
}

export interface StructuredEligibility {
  mandatoryCriteria: MandatoryCriterion[];
  preferredCriteria: PreferredCriterion[];
  applicationRequirements: ApplicationRequirement[];
}

export interface Opportunity {
  id: string;
  title: string;
  organisation: string;
  category: OpportunityCategory;
  description: string;
  plainSummary?: string;
  whatParticipantsReceive?: string;
  eligibility: EligibilityRule[];
  structuredEligibility?: StructuredEligibility;
  region: string;
  level: EducationLevel;
  isFree: boolean;
  isRemote: boolean;
  deadline: string; // ISO date string
  officialUrl: string;
  sourceUrl: string;
  status: OpportunityStatus;
  reviewStatus?: ReviewStatus;
  assignedEditor?: string;
  verificationNotes?: string;
  applicationInstructions?: string;
  contactInfo?: string;
  publishedAt?: string;
  archivedAt?: string;
  updatedAt?: string;
  proof: ProofData;
  scamRisk: ScamRisk;
  isDemo?: boolean;
  isDemoScam?: boolean;
  scamAlertNote?: string;
  createdAt: string;
}

export interface OpportunityQuestion {
  id: string;
  opportunityId: string;
  text: string;
  authorId: string;
  status: 'pending' | 'approved';
  answer: {
    text: string;
    authorRole: 'editor' | 'admin' | 'partner';
    isOfficial: boolean;
  } | null;
  createdAt: string;
}

export interface SavedOpportunity {
  id: string;
  userId: string;
  opportunityId: string;
  opportunityTitle: string;
  deadline: string;
  savedAt: string;
  reminderSent: boolean;
  expiryNotified: boolean;
}

export interface ScamReport {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  reason: string;
  reporterId: string;
  status: 'pending' | 'confirmed' | 'dismissed';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  opportunityId: string;
  opportunityTitle?: string;
  editorId: string;
  editorName: string;
  action:
    | 'create_draft'
    | 'approve_publish'
    | 'reject'
    | 'archive_expired'
    | 'edit'
    | 'confirm_scam'
    | 'correction'
    | 'republish';
  details?: string;
  timestamp: string;
}

export interface CorrectionRecord {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  fieldChanged: string;
  previousValue: string;
  newValue: string;
  reason: string;
  editorId: string;
  editorName: string;
  timestamp: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  opportunityId: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export type ConversationTopic =
  | 'Opportunities'
  | 'Education & Career'
  | 'Entrepreneurship'
  | 'Tech & Skills'
  | 'Community';

export interface ConversationThread {
  id: string;
  title: string;
  body: string;
  topic: ConversationTopic;
  opportunityId?: string | null;
  opportunityTitle?: string | null;
  authorId: string;
  authorName: string;
  authorRole: UserRole | 'facilitator' | 'guest';
  helpfulBy: string[];
  downvotedBy?: string[];
  helpfulCount: number;
  replyCount: number;
  status: 'published' | 'flagged' | 'removed';
  createdAt: string;
}

export interface ConversationPost {
  id: string;
  conversationId: string;
  parentPostId: string | null;
  content: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole | 'facilitator' | 'guest';
  helpfulBy: string[];
  downvotedBy?: string[];
  helpfulCount: number;
  status: 'published' | 'flagged' | 'removed';
  createdAt: string;
}

export interface ContentReport {
  id: string;
  targetType: 'thread' | 'post';
  targetId: string;
  reason: string;
  reporterId: string;
  status: 'pending' | 'reviewed' | 'dismissed';
  createdAt: string;
}

export const GUEST_DISPLAY_NAMES = [
  'Guest Explorer',
  'Community Member',
  'OpenPath Guest',
  'Guest Contributor',
] as const;

export const CONVERSATION_TOPICS: ConversationTopic[] = [
  'Opportunities',
  'Education & Career',
  'Entrepreneurship',
  'Tech & Skills',
  'Community',
];

export const GHANA_REGIONS = [
  'National',
  'Greater Accra',
  'Ashanti',
  'Northern',
  'Western',
  'Central',
  'Eastern',
  'Volta',
  'Bono',
  'Upper East',
  'Upper West',
] as const;

export const DEFAULT_PROOF_CHECKS: ProofCheck[] = [
  { key: 'domain_match', label: 'Official domain matches organisation', status: 'unknown' },
  { key: 'source_live', label: 'Source link is live and accessible', status: 'unknown' },
  { key: 'contact_confirmed', label: 'Official contact channel confirmed', status: 'unknown' },
  { key: 'deadline_confirmed', label: 'Deadline confirmed on official source', status: 'unknown' },
  { key: 'no_fee', label: 'No application or processing fee', status: 'unknown' },
];
