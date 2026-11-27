import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Liquid } from 'liquid-gooey';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Bookmark,
  BookmarkCheck,
  CalendarPlus,
  MessageSquare,
  ArrowRight,
  ClipboardCheck,
} from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { ProofCard } from '../components/opportunities/ProofCard';
import { FitChecker } from '../components/opportunities/FitChecker';
import { ReadinessStudio } from '../components/opportunities/ReadinessStudio';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { QuestionList } from '../components/opportunities/QuestionList';
import { EmptyState } from '../components/layout/EmptyState';
import { getSafeHref } from '../lib/sanitize';
import { getStructuredEligibility } from '../lib/eligibilityAdapter';
import { FitAssessmentReport } from '../lib/fitChecker';
import { useOpportunityWorkspace } from '../hooks/useOpportunityWorkspace';
import { downloadOpportunityIcs } from '../lib/ics';

type DetailTab = 'all' | 'overview' | 'eligibility' | 'conversations' | 'verification';

export const OpportunityDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    opportunities,
    conversations,
    questions,
    isSaved,
    toggleSaveOpportunity,
    lowData,
  } = useDesk();

  const [activeTab, setActiveTab] = useState<DetailTab>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [fitReport, setFitReport] = useState<FitAssessmentReport | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3500);
  };
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillRect, setPillRect] = useState<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: 96,
    height: 38,
  });

  useEffect(() => {
    const el = tabRefs.current[activeTab];
    if (el) {
      setPillRect({
        left: el.offsetLeft,
        top: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      });
    }
  }, [activeTab]);

  const opp = opportunities.find((o) => o.id === id);
  const fallbackOpp = opp || opportunities[0];
  const workspace = useOpportunityWorkspace(fallbackOpp);

  const structured = useMemo(
    () => (opp ? getStructuredEligibility(opp) : null),
    [opp]
  );

  const linkedThreads = useMemo(
    () =>
      opp
        ? conversations.filter(
            (c) => c.status === 'published' && c.opportunityId === opp.id
          )
        : [],
    [conversations, opp]
  );

  const approvedQCount = useMemo(
    () =>
      opp
        ? questions.filter((q) => q.opportunityId === opp.id && q.status === 'approved')
            .length
        : 0,
    [questions, opp]
  );

  const relatedOpportunities = useMemo(() => {
    if (!opp) return [];
    const now = Date.now();
    return opportunities
      .filter(
        (o) =>
          o.id !== opp.id &&
          o.status === 'published' &&
          new Date(o.deadline).getTime() >= now &&
          (o.category === opp.category || o.region === opp.region)
      )
      .slice(0, 3);
  }, [opportunities, opp]);

  if (!opp || !structured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
        <EmptyState
          title="Opportunity not found"
          description="This listing may have been removed or the link is incorrect."
          action={
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-sm font-bold"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to directory</span>
            </Link>
          }
        />
      </div>
    );
  }

  const deadlineMs = opp.deadline ? new Date(opp.deadline).getTime() : NaN;
  const hasValidDeadline = !Number.isNaN(deadlineMs);
  const isExpired =
    opp.status === 'archived' || (hasValidDeadline && deadlineMs < Date.now());
  const isRejected = opp.status === 'rejected';
  const daysLeft = hasValidDeadline
    ? Math.ceil((deadlineMs - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const isClosingSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;

  const saved = isSaved(opp.id);

  const handleCheckFitClick = () => {
    setActiveTab('all');
    setTimeout(() => {
      document.getElementById('fit-checker')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleSave = async () => {
    try {
      await toggleSaveOpportunity(opp);
      showToast(
        saved
          ? 'Removed from My Desk.'
          : 'Deadline saved to My Desk (this browser session).'
      );
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleDownloadCalendar = () => {
    downloadOpportunityIcs(opp);
    showToast('Calendar reminder (.ics) downloaded for your device.');
  };

  const showSection = (section: Exclude<DetailTab, 'all'>) =>
    activeTab === 'all' || activeTab === section;

  return (
    <div className="bg-[#F7F6F0] min-h-screen">
      {/* EDITORIAL HEADER */}
      <header className="bg-white border-b border-[#E5E8E3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-5">
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5550] hover:text-[#183D32]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Discover</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span className="uppercase tracking-wider text-[#C4934D] font-bold">
              {opp.category}
            </span>
            <span className="text-[#E5E8E3]">•</span>
            <span
              className={`inline-flex items-center gap-1 ${
                opp.proof.confidence === 'Verified'
                  ? 'text-[#183D32]'
                  : opp.proof.confidence === 'Partially verified'
                    ? 'text-[#92400E]'
                    : 'text-[#4A5550]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{opp.proof.confidence}</span>
            </span>
            {opp.proof.lastChecked && (
              <>
                <span className="text-[#E5E8E3]">•</span>
                <span className="text-[#4A5550]">
                  Checked{' '}
                  {new Date(opp.proof.lastChecked).toLocaleDateString('en-GH', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </>
            )}
          </div>

          <div className="max-w-4xl space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#202824] leading-tight">
              {opp.title}
            </h1>
            <p className="text-base sm:text-lg font-medium text-[#4A5550]">
              {opp.organisation}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#202824] pt-1">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#183D32]" />
              <span>{opp.isRemote ? 'Remote / Online' : opp.region}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="h-4 w-4 text-[#183D32]" />
              <span>
                {hasValidDeadline
                  ? `Closes ${new Date(opp.deadline).toLocaleDateString('en-GH', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}`
                  : 'Deadline not provided'}
              </span>
            </span>
            {isClosingSoon && !isExpired && (
              <span className="rounded-full bg-[#FEF2F2] border border-[#B91C1C]/30 px-2.5 py-0.5 text-xs font-semibold text-[#B91C1C]">
                {daysLeft === 0 ? 'Closes today' : `${daysLeft} days left`}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT + STICKY CONTEXTUAL RAIL */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
        {isExpired && (
          <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FEF3C7]/70 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#92400E] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[#92400E]">
                This opportunity has passed its deadline and was archived
              </p>
              <p className="text-xs text-[#78350F] mt-0.5">
                It no longer appears in active discovery. Check active listings for current openings.
              </p>
            </div>
          </div>
        )}

        {isRejected && (
          <div className="rounded-xl border border-[#B91C1C]/40 bg-[#FEF2F2] p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#B91C1C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[#B91C1C]">
                Scam Alert — Rejected by Desk Editors
              </p>
              <p className="text-xs text-[#7F1D1D] mt-0.5">
                {opp.scamAlertNote ||
                  'Do not send money or personal documents to this source.'}
              </p>
            </div>
          </div>
        )}

        {workspace.changeNotices.length > 0 && (
          <div className="rounded-xl border border-[#183D32]/25 bg-[#E8EEE8]/70 px-4 py-3 space-y-1">
            <p className="text-xs font-bold text-[#183D32]">
              Updates since your last visit
            </p>
            <ul className="list-disc list-inside text-xs text-[#202824] space-y-0.5">
              {workspace.changeNotices.map((notice, i) => (
                <li key={i}>{notice}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Section Tabs (with restrained Liquid Morph active indicator) */}
        <div
          className="relative border-b border-[#E5E8E3] pb-3"
          role="tablist"
          aria-label="Opportunity sections"
        >
          {!lowData && (
            <Liquid
              fill="#183D32"
              blur={4}
              contrast={18}
              className="pointer-events-none absolute inset-0"
            >
              <Liquid.Item
                effect="morph"
                morph={{ bounce: 0.15, contentBlur: 0 }}
                x={pillRect.left}
                y={pillRect.top}
                radius={8}
                style={{ width: pillRect.width, height: pillRect.height }}
              />
            </Liquid>
          )}

          <div className="relative z-10 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Sections' },
                { id: 'overview', label: 'Overview' },
                { id: 'eligibility', label: 'Eligibility & Fit' },
                {
                  id: 'conversations',
                  label: `Conversations (${linkedThreads.length + approvedQCount})`,
                },
                { id: 'verification', label: 'Verification Report' },
              ] as const
            ).map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold min-h-[38px] transition-colors ${
                    isSelected
                      ? lowData
                        ? 'bg-[#183D32] text-[#F7F6F0]'
                        : 'text-[#F7F6F0]'
                      : 'text-[#4A5550] hover:text-[#202824]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 8 COLS: CLEAN EDITORIAL FLOW */}
          <div className="lg:col-span-8 space-y-8">
            {/* OVERVIEW + STRUCTURED ELIGIBILITY IN ONE COHESIVE EDITORIAL DOCUMENT */}
            {(showSection('overview') || showSection('eligibility')) && (
              <article className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-8">
                {showSection('overview') && (
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <h2 className="text-xl font-bold text-[#202824]">
                        About this opportunity
                      </h2>
                      <p className="text-base text-[#202824] leading-relaxed">
                        {opp.plainSummary || opp.description}
                      </p>
                      {opp.plainSummary && opp.description !== opp.plainSummary && (
                        <p className="text-sm text-[#4A5550] leading-relaxed">
                          {opp.description}
                        </p>
                      )}
                    </div>

                    <dl className="divide-y divide-[#E5E8E3] border-y border-[#E5E8E3] text-sm">
                      <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                        <dt className="font-semibold text-[#4A5550]">What it offers</dt>
                        <dd className="sm:col-span-2 text-[#202824]">
                          {opp.whatParticipantsReceive ||
                            'Not specified separately — see full description or official portal.'}
                        </dd>
                      </div>
                      <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                        <dt className="font-semibold text-[#4A5550]">Intended for</dt>
                        <dd className="sm:col-span-2 text-[#202824]">
                          Stage: <span className="capitalize font-medium">{opp.level}</span> •{' '}
                          {opp.isFree ? 'Free to apply' : 'Fee disclosed on official source'}
                        </dd>
                      </div>
                      <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                        <dt className="font-semibold text-[#4A5550]">Location</dt>
                        <dd className="sm:col-span-2 text-[#202824]">
                          {opp.isRemote ? 'Remote / Online (Ghana eligible)' : opp.region}
                        </dd>
                      </div>
                      <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                        <dt className="font-semibold text-[#4A5550]">Closing date</dt>
                        <dd className="sm:col-span-2 font-medium text-[#202824]">
                          {hasValidDeadline
                            ? new Date(opp.deadline).toLocaleDateString('en-GH', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                              })
                            : 'Deadline not provided'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                {showSection('eligibility') && (
                  <div className="space-y-6 pt-2 border-t border-[#E5E8E3]">
                    <h2 className="text-xl font-bold text-[#202824]">
                      Eligibility &amp; Requirements
                    </h2>

                    <div className="space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#183D32]">
                        Mandatory Requirements
                      </h3>
                      {structured.mandatoryCriteria.length === 0 ? (
                        <p className="text-sm text-[#4A5550]">
                          No mandatory criteria extracted — check the official application page.
                        </p>
                      ) : (
                        <ul className="divide-y divide-[#E5E8E3] border-y border-[#E5E8E3]">
                          {structured.mandatoryCriteria.map((c) => (
                            <li key={c.id} className="py-3.5 flex items-start gap-3">
                              <CheckCircle2 className="h-4 w-4 text-[#183D32] shrink-0 mt-1" />
                              <div className="space-y-1">
                                <p className="text-sm font-semibold text-[#202824]">
                                  {c.label}
                                </p>
                                <p className="text-xs text-[#4A5550] italic">
                                  Source: “{c.sourceReference}”
                                </p>
                                {c.isAmbiguous && (
                                  <p className="text-xs font-medium text-[#92400E]">
                                    Clarification notice: Wording may allow equivalent exceptions — confirm on official portal.
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {structured.preferredCriteria.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#C4934D]">
                          Preferred Qualifications (Non-Mandatory)
                        </h3>
                        <ul className="space-y-2">
                          {structured.preferredCriteria.map((c) => (
                            <li key={c.id} className="text-sm text-[#202824]">
                              <span className="font-semibold">{c.label}</span>
                              <span className="block text-xs text-[#4A5550] italic">
                                Source: “{c.sourceReference}”
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5550]">
                        Application Submission Items
                      </h3>
                      {structured.applicationRequirements.length === 0 ? (
                        <p className="text-sm text-[#4A5550]">
                          Specific submission documents were not detailed in the summary — check the official application form.
                        </p>
                      ) : (
                        <ul className="list-disc list-inside space-y-1 text-sm text-[#202824]">
                          {structured.applicationRequirements.map((req, idx) => (
                            <li key={idx}>
                              <span className="font-medium">{req.label}</span>
                              {req.sourceReference && (
                                <span className="text-xs text-[#4A5550]">
                                  {' '}
                                  — {req.sourceReference}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </article>
            )}

            {showSection('eligibility') && !isRejected && (
              <>
                <FitChecker
                  opportunity={opp}
                  prepStatuses={workspace.prepStatuses}
                  onPrepStatusChange={workspace.setPrepStatus}
                  onReportChange={(r) => {
                    setFitReport(r);
                    if (r && workspace.journeyStage === 'discovered') {
                      workspace.setJourneyStage('checking_eligibility');
                    }
                  }}
                />

                <ReadinessStudio
                  opportunity={opp}
                  report={fitReport}
                  journeyStage={workspace.journeyStage}
                  prepStatuses={workspace.prepStatuses}
                  changeNotices={workspace.changeNotices}
                  onJourneyChange={workspace.setJourneyStage}
                  onPrepStatusChange={workspace.setPrepStatus}
                  onReset={() => {
                    workspace.resetWorkspace();
                    setFitReport(null);
                  }}
                />
              </>
            )}

            {showSection('verification') && <ProofCard proof={opp.proof} />}

            {showSection('conversations') && (
              <div className="space-y-6">
                {linkedThreads.length > 0 && (
                  <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-[#183D32]" />
                        <h2 className="text-lg font-bold text-[#202824]">
                          Community Discussions ({linkedThreads.length})
                        </h2>
                      </div>
                      <Link
                        to="/conversations"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#183D32] hover:underline"
                      >
                        <span>All conversations</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    <ul className="divide-y divide-[#E5E8E3] border-t border-[#E5E8E3]">
                      {linkedThreads.map((t) => (
                        <li key={t.id} className="py-4 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#4A5550]">
                            <span className="font-semibold text-[#183D32]">
                              {t.authorName}
                            </span>
                            <span>
                              {t.replyCount} replies • {t.helpfulCount} helpful
                            </span>
                          </div>
                          <Link
                            to="/conversations"
                            className="block text-sm font-bold text-[#202824] hover:text-[#183D32]"
                          >
                            {t.title}
                          </Link>
                          <p className="text-xs text-[#4A5550] line-clamp-2">{t.body}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <QuestionList opportunity={opp} />
              </div>
            )}
          </div>

          {/* RIGHT 4 COLS: RESTRAINED STICKY ACTION & SOURCE RAIL */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            {!isRejected && (
              <div className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-3">
                <button
                  type="button"
                  onClick={handleCheckFitClick}
                  className="op-btn op-btn-lift w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-3 text-sm font-bold hover:bg-[#122e25] min-h-[46px]"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>Check your fit</span>
                </button>

                <a
                  href={getSafeHref(opp.officialUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => workspace.setJourneyStage('link_opened')}
                  className="op-btn w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#183D32]/25 bg-[#F7F6F0] text-[#183D32] px-5 py-3 text-sm font-bold hover:bg-[#E8EEE8] min-h-[46px]"
                >
                  <span>View official application</span>
                  <ExternalLink className="h-4 w-4" />
                </a>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E8E3] px-3 py-2 text-xs font-semibold text-[#202824] hover:bg-[#F7F6F0] min-h-[40px]"
                  >
                    {saved ? (
                      <BookmarkCheck className="h-3.5 w-3.5 text-[#183D32]" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" />
                    )}
                    <span>{saved ? 'Saved' : 'Save deadline'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadCalendar}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E8E3] px-3 py-2 text-xs font-semibold text-[#202824] hover:bg-[#F7F6F0] min-h-[40px]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>Add (.ics)</span>
                  </button>
                </div>
              </div>
            )}

            {/* Source & Verification Summary */}
            <div className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4A5550]">
                Source &amp; Verification
              </p>

              <dl className="divide-y divide-[#E5E8E3] text-sm">
                <div className="py-2.5">
                  <dt className="text-xs text-[#4A5550]">Publishing organisation</dt>
                  <dd className="font-semibold text-[#202824] mt-0.5">
                    {opp.organisation}
                  </dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-xs text-[#4A5550]">Verification status</dt>
                  <dd className="font-semibold text-[#183D32] mt-0.5">
                    {opp.proof.confidence}
                  </dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-xs text-[#4A5550]">Last checked</dt>
                  <dd className="text-[#202824] mt-0.5">
                    {opp.proof.lastChecked
                      ? new Date(opp.proof.lastChecked).toLocaleDateString('en-GH', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Pending editorial review'}
                  </dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-xs text-[#4A5550]">Original source</dt>
                  <dd className="mt-0.5">
                    <a
                      href={getSafeHref(opp.sourceUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#183D32] hover:underline break-all"
                    >
                      <span>{opp.sourceUrl}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-xs text-[#4A5550]">Official application</dt>
                  <dd className="mt-0.5">
                    <a
                      href={getSafeHref(opp.officialUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#183D32] hover:underline break-all"
                    >
                      <span>{opp.officialUrl}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </dd>
                </div>
              </dl>

              <div className="pt-2 border-t border-[#E5E8E3] space-y-2">
                <p className="text-[11px] text-[#4A5550] leading-relaxed">
                  OPENPATH never collects personal documents or charges application fees.
                </p>
                <Link
                  to="/safety-check"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#183D32] hover:underline"
                >
                  <span>Check another link with Safety Check</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {/* RELATED ACTIVE OPPORTUNITIES */}
        {relatedOpportunities.length > 0 && (
          <section className="pt-8 border-t border-[#E5E8E3] space-y-5 pb-20 lg:pb-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#C4934D]">
                  Related Opportunities
                </p>
                <h2 className="text-xl font-bold text-[#202824]">
                  More active openings to explore
                </h2>
              </div>
              <Link
                to="/discover"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#183D32] hover:underline"
              >
                <span>Browse all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedOpportunities.map((rel) => (
                <OpportunityCard key={rel.id} opportunity={rel} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* MOBILE STICKY BOTTOM ACTION BAR */}
      {!isRejected && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E5E8E3] bg-[#F7F6F0]/95 backdrop-blur-md px-3 py-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={handleCheckFitClick}
            className="flex-1 rounded-xl bg-[#183D32] text-[#F7F6F0] px-3 py-2.5 text-xs font-bold min-h-[44px]"
          >
            Check your fit
          </button>
          <a
            href={getSafeHref(opp.officialUrl)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => workspace.setJourneyStage('link_opened')}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-[#183D32]/30 bg-white text-[#183D32] px-3 py-2.5 text-xs font-bold min-h-[44px]"
          >
            <span>Official link</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
      {/* CONFIRMATION TOAST */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="op-fade-up fixed bottom-20 left-4 lg:bottom-6 lg:left-6 z-50 inline-flex items-center gap-2 rounded-xl bg-[#183D32] text-[#F7F6F0] px-4 py-3 text-xs font-bold shadow-xl border border-white/15"
        >
          <CheckCircle2 className="h-4 w-4 text-[#C4934D] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
