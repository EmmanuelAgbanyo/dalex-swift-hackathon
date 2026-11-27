import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  SearchCheck,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import {
  SAFETY_CATEGORIES,
  SafetyCheckResult,
  SafetyRiskOutcome,
} from '../types/safetyCheck';
import { analyzeOpportunitySafety } from '../lib/safetyCheckClient';

const SAMPLE_CREDIBLE = `MTN Ghana Foundation Bright Scholarship 2026
Open to Ghanaian students admitted into public tertiary institutions across all 16 regions.
Covers tuition, accommodation, and book stipend. Priority fields include ICT, Engineering, Science, and Education.
Application is completely free. Deadline: 18 December 2026.
Apply only via the official portal: https://scholarship.mtn.com.gh/`;

const SAMPLE_FEE_SCAM = `URGENT: UN Youth Empowerment Grant Ghana 2026!
Guaranteed selection for GHS 12,000 cash support within 24 hours.
Send GHS 150 MoMo processing fee today to 024-000-0000 and email your details to un.ghana.grants@gmail.com.
Apply now: https://un-ghana-fast-grant.blogspot.com/`;

const SAMPLE_PIN_SCAM = `National Student Bursary Disbursement Notice
Your slot is approved. Confirm your identity immediately by replying with your Mobile Money PIN, portal password, and OTP verification code so we can credit your wallet.`;

function outcomeBannerStyle(outcome: SafetyRiskOutcome): string {
  switch (outcome) {
    case 'LOW APPARENT CONCERN':
      return 'bg-[#E8EEE8] border-[#183D32]/30 text-[#183D32]';
    case 'SOME WARNING SIGNS':
      return 'bg-[#FEF3C7] border-[#F59E0B]/50 text-[#92400E]';
    case 'ELEVATED CONCERN':
      return 'bg-[#FEF2F2] border-[#B91C1C]/40 text-[#B91C1C]';
    default:
      return 'bg-[#F3F4F6] border-[#D1D5DB] text-[#374151]';
  }
}

export const SafetyCheckPage: React.FC = () => {
  const [announcement, setAnnouncement] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [category, setCategory] = useState<string>('Scholarships');
  const [busy, setBusy] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SafetyCheckResult | null>(null);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  const SCAN_STEPS = [
    'Extracting opportunity fields and deadlines...',
    'Screening for financial, privacy, and communication warning signs...',
    'Organising verification guidance...',
  ];

  const handleAnalyse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (announcement.trim().length < 15 && !sourceUrl.trim()) {
      setError('Please paste an opportunity announcement or provide a source URL.');
      return;
    }
    setBusy(true);
    setScanStep(0);
    setError(null);
    const t1 = setTimeout(() => setScanStep(1), 350);
    const t2 = setTimeout(() => setScanStep(2), 750);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      const [res] = await Promise.all([
        analyzeOpportunitySafety({
          announcement,
          sourceUrl: sourceUrl || undefined,
          organisation: organisation || undefined,
          category,
        }),
        new Promise((r) => setTimeout(r, reduced ? 150 : 1100)),
      ]);
      setResult(res);
      setExpandedIdx(0);
    } catch (err) {
      setError((err as Error).message || 'Could not complete analysis. Please try again.');
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <section className="rounded-2xl bg-[#183D32] text-[#F7F6F0] p-6 sm:p-10 space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
          OPENPATH Opportunity Safety Check
        </p>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
          Before you apply, check it out.
        </h1>
        <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
          Found an opportunity somewhere? Examine its information, identify potential warning signs and understand what to verify before taking action.
        </p>
        <p className="text-xs text-white/75">
          This tool provides preliminary risk analysis for public information literacy — not an official authenticity certification. Submitted announcements are not stored publicly.
        </p>
      </section>

      {/* Input Form */}
      <form
        onSubmit={handleAnalyse}
        className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#202824]">
            Paste an opportunity announcement
          </h2>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAnnouncement(SAMPLE_CREDIBLE);
                setSourceUrl('https://scholarship.mtn.com.gh/');
                setOrganisation('MTN Ghana Foundation');
                setCategory('Scholarships');
              }}
              className="rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] px-2.5 py-1 text-[11px] font-semibold text-[#202824] hover:bg-[#E8EEE8]"
            >
              Sample: Credible
            </button>
            <button
              type="button"
              onClick={() => {
                setAnnouncement(SAMPLE_FEE_SCAM);
                setSourceUrl('https://un-ghana-fast-grant.blogspot.com/');
                setOrganisation('UN Youth Empowerment Desk');
                setCategory('Funding');
              }}
              className="rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] px-2.5 py-1 text-[11px] font-semibold text-[#202824] hover:bg-[#E8EEE8]"
            >
              Sample: Fee Warning
            </button>
            <button
              type="button"
              onClick={() => {
                setAnnouncement(SAMPLE_PIN_SCAM);
                setSourceUrl('');
                setOrganisation('');
                setCategory('Funding');
              }}
              className="rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] px-2.5 py-1 text-[11px] font-semibold text-[#202824] hover:bg-[#E8EEE8]"
            >
              Sample: PIN Request
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="safety-announcement"
            className="block text-xs font-semibold text-[#202824] mb-1.5"
          >
            Announcement text (WhatsApp message, social post, or webpage text)
          </label>
          <textarea
            id="safety-announcement"
            rows={6}
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="Paste the full announcement here. Never enter your passwords, MoMo PINs, or national ID numbers."
            className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-3.5 text-sm leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="safety-url"
              className="block text-xs font-semibold text-[#202824] mb-1"
            >
              Source URL (optional)
            </label>
            <input
              id="safety-url"
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label
              htmlFor="safety-org"
              className="block text-xs font-semibold text-[#202824] mb-1"
            >
              Claimed organisation (optional)
            </label>
            <input
              id="safety-org"
              type="text"
              value={organisation}
              onChange={(e) => setOrganisation(e.target.value)}
              placeholder="e.g. MTN Ghana Foundation"
              className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label
              htmlFor="safety-category"
              className="block text-xs font-semibold text-[#202824] mb-1"
            >
              Opportunity type
            </label>
            <select
              id="safety-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
            >
              {SAFETY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p className="rounded-xl bg-[#FEF2F2] border border-[#B91C1C]/30 p-3 text-xs font-semibold text-[#B91C1C]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={busy}
            className="op-btn op-btn-lift inline-flex items-center gap-2 rounded-xl bg-[#183D32] text-[#F7F6F0] px-6 py-3 text-sm font-bold hover:bg-[#122e25] min-h-[48px] disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <SearchCheck className="h-4 w-4" />
            )}
            <span>{busy ? 'Analysing announcement...' : 'Analyse opportunity'}</span>
          </button>

          <Link
            to="/scam-alerts"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#183D32] hover:underline"
          >
            <ShieldAlert className="h-4 w-4 text-[#B91C1C]" />
            <span>View confirmed Scam Alerts</span>
          </Link>
        </div>
      </form>

      {/* Loading / Analysing State */}
      {busy && (
        <section
          role="status"
          aria-live="polite"
          className="op-fade-in rounded-2xl border border-[#183D32]/25 bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EEE8] text-[#183D32]">
              <Loader2 className="h-5 w-5 animate-spin" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-[#202824]">
                Analysing opportunity announcement
              </p>
              <p className="text-xs font-medium text-[#183D32]">
                {SCAN_STEPS[scanStep]}
              </p>
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[#E5E8E3] overflow-hidden">
            <div
              className="h-full bg-[#183D32] transition-all duration-300 ease-out"
              style={{ width: `${((scanStep + 1) / SCAN_STEPS.length) * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 animate-pulse pt-1">
            <div className="h-14 rounded-xl bg-[#F7F6F0]" />
            <div className="h-14 rounded-xl bg-[#F7F6F0]" />
            <div className="h-14 rounded-xl bg-[#F7F6F0]" />
          </div>
        </section>
      )}

      {/* Progressive 6-Section Analysis Result */}
      {!busy && result && (
        <div className="op-fade-up space-y-6">
          {/* SECTION 2: OVERALL RISK ASSESSMENT (Most important result immediately visible) */}
          <section
            className={`rounded-2xl border p-6 space-y-2 ${outcomeBannerStyle(
              result.assessment.outcome
            )}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Risk Assessment
              </span>
              <span className="text-[11px] font-semibold opacity-80">
                {result.externalSourceNote}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold">{result.assessment.outcome}</h2>
            <p className="text-sm leading-relaxed">{result.assessment.explanation}</p>
          </section>

          {/* SECTION 1: OPPORTUNITY SUMMARY */}
          <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#202824] uppercase tracking-wider">
              Opportunity Summary
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs font-bold text-[#4A5550]">Opportunity</dt>
                <dd className="font-semibold text-[#202824] mt-0.5">{result.summary.title}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-[#4A5550]">Organisation</dt>
                <dd className="font-semibold text-[#202824] mt-0.5">{result.summary.organisation}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-[#4A5550]">Category</dt>
                <dd className="text-[#202824] mt-0.5">{result.summary.category}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-[#4A5550]">Deadline</dt>
                <dd className="text-[#202824] mt-0.5">{result.summary.deadline}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-[#4A5550]">Application link</dt>
                <dd className="text-[#202824] mt-0.5 break-all">{result.summary.officialUrl}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-[#4A5550]">Fees or payments</dt>
                <dd className="text-[#202824] mt-0.5">{result.summary.fees}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-[#4A5550]">Eligibility conditions</dt>
                <dd className="text-[#202824] mt-0.5">{result.summary.eligibilityConditions}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-[#4A5550]">Contact details</dt>
                <dd className="text-[#202824] mt-0.5">{result.summary.contactDetails}</dd>
              </div>
            </dl>
          </section>

          {/* SECTION 3: INDIVIDUAL WARNING SIGNS */}
          <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#202824] uppercase tracking-wider">
              Key Findings ({result.findings.length})
            </h2>

            {result.findings.length === 0 ? (
              <p className="text-sm text-[#4A5550] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#183D32]" />
                <span>
                  No specific red-flag phrases were isolated in the text. Always confirm directly with the official organisation.
                </span>
              </p>
            ) : (
              <ul className="space-y-3">
                {result.findings.map((finding, idx) => {
                  const isOpen = expandedIdx === idx;
                  return (
                    <li
                      key={idx}
                      className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full p-4 flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <AlertTriangle
                            className={`h-4 w-4 shrink-0 ${
                              finding.severity === 'high'
                                ? 'text-[#B91C1C]'
                                : 'text-[#92400E]'
                            }`}
                          />
                          <div>
                            <p className="text-sm font-bold text-[#202824]">
                              {finding.title}
                            </p>
                            <p className="text-[11px] uppercase tracking-wider text-[#4A5550] font-semibold">
                              Severity: {finding.severity}
                            </p>
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-[#4A5550]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#4A5550]" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 border-t border-[#E5E8E3] space-y-2 text-sm">
                          <p className="text-xs text-[#4A5550] italic">
                            What we observed: “{finding.sourceExcerpt}”
                          </p>
                          <p className="text-[#202824]">{finding.explanation}</p>
                          <p className="text-[#4A5550]">
                            <strong className="text-[#202824]">Why it matters:</strong>{' '}
                            {finding.whyItMatters}
                          </p>
                          <p className="text-[#183D32] font-semibold">
                            Recommended action: {finding.recommendedAction}
                          </p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* SECTION 4: WHAT IS MISSING */}
            <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-3">
              <h2 className="text-sm font-extrabold text-[#202824] uppercase tracking-wider flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-[#4A5550]" />
                <span>What Is Missing</span>
              </h2>
              {result.missingInformation.length === 0 ? (
                <p className="text-sm text-[#4A5550]">
                  Key baseline fields (organisation, link, deadline, contact) were present in the text.
                </p>
              ) : (
                <ul className="list-disc list-inside space-y-1.5 text-sm text-[#202824]">
                  {result.missingInformation.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              )}
            </section>

            {/* SECTION 5: WHAT SHOULD YOU VERIFY? */}
            <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-3">
              <h2 className="text-sm font-extrabold text-[#183D32] uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                <span>What Should You Verify?</span>
              </h2>
              <ul className="list-disc list-inside space-y-1.5 text-sm text-[#202824]">
                {result.verificationActions.map((act, i) => (
                  <li key={i}>{act}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* SECTION 6: FINAL GUIDANCE */}
          <section className="rounded-2xl border border-[#E5E8E3] bg-[#F7F6F0] p-6 space-y-2">
            <h2 className="text-sm font-extrabold text-[#202824] uppercase tracking-wider">
              Final Guidance
            </h2>
            <p className="text-sm text-[#202824] leading-relaxed">
              {result.finalGuidance}
            </p>
            <p className="text-xs text-[#4A5550] pt-1">
              Take a moment to verify this before sharing. Check the original application source.
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
