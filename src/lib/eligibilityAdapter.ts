import {
  ApplicationRequirement,
  MandatoryCriterion,
  Opportunity,
  PreferredCriterion,
  StructuredEligibility,
} from '../types/opportunity';

/**
 * Normalizes any Opportunity (legacy `eligibility[]` or rich `structuredEligibility`)
 * into separated Mandatory Criteria, Preferred Criteria, and Application Requirements
 * without inventing missing rules.
 */
export function getStructuredEligibility(opp: Opportunity): StructuredEligibility {
  if (opp.structuredEligibility) {
    return opp.structuredEligibility;
  }

  const mandatoryCriteria: MandatoryCriterion[] = [];
  const preferredCriteria: PreferredCriterion[] = [];

  opp.eligibility.forEach((rule, index) => {
    const isPreferred =
      /preferred|priority|recommended|advantage/i.test(rule.label) ||
      /preferred|priority|recommended/i.test(rule.sourceExcerpt);

    const isAmbiguous =
      rule.field === 'other' ||
      /equivalent|demonstrate|varies|contact/i.test(rule.sourceExcerpt);

    if (isPreferred) {
      preferredCriteria.push({
        id: `${opp.id}-pref-${index}`,
        label: rule.label,
        description: rule.label,
        criterionType: rule.field,
        operator: rule.operator,
        expectedValue: rule.value,
        sourceReference: rule.sourceExcerpt,
      });
    } else {
      mandatoryCriteria.push({
        id: `${opp.id}-mand-${index}`,
        label: rule.label,
        description: rule.label,
        criterionType: rule.field,
        operator: rule.operator,
        expectedValue: rule.value,
        sourceReference: rule.sourceExcerpt,
        isAmbiguous,
      });
    }
  });

  // Extract only explicitly mentioned submission items from description/excerpts
  const combined = `${opp.description} ${opp.eligibility.map((e) => e.sourceExcerpt).join(' ')}`;
  const applicationRequirements: ApplicationRequirement[] = [];
  const candidates: Array<{ pattern: RegExp; label: string }> = [
    { pattern: /wassce/i, label: 'WASSCE results' },
    { pattern: /transcript/i, label: 'Academic transcript' },
    { pattern: /admission letter/i, label: 'Admission letter' },
    { pattern: /\bcv\b|resume/i, label: 'Curriculum Vitae (CV)' },
    { pattern: /statement of purpose|essay/i, label: 'Statement of purpose / essay' },
    { pattern: /portfolio/i, label: 'Work or project portfolio' },
    { pattern: /reference letter|recommendation/i, label: 'Reference letter' },
  ];

  for (const c of candidates) {
    if (c.pattern.test(combined)) {
      applicationRequirements.push({
        label: c.label,
        sourceReference: 'Mentioned in published opportunity description',
      });
    }
  }

  return {
    mandatoryCriteria,
    preferredCriteria,
    applicationRequirements,
  };
}
