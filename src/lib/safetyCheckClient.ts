import { httpsCallable } from 'firebase/functions';
import { signInAnonymously } from 'firebase/auth';
import { auth, functions, isFirebaseConfigured, useEmulators } from './firebase';
import {
  SafetyCheckInput,
  SafetyCheckResult,
  SafetyFinding,
  SafetyRiskOutcome,
} from '../types/safetyCheck';

export function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/^#+\s*/gm, '')
    .trim();
}

function findExcerpt(text: string, regex: RegExp): string {
  const match = text.match(new RegExp(`.{0,45}${regex.source}.{0,45}`, 'i'));
  return match ? stripMarkdownFormatting(match[0].trim()) : 'No exact quote isolated.';
}

/**
 * Deterministic 6-dimension local analyzer used ONLY when Firebase Cloud Functions
 * / GEMINI_API_KEY are not connected in local standalone demo mode.
 */
export function runLocalSafetyAnalyzer(input: SafetyCheckInput): SafetyCheckResult {
  const text = input.announcement.trim();
  const urlMatch = text.match(/https?:\/\/[^\s)]+/i);
  const effectiveUrl = (input.sourceUrl || urlMatch?.[0] || '').trim();
  const emailMatch = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const findings: SafetyFinding[] = [];
  const missingInformation: string[] = [];
  const verificationActions: string[] = [];

  // 1. Privacy & Data Risks (highest severity)
  if (/(password|momo\s*pin|mobile\s*money\s*pin|otp|verification\s*code|bank\s*pin)/i.test(text)) {
    findings.push({
      title: 'Request for sensitive credentials or Mobile Money PIN',
      dimension: 'privacy_data_risks',
      severity: 'high',
      sourceExcerpt: findExcerpt(
        text,
        /(password|momo\s*pin|mobile\s*money\s*pin|otp|verification\s*code|bank\s*pin)/
      ),
      explanation:
        'The announcement asks for passwords, Mobile Money PINs, or one-time verification codes.',
      whyItMatters:
        'Legitimate scholarship, internship, and grant providers never ask for account PINs, passwords, or OTP codes. Sharing these can result in immediate financial loss or account takeover.',
      recommendedAction:
        'Do not share any PIN, password, or verification code. Stop interacting with this request.',
    });
  }

  // 2. Financial Warning Signs
  const feeMatch = text.match(
    /(processing\s*fee|registration\s*fee|form\s*fee|send\s*momo|pay\s*ghs\s*\d+|deposit\s*required|upfront\s*fee)/i
  );
  if (feeMatch) {
    findings.push({
      title: 'Upfront payment or Mobile Money fee requested',
      dimension: 'financial_warning_signs',
      severity: 'high',
      sourceExcerpt: findExcerpt(
        text,
        /(processing\s*fee|registration\s*fee|form\s*fee|send\s*momo|pay\s*ghs\s*\d+|deposit\s*required|upfront\s*fee)/
      ),
      explanation:
        'The announcement mentions an upfront registration, processing, or Mobile Money payment.',
      whyItMatters:
        'Most credible scholarships, youth grants, and internships in Ghana do not charge processing fees, especially via personal Mobile Money numbers.',
      recommendedAction:
        'Investigate whether an official institutional payment channel exists on the organisation’s verified website before sending any money.',
    });
  }

  // 3. Communication Warning Signs (guarantees & urgency)
  if (/(guaranteed\s+selection|100%\s+guaranteed|guaranteed\s+grant|guaranteed\s+visa|no\s+requirements)/i.test(text)) {
    findings.push({
      title: 'Unsupported guarantee of selection or reward',
      dimension: 'communication_warning_signs',
      severity: 'high',
      sourceExcerpt: findExcerpt(
        text,
        /(guaranteed\s+selection|100%\s+guaranteed|guaranteed\s+grant|guaranteed\s+visa|no\s+requirements)/
      ),
      explanation:
        'The text promises guaranteed selection or rewards without competitive review or clear conditions.',
      whyItMatters:
        'Competitive programmes evaluate applicants against eligibility and selection criteria and cannot guarantee outcomes in advance.',
      recommendedAction:
        'Verify the programme rules directly on an independently located official website.',
    });
  }

  if (/(urgent|within\s*24\s*hours|today\s*only|act\s*now|limited\s*slots\s*left)/i.test(text)) {
    findings.push({
      title: 'High-pressure urgency language',
      dimension: 'communication_warning_signs',
      severity: 'medium',
      sourceExcerpt: findExcerpt(
        text,
        /(urgent|within\s*24\s*hours|today\s*only|act\s*now|limited\s*slots\s*left)/
      ),
      explanation:
        'The announcement uses urgent countdown phrasing to encourage immediate action.',
      whyItMatters:
        'Pressure tactics are commonly used to stop applicants from checking official sources carefully.',
      recommendedAction:
        'Pause and confirm the actual closing date on the organisation’s official portal.',
    });
  }

  // 4. Application Authenticity & Organisation Credibility
  if (effectiveUrl && /(blogspot\.com|wordpress\.com|bit\.ly|tinyurl\.com|wa\.me)/i.test(effectiveUrl)) {
    findings.push({
      title: 'Unofficial or shortened application destination',
      dimension: 'application_authenticity',
      severity: 'high',
      sourceExcerpt: effectiveUrl,
      explanation:
        'The link points to a free blog host, URL shortener, or messaging link rather than an institutional domain.',
      whyItMatters:
        'Established institutions normally host applications on their own official domain rather than free blog pages.',
      recommendedAction:
        'Locate the organisation’s official website independently via search before clicking or submitting details.',
    });
  }

  if (emailMatch && /@(gmail|yahoo|hotmail|outlook)\.com/i.test(emailMatch[0])) {
    findings.push({
      title: 'Free webmail contact address used',
      dimension: 'organisation_credibility',
      severity: 'medium',
      sourceExcerpt: emailMatch[0],
      explanation:
        'The announcement directs applicants to a free personal webmail address rather than an institutional domain.',
      whyItMatters:
        'While small community groups occasionally use webmail, major institutions and international agencies typically use official domain email addresses.',
      recommendedAction:
        'Confirm through the organisation’s published contact page whether this email address is genuine.',
    });
  }

  // 5. Information Consistency (conflicting dates)
  const dateMatches = text.match(
    /\b(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})\b/gi
  );
  if (dateMatches && new Set(dateMatches.map((d) => d.toLowerCase())).size > 1) {
    findings.push({
      title: 'Multiple or potentially conflicting dates mentioned',
      dimension: 'information_consistency',
      severity: 'medium',
      sourceExcerpt: dateMatches.slice(0, 2).join(' vs. '),
      explanation:
        'More than one date appears in the announcement, which may indicate a conflicting deadline or copied text.',
      whyItMatters:
        'Outdated or edited forwards often contain mismatched deadlines from earlier cohorts.',
      recommendedAction:
        'Confirm the current closing date directly on the official announcement page.',
    });
  }

  // Missing Information checks
  const orgProvided = Boolean(input.organisation?.trim()) || /(foundation|university|ministry|agency|hub|institute|bank|ghana)/i.test(text);
  if (!orgProvided) {
    missingInformation.push('No clearly identifiable publishing organisation was found.');
  }
  if (!effectiveUrl) {
    missingInformation.push('No official application URL was provided.');
  }
  if (!dateMatches && !/deadline|closing\s*date|closes/i.test(text)) {
    missingInformation.push('No clear application deadline was stated.');
  }
  if (!emailMatch && !/contact|tel|phone|support@/i.test(text)) {
    missingInformation.push('No specific institutional contact channel was provided.');
  }

  // Outcome classification
  const highCount = findings.filter((f) => f.severity === 'high').length;
  const medCount = findings.filter((f) => f.severity === 'medium').length;
  let outcome: SafetyRiskOutcome = 'LOW APPARENT CONCERN';
  let explanation =
    'No significant warning signs were identified in the supplied material. However, this local review has not verified the organisation externally and does not guarantee authenticity.';

  if (highCount >= 1 || findings.length >= 3) {
    outcome = 'ELEVATED CONCERN';
    explanation =
      'One or more serious warning signs were identified in the supplied text. Do not send money, PINs, or sensitive documents until you verify independently.';
  } else if (medCount >= 1 || findings.length >= 1) {
    outcome = 'SOME WARNING SIGNS';
    explanation =
      'One or more details require further examination before you proceed. Confirm the source and contact details independently.';
  } else if (text.length < 60 || missingInformation.length >= 3) {
    outcome = 'INSUFFICIENT INFORMATION';
    explanation =
      'The supplied announcement does not contain enough specific information for a meaningful assessment.';
  }

  // Tailored verification actions
  if (!effectiveUrl) {
    verificationActions.push('Locate the organisation’s independently published official website.');
  } else {
    verificationActions.push('Confirm that the application link belongs to the official organisation domain.');
  }
  if (feeMatch) {
    verificationActions.push('Check on the official institutional website whether any stated fee is genuine.');
  }
  if (findings.some((f) => f.dimension === 'privacy_data_risks')) {
    verificationActions.push('Never disclose passwords, Mobile Money PINs, or one-time verification codes.');
  }
  verificationActions.push('Confirm the application deadline and eligibility criteria on the official source.');

  return {
    summary: {
      title: stripMarkdownFormatting(lines[0] || 'Not provided in the supplied announcement.').slice(0, 140),
      organisation:
        input.organisation?.trim() ||
        (orgProvided ? 'Mentioned in announcement (verify official name)' : 'Not provided in the supplied announcement.'),
      category: input.category || 'Not provided in the supplied announcement.',
      description: stripMarkdownFormatting(text.slice(0, 320)) || 'Not provided in the supplied announcement.',
      eligibilityConditions: /eligib|open to|must be|applicants|graduates|students/i.test(text)
        ? findExcerpt(text, /(eligib|open to|must be|applicants|graduates|students)/)
        : 'Not provided in the supplied announcement.',
      deadline: dateMatches?.[0] || 'Not provided in the supplied announcement.',
      location: /accra|kumasi|tamale|ghana|remote|online/i.test(text)
        ? findExcerpt(text, /(accra|kumasi|tamale|ghana|remote|online)/)
        : 'Not provided in the supplied announcement.',
      officialUrl: effectiveUrl || 'Not provided in the supplied announcement.',
      instructions: /apply|submit|portal|form/i.test(text)
        ? findExcerpt(text, /(apply|submit|portal|form)/)
        : 'Not provided in the supplied announcement.',
      fees: feeMatch ? feeMatch[0] : 'No application fee mentioned in the supplied text.',
      contactDetails: emailMatch?.[0] || 'Not provided in the supplied announcement.',
      supportingRequirements: /transcript|cv|resume|wassce|letter|portfolio/i.test(text)
        ? findExcerpt(text, /(transcript|cv|resume|wassce|letter|portfolio)/)
        : 'Not provided in the supplied announcement.',
    },
    assessment: {
      outcome,
      explanation,
    },
    findings,
    missingInformation,
    verificationActions,
    finalGuidance:
      outcome === 'ELEVATED CONCERN'
        ? 'Avoid taking risky actions such as paying upfront fees or sharing PINs/passwords. Verify independently through official institutional channels first.'
        : outcome === 'SOME WARNING SIGNS'
          ? 'Proceed cautiously and clarify the flagged points with the official organisation before submitting personal information.'
          : outcome === 'INSUFFICIENT INFORMATION'
            ? 'Obtain the full announcement and official application link before deciding whether to apply.'
            : 'No obvious red flags appeared in the text, but you should still confirm the opportunity on the organisation’s official website before applying.',
    externalSourceChecked: false,
    externalSourceNote:
      'External URL fetching requires the Firebase Cloud Functions backend; this check analysed your supplied text locally.',
    analysisMode: 'local-rule-fallback',
  };
}

export async function analyzeOpportunitySafety(
  input: SafetyCheckInput
): Promise<SafetyCheckResult> {
  const useLive = Boolean(functions && (isFirebaseConfigured || useEmulators));

  if (useLive && functions) {
    try {
      if (auth && !auth.currentUser) {
        await signInAnonymously(auth);
      }
      const fn = httpsCallable<SafetyCheckInput, SafetyCheckResult>(
        functions,
        'checkOpportunitySafety'
      );
      const res = await fn(input);
      return res.data;
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'functions/resource-exhausted' || code === 'functions/invalid-argument') {
        throw err;
      }
      // Fall back cleanly if emulator/API key is not active
    }
  }

  return runLocalSafetyAnalyzer(input);
}
