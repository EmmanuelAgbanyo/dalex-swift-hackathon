import {
  CriterionType,
  GHANA_REGIONS,
  MandatoryCriterion,
  Opportunity,
  PreferredCriterion,
} from '../types/opportunity';
import { getStructuredEligibility } from './eligibilityAdapter';

export interface FitQuestion {
  id: string;
  criterionType: CriterionType;
  prompt: string;
  helperText?: string;
  inputType: 'radio' | 'select' | 'number' | 'text' | 'yes_no';
  options?: Array<{ value: string; label: string }>;
  linkedCriteriaIds: string[];
}

export type FitAnswers = Record<string, string>;

export type AssessmentState =
  | 'Meets requirement'
  | 'Does not meet requirement'
  | 'Requires clarification'
  | 'Not answered'
  | 'Preferred qualification satisfied'
  | 'Preferred qualification not established';

export interface CriterionEvaluation {
  id: string;
  label: string;
  kind: 'mandatory' | 'preferred';
  state: AssessmentState;
  explanation: string;
  sourceReference: string;
}

export type FitOutcome =
  | 'POTENTIAL FIT'
  | 'NEEDS CLARIFICATION'
  | 'POTENTIAL ELIGIBILITY GAP';

export interface FitAssessmentReport {
  outcome: FitOutcome;
  headline: string;
  summary: string;
  deadlineStatus: {
    isOpen: boolean;
    label: 'Open' | 'Closed' | 'Deadline not provided';
    explanation: string;
  };
  evaluations: CriterionEvaluation[];
  nextSteps: string[];
  disclaimer: string;
}

const LEVEL_RANK: Record<string, number> = {
  SHS: 1,
  tertiary: 2,
  graduate: 3,
};

/**
 * Generates dynamic, relevant questions strictly from the opportunity's
 * actual mandatory and preferred criteria.
 */
export function buildFitQuestions(opp: Opportunity): FitQuestion[] {
  const { mandatoryCriteria, preferredCriteria } = getStructuredEligibility(opp);
  const all = [...mandatoryCriteria, ...preferredCriteria];
  const questions: FitQuestion[] = [];
  const addedTypes = new Set<string>();

  for (const crit of all) {
    if (crit.criterionType === 'level' && !addedTypes.has('level')) {
      addedTypes.add('level');
      questions.push({
        id: 'q-level',
        criterionType: 'level',
        prompt: 'What is your current educational stage?',
        helperText: 'Select the option that best describes your current qualification.',
        inputType: 'radio',
        options: [
          { value: 'SHS', label: 'SHS / TVET graduate' },
          { value: 'tertiary', label: 'Currently enrolled in tertiary / university' },
          { value: 'graduate', label: 'University graduate / completed degree' },
          { value: 'not_sure', label: 'Not sure / Prefer not to answer' },
        ],
        linkedCriteriaIds: all
          .filter((c) => c.criterionType === 'level')
          .map((c) => c.id),
      });
    } else if (crit.criterionType === 'region' && !addedTypes.has('region')) {
      addedTypes.add('region');
      questions.push({
        id: 'q-region',
        criterionType: 'region',
        prompt: 'Which region in Ghana do you currently reside in (or can attend from)?',
        inputType: 'select',
        options: [
          ...GHANA_REGIONS.filter((r) => r !== 'National').map((r) => ({
            value: r,
            label: r,
          })),
          { value: 'outside_ghana', label: 'Outside Ghana' },
          { value: 'not_sure', label: 'Not sure / Prefer not to answer' },
        ],
        linkedCriteriaIds: all
          .filter((c) => c.criterionType === 'region')
          .map((c) => c.id),
      });
    } else if (crit.criterionType === 'age' && !addedTypes.has('age')) {
      addedTypes.add('age');
      questions.push({
        id: 'q-age',
        criterionType: 'age',
        prompt: 'What is your current age (in years)?',
        helperText: 'Used only to check age limits stated by the provider. Leave blank if you prefer not to answer.',
        inputType: 'number',
        linkedCriteriaIds: all
          .filter((c) => c.criterionType === 'age')
          .map((c) => c.id),
      });
    } else if (crit.criterionType === 'field' && !addedTypes.has('field')) {
      addedTypes.add('field');
      questions.push({
        id: 'q-field',
        criterionType: 'field',
        prompt: 'What is your primary field of study or focus area?',
        helperText: 'e.g. Engineering, ICT, Education, Agriculture, Finance (or type "Not sure").',
        inputType: 'text',
        linkedCriteriaIds: all
          .filter((c) => c.criterionType === 'field')
          .map((c) => c.id),
      });
    } else if (crit.criterionType === 'yes_no' || crit.criterionType === 'other') {
      questions.push({
        id: `q-custom-${crit.id}`,
        criterionType: crit.criterionType,
        prompt: `Do you meet this condition: ${crit.label}?`,
        helperText: `Source wording: "${crit.sourceReference}"`,
        inputType: 'yes_no',
        options: [
          { value: 'yes', label: 'Yes, I meet this' },
          { value: 'no', label: 'No, I do not' },
          { value: 'not_sure', label: 'Not sure / Needs clarification' },
        ],
        linkedCriteriaIds: [crit.id],
      });
    }
  }

  return questions;
}

function matchSingleCondition(
  criterionType: CriterionType,
  operator: string,
  expectedValue: string | number | string[],
  rawAnswer: string
): boolean {
  if (criterionType === 'level') {
    const target = String(expectedValue);
    if (target === 'any') return true;
    if (operator === 'gte') {
      return (LEVEL_RANK[rawAnswer] ?? 0) >= (LEVEL_RANK[target] ?? 99);
    }
    return rawAnswer === target;
  }

  if (criterionType === 'region') {
    if (rawAnswer === 'outside_ghana') {
      return false;
    }
    const allowed = Array.isArray(expectedValue)
      ? expectedValue.map((v) => v.toLowerCase())
      : [String(expectedValue).toLowerCase()];
    return allowed.includes('national') || allowed.includes(rawAnswer.toLowerCase());
  }

  if (criterionType === 'age') {
    const ageNum = Number(rawAnswer);
    const limit = Number(expectedValue);
    if (Number.isNaN(ageNum)) return false;
    if (operator === 'lte') return ageNum <= limit;
    if (operator === 'gte') return ageNum >= limit;
    return ageNum === limit;
  }

  if (criterionType === 'field') {
    const ans = rawAnswer.trim().toLowerCase();
    const keywords = String(expectedValue)
      .toLowerCase()
      .split(/[,/]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return keywords.some((kw) => ans.includes(kw) || kw.includes(ans));
  }

  return rawAnswer === 'yes';
}

function evaluateCriterion(
  crit: MandatoryCriterion | PreferredCriterion,
  kind: 'mandatory' | 'preferred',
  answers: FitAnswers
): CriterionEvaluation {
  const questionKey =
    crit.criterionType === 'yes_no' || crit.criterionType === 'other'
      ? `q-custom-${crit.id}`
      : `q-${crit.criterionType}`;

  const rawAnswer = (answers[questionKey] || '').trim();

  if (!rawAnswer) {
    return {
      id: crit.id,
      label: crit.label,
      kind,
      state: kind === 'preferred' ? 'Preferred qualification not established' : 'Not answered',
      explanation:
        kind === 'preferred'
          ? 'This qualification is preferred (not mandatory) and was not answered.'
          : 'You have not answered this question yet.',
      sourceReference: crit.sourceReference,
    };
  }

  if (rawAnswer === 'not_sure') {
    return {
      id: crit.id,
      label: crit.label,
      kind,
      state:
        kind === 'preferred'
          ? 'Preferred qualification not established'
          : 'Requires clarification',
      explanation:
        kind === 'preferred'
          ? 'This preferred qualification could not be confirmed from your response.'
          : 'Marked as needing clarification — check the official source wording before applying.',
      sourceReference: crit.sourceReference,
    };
  }

  if ('isAmbiguous' in crit && crit.isAmbiguous && rawAnswer !== 'yes' && rawAnswer !== 'no') {
    return {
      id: crit.id,
      label: crit.label,
      kind,
      state: 'Requires clarification',
      explanation:
        'The published wording for this criterion requires human review against the official portal.',
      sourceReference: crit.sourceReference,
    };
  }

  let matched = matchSingleCondition(
    crit.criterionType,
    crit.operator,
    crit.expectedValue,
    rawAnswer
  );

  // Support OR alternatives on mandatory criteria
  if (!matched && 'alternatives' in crit && Array.isArray(crit.alternatives)) {
    matched = crit.alternatives.some((alt) =>
      matchSingleCondition(crit.criterionType, alt.operator, alt.expectedValue, rawAnswer)
    );
  }

  if (kind === 'preferred') {
    return {
      id: crit.id,
      label: crit.label,
      kind,
      state: matched
        ? 'Preferred qualification satisfied'
        : 'Preferred qualification not established',
      explanation: matched
        ? `Your response ("${rawAnswer}") aligns with this preferred qualification.`
        : `This is a preferred (not mandatory) criterion. Your response ("${rawAnswer}") does not directly match "${crit.expectedValue}".`,
      sourceReference: crit.sourceReference,
    };
  }

  return {
    id: crit.id,
    label: crit.label,
    kind,
    state: matched ? 'Meets requirement' : 'Does not meet requirement',
    explanation: matched
      ? `Your response ("${rawAnswer}") aligns with the stated requirement.`
      : `Your response ("${rawAnswer}") appears to conflict with the stated requirement (${crit.label}).`,
    sourceReference: crit.sourceReference,
  };
}

export function assessOpportunityFit(
  opp: Opportunity,
  answers: FitAnswers
): FitAssessmentReport {
  const { mandatoryCriteria, preferredCriteria, applicationRequirements } =
    getStructuredEligibility(opp);

  const evaluations: CriterionEvaluation[] = [
    ...mandatoryCriteria.map((c) => evaluateCriterion(c, 'mandatory', answers)),
    ...preferredCriteria.map((c) => evaluateCriterion(c, 'preferred', answers)),
  ];

  const mandatoryEvals = evaluations.filter((e) => e.kind === 'mandatory');
  const hasConflict = mandatoryEvals.some(
    (e) => e.state === 'Does not meet requirement'
  );
  const hasUnclear = mandatoryEvals.some(
    (e) => e.state === 'Requires clarification' || e.state === 'Not answered'
  );

  let outcome: FitOutcome = 'POTENTIAL FIT';
  let headline = 'Potential Fit';
  let summary =
    'Based on your answers, all assessed mandatory criteria appear to be satisfied.';

  if (hasConflict) {
    outcome = 'POTENTIAL ELIGIBILITY GAP';
    headline = 'Potential Eligibility Gap';
    summary =
      'One or more mandatory requirements conflict with your answers. Review the breakdown below before investing time in an application.';
  } else if (hasUnclear || mandatoryEvals.length === 0) {
    outcome = 'NEEDS CLARIFICATION';
    headline = 'Needs Clarification';
    summary =
      'No mandatory conflicts were found, but one or more criteria need confirmation on the official application page.';
  }

  // Deadline evaluation
  const deadlineMs = opp.deadline ? new Date(opp.deadline).getTime() : NaN;
  const isDeadlineValid = !Number.isNaN(deadlineMs);
  const isOpen = isDeadlineValid && deadlineMs >= Date.now() && opp.status !== 'archived';

  const deadlineStatus: FitAssessmentReport['deadlineStatus'] = !isDeadlineValid
    ? {
        isOpen: false,
        label: 'Deadline not provided',
        explanation: 'No closing date was provided; confirm on the official source.',
      }
    : isOpen
      ? {
          isOpen: true,
          label: 'Open',
          explanation: `Closes on ${new Date(opp.deadline).toLocaleDateString('en-GH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}.`,
        }
      : {
          isOpen: false,
          label: 'Closed',
          explanation: `Closed on ${new Date(opp.deadline).toLocaleDateString('en-GH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}.`,
        };

  // Practical next steps strictly derived from results & published requirements
  const nextSteps: string[] = [];
  if (hasUnclear) {
    nextSteps.push(
      'Clarify any items marked "Requires clarification" or "Not answered" on the official opportunity page.'
    );
  }
  if (hasConflict) {
    nextSteps.push(
      'Review the conflicting mandatory requirement against the official instructions to see if exceptions apply.'
    );
  }
  if (applicationRequirements.length > 0) {
    nextSteps.push(
      `Prepare explicitly requested items: ${applicationRequirements
        .map((r) => r.label)
        .join(', ')}.`
    );
  }
  nextSteps.push('Read the full official application instructions before submitting.');
  if (isOpen) {
    nextSteps.push('Save the closing date or export it to your calendar (.ics).');
  }

  return {
    outcome,
    headline,
    summary,
    deadlineStatus,
    evaluations,
    nextSteps,
    disclaimer:
      'This is an indicative assessment based on the information published by the opportunity provider and the answers you supplied. The final eligibility decision rests with the official programme or organisation.',
  };
}

export interface NextMoveRecommendation {
  title: string;
  detail: string;
  actionType: 'clarify' | 'prepare' | 'apply' | 'explore_related' | 'assess';
}

export function computeNextMove(
  opp: Opportunity,
  report: FitAssessmentReport | null,
  prepStatuses: Record<string, string>,
  requirementLabels: string[],
  hasChanges: boolean
): NextMoveRecommendation {
  const isExpired =
    opp.status === 'archived' ||
    (Boolean(opp.deadline) && new Date(opp.deadline).getTime() < Date.now());

  if (isExpired) {
    return {
      title: 'This opportunity has closed',
      detail: 'Explore related active opportunities below instead of spending time on an archived listing.',
      actionType: 'explore_related',
    };
  }

  if (hasChanges) {
    return {
      title: 'Review recent listing updates',
      detail: 'The opportunity deadline or verification record was updated. Confirm the latest details before proceeding.',
      actionType: 'clarify',
    };
  }

  if (!report) {
    return {
      title: 'Run the My Fit Navigator',
      detail: 'Check how your current situation aligns with the mandatory requirements before preparing documents.',
      actionType: 'assess',
    };
  }

  const unansweredOrUnclear = report.evaluations.filter(
    (e) =>
      e.kind === 'mandatory' &&
      (e.state === 'Not answered' || e.state === 'Requires clarification')
  );

  if (unansweredOrUnclear.length > 0) {
    return {
      title: 'Clarify an open requirement first',
      detail: `${unansweredOrUnclear.length} mandatory ${
        unansweredOrUnclear.length === 1 ? 'condition needs' : 'conditions need'
      } clarification ("${unansweredOrUnclear[0].label}") before deciding whether to apply.`,
      actionType: 'clarify',
    };
  }

  if (report.outcome === 'POTENTIAL ELIGIBILITY GAP') {
    return {
      title: 'Review the eligibility conflict',
      detail: 'Your answers conflict with at least one mandatory criterion. Confirm whether any exceptions apply on the official portal, or explore related opportunities.',
      actionType: 'explore_related',
    };
  }

  const incompletePrepCount = requirementLabels.filter(
    (label) => prepStatuses[label] !== 'ready'
  ).length;

  if (incompletePrepCount > 0) {
    return {
      title: `Prepare ${incompletePrepCount} remaining ${
        incompletePrepCount === 1 ? 'item' : 'items'
      }`,
      detail: 'Your answers align with the mandatory requirements. Complete your preparation checklist below before opening the official portal.',
      actionType: 'prepare',
    };
  }

  return {
    title: 'Review official instructions and apply',
    detail: 'Your answers currently align with the published mandatory requirements and your preparation checklist is ready. Open the official application link to submit.',
    actionType: 'apply',
  };
}
