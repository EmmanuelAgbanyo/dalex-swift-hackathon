import React from 'react';
import {
  Compass,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  FileCheck2,
  Check,
} from 'lucide-react';
import { Opportunity } from '../../types/opportunity';
import { getStructuredEligibility } from '../../lib/eligibilityAdapter';
import { computeNextMove, FitAssessmentReport } from '../../lib/fitChecker';
import {
  JOURNEY_STAGES,
  JourneyStage,
  PrepStatus,
} from '../../hooks/useOpportunityWorkspace';

interface ReadinessStudioProps {
  opportunity: Opportunity;
  report: FitAssessmentReport | null;
  journeyStage: JourneyStage;
  prepStatuses: Record<string, PrepStatus>;
  changeNotices: string[];
  onJourneyChange: (stage: JourneyStage) => void;
  onPrepStatusChange: (label: string, status: PrepStatus) => void;
  onReset: () => void;
}

const LINEAR_STAGES = JOURNEY_STAGES.filter(
  (s) => s.id !== 'completed_or_paused'
);

export const ReadinessStudio: React.FC<ReadinessStudioProps> = ({
  opportunity,
  report,
  journeyStage,
  prepStatuses,
  changeNotices,
  onJourneyChange,
  onPrepStatusChange,
  onReset,
}) => {
  const structured = getStructuredEligibility(opportunity);
  const reqLabels = structured.applicationRequirements.map((r) => r.label);
  const nextMove = computeNextMove(
    opportunity,
    report,
    prepStatuses,
    reqLabels,
    changeNotices.length > 0
  );

  const clarifyItems = [
    ...structured.mandatoryCriteria
      .filter((c) => c.isAmbiguous)
      .map((c) => c.label),
    ...(report?.evaluations
      .filter(
        (e) =>
          e.kind === 'mandatory' &&
          (e.state === 'Requires clarification' || e.state === 'Not answered')
      )
      .map((e) => e.label) ?? []),
  ];
  const uniqueClarify = Array.from(new Set(clarifyItems));

  const readyCount = reqLabels.filter((l) => prepStatuses[l] === 'ready').length;
  const activeStageIdx = LINEAR_STAGES.findIndex((s) => s.id === journeyStage);
  const isPausedOrDone = journeyStage === 'completed_or_paused';

  return (
    <section
      aria-labelledby="readiness-studio-heading"
      className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-7"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C4934D]">
            Readiness Workspace
          </p>
          <h2
            id="readiness-studio-heading"
            className="text-xl font-bold text-[#202824]"
          >
            Your Next Move &amp; Preparation
          </h2>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5550] hover:text-[#183D32]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset progress</span>
        </button>
      </div>

      {/* YOUR NEXT MOVE (Single focused callout) */}
      <div className="rounded-xl bg-[#183D32] text-[#F7F6F0] p-5 space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4934D] flex items-center gap-1.5">
          <Compass className="h-3.5 w-3.5" />
          <span>Your Next Move</span>
        </p>
        <h3 className="text-base font-bold text-white">{nextMove.title}</h3>
        <p className="text-sm text-white/85 leading-relaxed">{nextMove.detail}</p>
      </div>

      {/* MY OPPORTUNITY JOURNEY (Clean Horizontal Progress Stepper) */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5550]">
            Your Progress (Saved on this device)
          </h3>
          <button
            type="button"
            onClick={() =>
              onJourneyChange(isPausedOrDone ? 'discovered' : 'completed_or_paused')
            }
            className={`text-xs font-semibold underline-offset-4 hover:underline ${
              isPausedOrDone ? 'text-[#183D32] font-bold' : 'text-[#4A5550]'
            }`}
          >
            {isPausedOrDone
              ? 'Resume tracking'
              : 'Mark completed / no longer pursuing'}
          </button>
        </div>

        <div className="overflow-x-auto pb-1">
          <ol className="grid grid-cols-3 sm:grid-cols-6 gap-2 min-w-[420px]">
            {LINEAR_STAGES.map((stage, idx) => {
              const isCurrent = stage.id === journeyStage;
              const isCompleted =
                !isPausedOrDone && activeStageIdx > idx;
              return (
                <li key={stage.id}>
                  <button
                    type="button"
                    onClick={() => onJourneyChange(stage.id)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className="w-full text-left group space-y-1.5 focus-visible:outline-none"
                  >
                    <div
                      className={`h-1.5 w-full rounded-full transition-colors ${
                        isCurrent
                          ? 'bg-[#183D32]'
                          : isCompleted
                            ? 'bg-[#183D32]/45'
                            : 'bg-[#E5E8E3] group-hover:bg-[#183D32]/25'
                      }`}
                    />
                    <span
                      className={`flex items-center gap-1 text-[11px] leading-tight ${
                        isCurrent
                          ? 'font-bold text-[#183D32]'
                          : isCompleted
                            ? 'font-medium text-[#202824]'
                            : 'font-medium text-[#4A5550]'
                      }`}
                    >
                      {isCompleted && <Check className="h-3 w-3 text-[#183D32] shrink-0" />}
                      <span className="truncate">{stage.label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* PREPARATION CHECKLIST & CLARIFICATIONS (Compact, zero empty boxes) */}
      <div className="border-t border-[#E5E8E3] pt-5 space-y-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5550] flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-[#183D32]" />
              <span>Preparation Checklist</span>
            </h3>
            {reqLabels.length > 0 && (
              <span className="text-xs font-semibold text-[#183D32]">
                {readyCount} of {reqLabels.length} ready
              </span>
            )}
          </div>

          {reqLabels.length === 0 ? (
            <p className="text-sm text-[#4A5550]">
              No specific submission documents were listed in the summary — review the official application form for required uploads.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E8E3] border-y border-[#E5E8E3]">
              {reqLabels.map((label) => {
                const status = prepStatuses[label] || 'outstanding';
                return (
                  <li
                    key={label}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <span className="text-sm font-medium text-[#202824]">
                      {label}
                    </span>
                    <div className="inline-flex rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] p-0.5">
                      {(
                        [
                          { id: 'outstanding', label: 'To do' },
                          { id: 'needs_attention', label: 'Review' },
                          { id: 'ready', label: 'Ready' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onPrepStatusChange(label, opt.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                            status === opt.id
                              ? opt.id === 'ready'
                                ? 'bg-[#183D32] text-white'
                                : opt.id === 'needs_attention'
                                  ? 'bg-[#FEF3C7] text-[#92400E]'
                                  : 'bg-white text-[#202824] shadow-2xs'
                              : 'text-[#4A5550] hover:text-[#202824]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Clarifications (compact single-line when none) */}
        <div className="flex items-start gap-2.5 text-sm">
          {uniqueClarify.length === 0 ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-[#183D32] shrink-0 mt-0.5" />
              <p className="text-[#4A5550]">
                No open eligibility clarifications flagged.
              </p>
            </>
          ) : (
            <>
              <HelpCircle className="h-4 w-4 text-[#C4934D] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-[#202824]">
                  Items to clarify before applying:
                </p>
                <ul className="list-disc list-inside text-xs text-[#92400E] space-y-0.5">
                  {uniqueClarify.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
