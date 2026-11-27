import React, { useState } from 'react';
import { MessageSquare, Flag, BadgeCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Opportunity } from '../../types/opportunity';
import { useDesk } from '../../context/DeskContext';

interface QuestionListProps {
  opportunity: Opportunity;
}

export const QuestionList: React.FC<QuestionListProps> = ({ opportunity }) => {
  const {
    role,
    userId,
    guestDisplayName,
    setGuestDisplayName,
    questions,
    submitQuestion,
    submitScamReport,
  } = useDesk();
  const [questionText, setQuestionText] = useState('');
  const [guestName, setGuestName] = useState(guestDisplayName);
  const [qStatus, setQStatus] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const visibleQuestions = questions.filter(
    (q) =>
      q.opportunityId === opportunity.id &&
      (q.status === 'approved' || q.authorId === userId || role === 'editor' || role === 'admin')
  );

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitQuestion(opportunity.id, questionText, guestName);
      setQuestionText('');
      setQStatus('Question submitted for editor review before appearing publicly.');
    } catch (err) {
      setQStatus((err as Error).message);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitScamReport(opportunity, reportReason);
      setReportReason('');
      setShowReport(false);
      setReportStatus('Scam report sent to the Editor Desk queue. Thank you.');
    } catch (err) {
      setReportStatus((err as Error).message);
    }
  };

  return (
    <section
      aria-labelledby="qa-heading"
      className="rounded-xl border border-[#DCDAD0] bg-white p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-[#0F6E4A]" />
          <h2 id="qa-heading" className="text-base font-bold text-[#111814]">
            Questions &amp; Official Answers
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowReport((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2] min-h-[40px]"
        >
          <Flag className="h-3.5 w-3.5" />
          <span>Report as Scam</span>
        </button>
      </div>

      {reportStatus && (
        <p className="rounded-lg bg-[#ECFDF5] border border-[#0F6E4A]/30 p-3 text-xs font-semibold text-[#0F6E4A]">
          {reportStatus}
        </p>
      )}

      {showReport && (
        <form
          onSubmit={handleReportSubmit}
          className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2]/60 p-4 space-y-2.5"
        >
          <p className="text-xs font-bold text-[#B91C1C]">
            Flag this listing for the Editor Desk
          </p>
          {role === 'public' ? (
            <p className="text-xs text-[#4A5550]">
              Please{' '}
              <Link to="/sign-in" className="font-bold underline text-[#111814]">
                sign in as a member
              </Link>{' '}
              to submit a scam report.
            </p>
          ) : (
            <>
              <textarea
                rows={2}
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="e.g. Asked for MoMo payment, broken link, or fake contact..."
                className="w-full rounded-lg border border-[#C7C4B8] bg-white p-2.5 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#B91C1C] text-white px-4 py-2 text-xs font-bold min-h-[40px]"
                >
                  Submit Report
                </button>
                <button
                  type="button"
                  onClick={() => setShowReport(false)}
                  className="rounded-lg border border-[#C7C4B8] bg-white px-3 py-2 text-xs font-semibold min-h-[40px]"
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </form>
      )}

      {visibleQuestions.length === 0 ? (
        <p className="text-sm text-[#4A5550]">
          No questions yet. Ask one below to help other applicants.
        </p>
      ) : (
        <ul className="space-y-3">
          {visibleQuestions.map((q) => (
            <li
              key={q.id}
              className="rounded-lg border border-[#ECEAE2] bg-[#F5F4EE]/60 p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[#111814]">{q.text}</p>
                {q.status === 'pending' && (
                  <span className="shrink-0 rounded bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#92400E]">
                    Pending review
                  </span>
                )}
              </div>
              {q.answer && (
                <div className="rounded-md bg-white border border-[#DCDAD0] p-2.5 text-sm text-[#111814]">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F6E4A] mb-1">
                    <BadgeCheck className="h-4 w-4" />
                    <span>
                      {q.answer.isOfficial ? 'Official Desk Answer' : 'Editor Answer'}
                    </span>
                  </div>
                  <p>{q.answer.text}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleQuestionSubmit} className="pt-2 border-t border-[#E5E8E3] space-y-2.5">
        <label htmlFor="ask-question" className="block text-xs font-bold text-[#202824]">
          Have something to add? Ask a question (no sign-up required)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          {role === 'public' && (
            <input
              type="text"
              aria-label="Your guest display name"
              value={guestName}
              onChange={(e) => {
                setGuestName(e.target.value);
                setGuestDisplayName(e.target.value);
              }}
              placeholder="Guest Explorer"
              className="sm:w-44 rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
            />
          )}
          <input
            id="ask-question"
            type="text"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="e.g. Are final-year HND students eligible?"
            className="flex-1 rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#183D32] text-[#F7F6F0] px-4 py-2.5 text-sm font-bold hover:bg-[#122e25] min-h-[44px]"
          >
            Post contribution
          </button>
        </div>
        {qStatus && <p className="text-xs font-medium text-[#183D32]">{qStatus}</p>}
      </form>
    </section>
  );
};
