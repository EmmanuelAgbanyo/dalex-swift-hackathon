import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ClipboardList,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Shield,
  Calendar,
  Award,
  FileCheck2,
} from 'lucide-react';
import { Opportunity } from '../../types/opportunity';
import {
  AssessmentState,
  assessOpportunityFit,
  buildFitQuestions,
  FitAnswers,
  FitAssessmentReport,
} from '../../lib/fitChecker';
import { getStructuredEligibility } from '../../lib/eligibilityAdapter';
import { getSafeHref } from '../../lib/sanitize';
import { useDesk } from '../../context/DeskContext';
import { PrepStatus } from '../../hooks/useOpportunityWorkspace';

interface FitCheckerProps {
  opportunity: Opportunity;
  prepStatuses?: Record<string, PrepStatus>;
  onPrepStatusChange?: (label: string, status: PrepStatus) => void;
  onReportChange?: (report: FitAssessmentReport | null) => void;
}

function stateBadgeStyle(state: AssessmentState): string {
  switch (state) {
    case 'Meets requirement':
    case 'Preferred qualification satisfied':
      return 'bg-[#E8EEE8] text-[#183D32] border border-[#183D32]/25';
    case 'Does not meet requirement':
      return 'bg-[#FEF2F2] text-[#B91C1C] border border-[#B91C1C]/30';
    default:
      return 'bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/40';
  }
}

function StateIcon({ state }: { state: AssessmentState }) {
  if (state === 'Meets requirement' || state === 'Preferred qualification satisfied') {
    return <CheckCircle2 className="h-4 w-4 text-[#183D32] shrink-0" />;
  }
  if (state === 'Does not meet requirement') {
    return <AlertCircle className="h-4 w-4 text-[#B91C1C] shrink-0" />;
  }
  return <HelpCircle className="h-4 w-4 text-[#92400E] shrink-0" />;
}

export const FitChecker: React.FC<FitCheckerProps> = ({
  opportunity,
  prepStatuses = {},
  onPrepStatusChange,
  onReportChange,
}) => {
  const { isSaved, toggleSaveOpportunity } = useDesk();
  const questions = useMemo(() => buildFitQuestions(opportunity), [opportunity]);
  const structured = useMemo(
    () => getStructuredEligibility(opportunity),
    [opportunity]
  );

  const [step, setStep] = useState<'intro' | 'questions' | 'report'>('intro');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<FitAnswers>({});
  const [report, setReport] = useState<FitAssessmentReport | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const saved = isSaved(opportunity.id);
  const currentQuestion = questions[currentIndex];
  const estMinutes = Math.max(1, Math.ceil(questions.length * 0.25));

  const publishReport = (nextReport: FitAssessmentReport | null) => {
    setReport(nextReport);
    onReportChange?.(nextReport);
  };

  const handleStart = () => {
    if (questions.length === 0) {
      publishReport(assessOpportunityFit(opportunity, {}));
      setStep('report');
      return;
    }
    setCurrentIndex(0);
    setStep('questions');
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      publishReport(assessOpportunityFit(opportunity, answers));
      setStep('report');
    }
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    } else {
      setStep('intro');
    }
  };

  const handleReassess = () => {
    setAnswers({});
    publishReport(null);
    setCurrentIndex(0);
    setStep('intro');
  };

  const handleSave = async () => {
    setSaveNotice(null);
    try {
      await toggleSaveOpportunity(opportunity);
      setSaveNotice(
        saved
          ? 'Removed from My Desk.'
          : 'Deadline saved to My Desk (this browser session).'
      );
    } catch (err) {
      setSaveNotice((err as Error).message);
    }
  };

  const mandatoryEvals = report?.evaluations.filter((e) => e.kind === 'mandatory') ?? [];
  const preferredEvals = report?.evaluations.filter((e) => e.kind === 'preferred') ?? [];

  return (
    <section
      id="fit-checker"
      aria-labelledby="fit-checker-heading"
      className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EEE8] text-[#183D32]">
            <ClipboardList className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4934D]">
              My Fit Navigator
            </p>
            <h2 id="fit-checker-heading" className="text-lg font-extrabold text-[#202824]">
              Eligibility, Competitiveness &amp; Readiness
            </h2>
          </div>
        </div>

        {step !== 'intro' && (
          <button
            type="button"
            onClick={handleReassess}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5550] hover:text-[#183D32]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Clear responses</span>
          </button>
        )}
      </div>

      {/* STEP 1: INTRODUCTION */}
      {step === 'intro' && (
        <div className="op-fade-in rounded-2xl bg-[#F7F6F0] border border-[#E5E8E3] p-5 sm:p-6 space-y-4">
          <h3 className="text-xl font-extrabold text-[#202824]">
            Let’s understand how this opportunity aligns with you.
          </h3>
          <p className="text-sm text-[#4A5550] leading-relaxed">
            Explore the requirements, understand your position and discover what you may need to do next.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-white border border-[#E5E8E3] p-3">
              <p className="font-bold text-[#202824]">
                {questions.length} focused {questions.length === 1 ? 'question' : 'questions'}
              </p>
              <p className="text-[#4A5550] mt-0.5">Derived from published criteria</p>
            </div>
            <div className="rounded-xl bg-white border border-[#E5E8E3] p-3">
              <p className="font-bold text-[#202824]">~{estMinutes} min • No sign-up</p>
              <p className="text-[#4A5550] mt-0.5">Starts immediately for guests</p>
            </div>
            <div className="rounded-xl bg-white border border-[#E5E8E3] p-3">
              <p className="font-bold text-[#202824] inline-flex items-center gap-1">
                <Shield className="h-3.5 w-3.5 text-[#183D32]" />
                <span>Client-side only</span>
              </p>
              <p className="text-[#4A5550] mt-0.5">Answers are not uploaded or shared</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="op-btn op-btn-lift inline-flex items-center gap-2 rounded-xl bg-[#183D32] text-[#F7F6F0] px-6 py-3 text-sm font-bold hover:bg-[#122e25] min-h-[48px]"
          >
            <span>Start assessment</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* STEP 2: DYNAMIC QUESTIONS */}
      {step === 'questions' && currentQuestion && (
        <div
          key={currentQuestion.id}
          className="op-fade-in rounded-2xl bg-[#F7F6F0] border border-[#E5E8E3] p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#4A5550]">
              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span>
                {Math.round(((currentIndex + 1) / questions.length) * 100)}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E5E8E3] overflow-hidden">
              <div
                className="h-full bg-[#183D32] transition-all duration-300 ease-out"
                style={{
                  width: `${((currentIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-bold text-[#202824]">
              {currentQuestion.prompt}
            </h3>
            {currentQuestion.helperText && (
              <p className="text-xs text-[#4A5550]">{currentQuestion.helperText}</p>
            )}
          </div>

          {(currentQuestion.inputType === 'radio' ||
            currentQuestion.inputType === 'yes_no') &&
            currentQuestion.options && (
              <div className="space-y-2" role="radiogroup" aria-label={currentQuestion.prompt}>
                {currentQuestion.options.map((opt) => {
                  const selected = answers[currentQuestion.id] === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors min-h-[48px] ${
                        selected
                          ? 'border-[#183D32] bg-[#E8EEE8]/70 font-semibold'
                          : 'border-[#E5E8E3] bg-white hover:border-[#183D32]/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name={currentQuestion.id}
                        value={opt.value}
                        checked={selected}
                        onChange={(e) =>
                          setAnswers((p) => ({
                            ...p,
                            [currentQuestion.id]: e.target.value,
                          }))
                        }
                        className="accent-[#183D32] h-4 w-4"
                      />
                      <span className="text-sm text-[#202824]">{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            )}

          {currentQuestion.inputType === 'select' && currentQuestion.options && (
            <select
              aria-label={currentQuestion.prompt}
              value={answers[currentQuestion.id] || ''}
              onChange={(e) =>
                setAnswers((p) => ({
                  ...p,
                  [currentQuestion.id]: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#E5E8E3] bg-white px-3.5 py-3 text-sm min-h-[48px]"
            >
              <option value="">Select an option...</option>
              {currentQuestion.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          {currentQuestion.inputType === 'number' && (
            <div className="space-y-2">
              <input
                type="number"
                min={14}
                max={70}
                aria-label={currentQuestion.prompt}
                placeholder="Enter age in years"
                value={
                  answers[currentQuestion.id] === 'not_sure'
                    ? ''
                    : answers[currentQuestion.id] || ''
                }
                onChange={(e) =>
                  setAnswers((p) => ({
                    ...p,
                    [currentQuestion.id]: e.target.value,
                  }))
                }
                className="w-full sm:w-56 rounded-xl border border-[#E5E8E3] bg-white px-3.5 py-3 text-sm min-h-[48px]"
              />
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((p) => ({ ...p, [currentQuestion.id]: 'not_sure' }))
                  }
                  className="text-xs font-semibold text-[#4A5550] underline"
                >
                  Prefer not to answer / Not sure
                </button>
              </div>
            </div>
          )}

          {currentQuestion.inputType === 'text' && (
            <div className="space-y-2">
              <input
                type="text"
                aria-label={currentQuestion.prompt}
                placeholder="e.g. Engineering, ICT, Business"
                value={
                  answers[currentQuestion.id] === 'not_sure'
                    ? ''
                    : answers[currentQuestion.id] || ''
                }
                onChange={(e) =>
                  setAnswers((p) => ({
                    ...p,
                    [currentQuestion.id]: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#E5E8E3] bg-white px-3.5 py-3 text-sm min-h-[48px]"
              />
              <button
                type="button"
                onClick={() =>
                  setAnswers((p) => ({ ...p, [currentQuestion.id]: 'not_sure' }))
                }
                className="text-xs font-semibold text-[#4A5550] underline"
              >
                Not sure / Prefer not to answer
              </button>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleBack}
              className="op-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E5E8E3] bg-white px-4 py-2.5 text-sm font-semibold text-[#202824] hover:bg-[#E8EEE8] min-h-[44px]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="op-btn op-btn-lift inline-flex items-center gap-1.5 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-sm font-bold hover:bg-[#122e25] min-h-[44px]"
            >
              <span>
                {currentIndex < questions.length - 1
                  ? 'Next question'
                  : 'View Fit Report'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* THREE INDEPENDENT ASSESSMENT SECTIONS */}
      {step === 'report' && report && (
        <div className="op-fade-up space-y-6">
          {/* SECTION 1: YOUR ELIGIBILITY */}
          <div className="space-y-3">
            <div
              className={`rounded-2xl border p-5 space-y-2 ${
                report.outcome === 'POTENTIAL FIT'
                  ? 'bg-[#E8EEE8] border-[#183D32]/35'
                  : report.outcome === 'NEEDS CLARIFICATION'
                    ? 'bg-[#FEF3C7]/70 border-[#F59E0B]/40'
                    : 'bg-[#FEF2F2] border-[#B91C1C]/35'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#202824]">
                  1. Your Eligibility (Mandatory Criteria)
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    report.deadlineStatus.isOpen
                      ? 'bg-[#183D32] text-[#F7F6F0]'
                      : 'bg-[#B91C1C] text-white'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Deadline: {report.deadlineStatus.label}</span>
                </span>
              </div>
              <h3 className="text-xl font-extrabold text-[#202824]">
                {report.headline}
              </h3>
              <p className="text-sm text-[#202824]/90">{report.summary}</p>
            </div>

            <ul className="space-y-2">
              {mandatoryEvals.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0]/70 p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StateIcon state={ev.state} />
                      <span className="text-sm font-bold text-[#202824]">
                        {ev.label}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${stateBadgeStyle(
                        ev.state
                      )}`}
                    >
                      {ev.state}
                    </span>
                  </div>
                  <p className="text-xs text-[#202824]">{ev.explanation}</p>
                  <p className="text-[11px] text-[#4A5550] italic">
                    Source: “{ev.sourceReference}”
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* SECTION 2: UNDERSTANDING YOUR COMPETITIVENESS */}
          <div className="rounded-2xl border border-[#E5E8E3] bg-[#F7F6F0]/70 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#C4934D]" />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#202824]">
                2. Understanding Your Competitiveness
              </h3>
            </div>
            {preferredEvals.length === 0 ? (
              <p className="text-sm text-[#4A5550]">
                The provider has not published detailed selection rubrics or preferred qualifications beyond baseline eligibility. Meeting mandatory criteria does not guarantee selection.
              </p>
            ) : (
              <ul className="space-y-2">
                {preferredEvals.map((ev) => (
                  <li
                    key={ev.id}
                    className="rounded-xl border border-[#E5E8E3] bg-white p-3.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#202824]">
                        {ev.label}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${stateBadgeStyle(
                          ev.state
                        )}`}
                      >
                        {ev.state}
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5550]">{ev.explanation}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* SECTION 3: YOUR APPLICATION READINESS */}
          <div className="rounded-2xl border border-[#E5E8E3] bg-[#F7F6F0]/70 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#183D32]" />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#202824]">
                3. Your Application Readiness
              </h3>
            </div>

            {structured.applicationRequirements.length === 0 ? (
              <p className="text-sm text-[#4A5550]">
                No specific submission documents were extracted from the listing summary. Review the official portal instructions before starting.
              </p>
            ) : (
              <ul className="space-y-2">
                {structured.applicationRequirements.map((req) => {
                  const status = prepStatuses[req.label] || 'outstanding';
                  return (
                    <li
                      key={req.label}
                      className="rounded-xl border border-[#E5E8E3] bg-white p-3.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#202824]">
                          {req.label}
                        </p>
                        {req.sourceReference && (
                          <p className="text-[11px] text-[#4A5550]">
                            {req.sourceReference}
                          </p>
                        )}
                      </div>
                      {onPrepStatusChange && (
                        <div className="flex gap-1">
                          {(
                            [
                              { id: 'ready', label: 'Ready' },
                              { id: 'needs_attention', label: 'Needs attention' },
                              { id: 'outstanding', label: 'Outstanding' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onPrepStatusChange(req.label, opt.id)}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                status === opt.id
                                  ? opt.id === 'ready'
                                    ? 'bg-[#183D32] text-[#F7F6F0]'
                                    : opt.id === 'needs_attention'
                                      ? 'bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]'
                                      : 'bg-[#E5E8E3] text-[#202824]'
                                  : 'bg-[#F7F6F0] text-[#4A5550] hover:bg-[#E8EEE8]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <p className="text-xs text-[#4A5550] leading-relaxed">
            {report.disclaimer}
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {questions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCurrentIndex(0);
                  setStep('questions');
                }}
                className="op-btn rounded-xl border border-[#E5E8E3] bg-white px-4 py-2.5 text-xs font-bold text-[#202824] hover:bg-[#E8EEE8] min-h-[42px]"
              >
                Review answers
              </button>
            )}
            <button
              type="button"
              onClick={handleReassess}
              className="op-btn rounded-xl border border-[#E5E8E3] bg-white px-4 py-2.5 text-xs font-bold text-[#202824] hover:bg-[#E8EEE8] min-h-[42px]"
            >
              Reassess
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="op-btn inline-flex items-center gap-1.5 rounded-xl border border-[#183D32]/30 bg-[#E8EEE8] px-4 py-2.5 text-xs font-bold text-[#183D32] min-h-[42px]"
            >
              {saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              <span>{saved ? 'Saved' : 'Save opportunity'}</span>
            </button>
            <a
              href={getSafeHref(opportunity.officialUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="op-btn op-btn-lift inline-flex items-center gap-1.5 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-xs font-bold hover:bg-[#122e25] min-h-[42px]"
            >
              <span>Open official application</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {saveNotice && (
            <p className="text-xs font-semibold text-[#183D32]">{saveNotice}</p>
          )}
        </div>
      )}
    </section>
  );
};
