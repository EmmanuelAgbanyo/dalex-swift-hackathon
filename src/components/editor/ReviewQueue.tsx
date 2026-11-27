import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { useDesk } from '../../context/DeskContext';
import { getSafeHref } from '../../lib/sanitize';

interface ReviewQueueProps {
  onInspectInVerification?: (opportunityId: string) => void;
}

export const ReviewQueue: React.FC<ReviewQueueProps> = ({
  onInspectInVerification,
}) => {
  const {
    opportunities,
    scamReports,
    questions,
    reviewListing,
    resolveScamReport,
    approveQuestion,
  } = useDesk();

  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [expandedDraftId, setExpandedDraftId] = useState<string | null>(null);

  const drafts = opportunities.filter((o) => o.status === 'draft');
  const pendingReports = scamReports.filter((r) => r.status === 'pending');
  const pendingQuestions = questions.filter((q) => q.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Drafts Queue */}
      <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#202824]">
            Draft Listings Queue ({drafts.length})
          </h2>
          <span className="text-xs text-[#4A5550]">
            Expand any draft to read full details, source excerpts, and scam flags before publishing.
          </span>
        </div>

        {drafts.length === 0 ? (
          <p className="text-sm text-[#4A5550]">No drafts waiting for review.</p>
        ) : (
          <ul className="space-y-3">
            {drafts.map((opp) => {
              const isExpanded = expandedDraftId === opp.id;
              return (
                <li
                  key={opp.id}
                  className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0]/70 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-base font-bold text-[#202824]">{opp.title}</p>
                      <p className="text-xs text-[#4A5550]">
                        {opp.organisation} • {opp.category} • {opp.region} • Level:{' '}
                        {opp.level} • Scam Risk: {opp.scamRisk.score}/100
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDraftId(isExpanded ? null : opp.id)
                        }
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5E8E3] bg-white px-3 py-2 text-xs font-bold text-[#202824] hover:bg-[#E8EEE8] min-h-[38px]"
                      >
                        <span>{isExpanded ? 'Hide Details' : 'Read Full Listing'}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          reviewListing({
                            opportunityId: opp.id,
                            action: 'approve_publish',
                            proof: {
                              ...opp.proof,
                              confidence: 'Partially verified',
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#183D32] text-[#F7F6F0] px-3 py-2 text-xs font-bold min-h-[38px]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve &amp; Publish</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          reviewListing({
                            opportunityId: opp.id,
                            action: 'reject',
                            scamAlertNote: 'Rejected from editor draft queue.',
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#B91C1C] text-white px-3 py-2 text-xs font-bold min-h-[38px]"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-[#202824]">
                    {opp.plainSummary || opp.description}
                  </p>

                  {/* Full Expanded Editorial View */}
                  {isExpanded && (
                    <div className="op-fade-in rounded-xl border border-[#E5E8E3] bg-white p-5 space-y-4 text-xs">
                      <div className="space-y-1">
                        <p className="font-bold uppercase tracking-wider text-[#4A5550]">
                          Full Description
                        </p>
                        <p className="text-sm text-[#202824] leading-relaxed">
                          {opp.description}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#E5E8E3] pt-3">
                        <div>
                          <p className="font-bold text-[#4A5550]">Deadline</p>
                          <p className="text-[#202824] mt-0.5">
                            {new Date(opp.deadline).toLocaleDateString('en-GH', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </p>
                        </div>
                        <div>
                          <p className="font-bold text-[#4A5550]">Cost &amp; Mode</p>
                          <p className="text-[#202824] mt-0.5">
                            {opp.isFree ? 'Free to apply' : 'Fee disclosed'} •{' '}
                            {opp.isRemote ? 'Remote / Online' : opp.region}
                          </p>
                        </div>
                        <div>
                          <p className="font-bold text-[#4A5550]">Official URL</p>
                          <a
                            href={getSafeHref(opp.officialUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#183D32] hover:underline break-all mt-0.5"
                          >
                            <span>{opp.officialUrl}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                        <div>
                          <p className="font-bold text-[#4A5550]">Source URL</p>
                          <a
                            href={getSafeHref(opp.sourceUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#183D32] hover:underline break-all mt-0.5"
                          >
                            <span>{opp.sourceUrl}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                      </div>

                      {opp.eligibility.length > 0 && (
                        <div className="border-t border-[#E5E8E3] pt-3 space-y-1.5">
                          <p className="font-bold uppercase tracking-wider text-[#4A5550]">
                            Extracted Eligibility &amp; Source Excerpts
                          </p>
                          <ul className="space-y-1.5">
                            {opp.eligibility.map((rule, idx) => (
                              <li
                                key={idx}
                                className="rounded-lg bg-[#F7F6F0] p-2.5 border border-[#E5E8E3]"
                              >
                                <p className="font-semibold text-[#202824]">
                                  {rule.label}
                                </p>
                                <p className="text-[#4A5550] italic mt-0.5">
                                  Source: “{rule.sourceExcerpt}”
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {opp.scamRisk.flags.length > 0 && (
                        <div className="border-t border-[#E5E8E3] pt-3 space-y-1.5">
                          <p className="font-bold uppercase tracking-wider text-[#B91C1C]">
                            Scam Risk Flags
                          </p>
                          <ul className="space-y-1.5">
                            {opp.scamRisk.flags.map((f, idx) => (
                              <li
                                key={idx}
                                className="rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/30 p-2.5 text-[#7F1D1D]"
                              >
                                <span className="font-bold">
                                  {f.type.replace('_', ' ').toUpperCase()}:
                                </span>{' '}
                                {f.explanation}
                                {f.excerpt && (
                                  <span className="block italic mt-0.5">
                                    “{f.excerpt}”
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="border-t border-[#E5E8E3] pt-3 flex flex-wrap gap-2">
                        {onInspectInVerification && (
                          <button
                            type="button"
                            onClick={() => onInspectInVerification(opp.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8EEE8] text-[#183D32] px-3 py-2 font-bold"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Open in Verification Workspace</span>
                          </button>
                        )}
                        <Link
                          to={`/opportunity/${opp.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E8E3] bg-white px-3 py-2 font-semibold text-[#202824] hover:bg-[#F7F6F0]"
                        >
                          <span>Preview Detail Page</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Scam Reports Queue */}
      <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-[#B91C1C]" />
          <h2 className="text-base font-bold text-[#202824]">
            Member Scam Reports ({pendingReports.length})
          </h2>
        </div>
        {pendingReports.length === 0 ? (
          <p className="text-sm text-[#4A5550]">No pending scam reports.</p>
        ) : (
          <ul className="space-y-3">
            {pendingReports.map((rep) => (
              <li
                key={rep.id}
                className="rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2]/60 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#202824]">
                    {rep.opportunityTitle}
                  </p>
                  <p className="text-xs text-[#7F1D1D] mt-0.5">
                    Reason: {rep.reason}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => resolveScamReport(rep.id, 'confirmed')}
                    className="rounded-lg bg-[#B91C1C] text-white px-3 py-2 text-xs font-bold min-h-[38px]"
                  >
                    Confirm Scam &amp; Take Down
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveScamReport(rep.id, 'dismissed')}
                    className="rounded-lg border border-[#E5E8E3] bg-white px-3 py-2 text-xs font-semibold min-h-[38px]"
                  >
                    Dismiss
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Pending Q&A Moderation */}
      <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-[#183D32]" />
          <h2 className="text-base font-bold text-[#202824]">
            Pending Q&amp;A Moderation ({pendingQuestions.length})
          </h2>
        </div>
        {pendingQuestions.length === 0 ? (
          <p className="text-sm text-[#4A5550]">No pending questions.</p>
        ) : (
          <ul className="space-y-3">
            {pendingQuestions.map((q) => (
              <li
                key={q.id}
                className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0]/60 p-4 space-y-2"
              >
                <p className="text-sm font-semibold text-[#202824]">{q.text}</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="Optional official desk answer..."
                    value={answerDrafts[q.id] || ''}
                    onChange={(e) =>
                      setAnswerDrafts((p) => ({ ...p, [q.id]: e.target.value }))
                    }
                    className="flex-1 rounded-lg border border-[#E5E8E3] bg-white px-3 py-2 text-xs min-h-[38px]"
                  />
                  <button
                    type="button"
                    onClick={() => approveQuestion(q.id, answerDrafts[q.id])}
                    className="rounded-lg bg-[#183D32] text-[#F7F6F0] px-4 py-2 text-xs font-bold min-h-[38px]"
                  >
                    Approve &amp; Publish
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
