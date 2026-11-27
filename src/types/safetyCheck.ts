export type SafetyRiskOutcome =
  | 'LOW APPARENT CONCERN'
  | 'SOME WARNING SIGNS'
  | 'ELEVATED CONCERN'
  | 'INSUFFICIENT INFORMATION';

export type SafetyDimension =
  | 'organisation_credibility'
  | 'application_authenticity'
  | 'financial_warning_signs'
  | 'communication_warning_signs'
  | 'information_consistency'
  | 'privacy_data_risks';

export interface SafetyFinding {
  title: string;
  dimension: SafetyDimension;
  severity: 'low' | 'medium' | 'high';
  sourceExcerpt: string;
  explanation: string;
  whyItMatters: string;
  recommendedAction: string;
}

export interface SafetySummary {
  title: string;
  organisation: string;
  category: string;
  description: string;
  eligibilityConditions: string;
  deadline: string;
  location: string;
  officialUrl: string;
  instructions: string;
  fees: string;
  contactDetails: string;
  supportingRequirements: string;
}

export interface SafetyCheckResult {
  summary: SafetySummary;
  assessment: {
    outcome: SafetyRiskOutcome;
    explanation: string;
  };
  findings: SafetyFinding[];
  missingInformation: string[];
  verificationActions: string[];
  finalGuidance: string;
  externalSourceChecked: boolean;
  externalSourceNote: string;
  analysisMode: 'gemini-cloud-function' | 'local-rule-fallback';
}

export interface SafetyCheckInput {
  announcement: string;
  sourceUrl?: string;
  organisation?: string;
  category?: string;
}

export const SAFETY_CATEGORIES = [
  'Scholarships',
  'Internships',
  'Funding',
  'Training',
  'Employment',
  'Entrepreneurship',
  'Community programmes',
  'Other',
] as const;
