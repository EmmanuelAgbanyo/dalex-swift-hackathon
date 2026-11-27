import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  X,
  SearchCheck,
  AlertTriangle,
  Loader2,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { analyzeOpportunitySafety } from '../../lib/safetyCheckClient';
import { SafetyCheckResult, SafetyRiskOutcome } from '../../types/safetyCheck';

const SAMPLE_SCAM = `URGENT: UN Youth Empowerment Grant Ghana!
Guaranteed GHS 10,000 cash grant within 24 hours.
Send GHS 150 MoMo processing fee today to 024-000-0000 and email your ID to un.ghana.grants@gmail.com.
Apply: https://un-ghana-fast-grant.blogspot.com/`;

function badgeClass(outcome: SafetyRiskOutcome): string {
  switch (outcome) {
    case 'LOW APPARENT CONCERN':
      return 'bg-[#E8EEE8] text-[#183D32] border-[#183D32]/30';
    case 'SOME WARNING SIGNS':
      return 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40';
    case 'ELEVATED CONCERN':
      return 'bg-[#FEF2F2] text-[#B91C1C] border-[#B91C1C]/35';
    default:
      return 'bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]';
  }
}

export const SafetyCheckWidget: React.FC = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SafetyCheckResult | null>(null);

  const SCAN_STEPS = [
    'Extracting opportunity details...',
    'Checking financial & privacy warning signs...',
    'Preparing verification guidance...',
  ];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Hide floating widget on the dedicated /safety-check page
  if (location.pathname === '/safety-check') {
    return null;
  }

  const handleAnalyse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (announcement.trim().length < 15 && !sourceUrl.trim()) {
      setError('Paste an announcement or provide a URL first.');
      return;
    }
    setBusy(true);
    setScanStep(0);
    setError(null);
    const stepTimer1 = setTimeout(() => setScanStep(1), 350);
    const stepTimer2 = setTimeout(() => setScanStep(2), 700);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      const [res] = await Promise.all([
        analyzeOpportunitySafety({
          announcement,
          sourceUrl: sourceUrl || undefined,
        }),
        new Promise((r) => setTimeout(r, reduced ? 150 : 1050)),
      ]);
      setResult(res);
    } catch (err) {
      setError((err as Error).message || 'Unable to analyse right now.');
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setBusy(false);
    }
  };

  const handleReset = () => {
    setAnnouncement('');
    setSourceUrl('');
    setResult(null);
    setError(null);
  };

  return (
    <>
      {/* Floating Trigger */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Opportunity Safety Check AI widget"
          className="op-btn op-btn-lift fixed bottom-16 right-4 lg:bottom-6 lg:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#183D32] text-[#F7F6F0] px-4 py-3 text-xs font-bold shadow-lg border border-white/15 hover:bg-[#122e25] min-h-[46px]"
        >
          <ShieldCheck className="h-4 w-4 text-[#C4934D]" />
          <span>Safety Check AI</span>
        </button>
      )}

      {/* Interactive Widget Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Opportunity Safety Check AI Widget"
          className="op-menu-in fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[410px] z-50 rounded-2xl border border-[#E5E8E3] bg-white shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        >
          {/* Widget Header */}
          <div className="bg-[#183D32] text-[#F7F6F0] px-4 py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#C4934D]" />
              <div>
                <p className="text-xs font-extrabold tracking-wide">
                  Opportunity Safety Check
                </p>
                <p className="text-[10px] text-white/75">
                  AI scam-risk &amp; source check • No sign-in needed
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/safety-check"
                onClick={() => setOpen(false)}
                title="Open full Safety Check page"
                className="rounded-lg p-1.5 text-white/80 hover:text-white hover:bg-white/10"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Safety Check widget"
                className="rounded-lg p-1.5 text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Widget Body */}
          <div className="p-4 overflow-y-auto space-y-3">
            {!result ? (
              <form onSubmit={handleAnalyse} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="widget-announcement"
                    className="text-xs font-bold text-[#202824]"
                  >
                    Paste announcement or forward
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAnnouncement(SAMPLE_SCAM);
                      setSourceUrl('https://un-ghana-fast-grant.blogspot.com/');
                    }}
                    className="text-[11px] font-semibold text-[#183D32] underline"
                  >
                    Try scam sample
                  </button>
                </div>

                <textarea
                  id="widget-announcement"
                  rows={4}
                  value={announcement}
                  onChange={(e) => setAnnouncement(e.target.value)}
                  placeholder="Paste WhatsApp message, job/grant post, or social announcement..."
                  className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-2.5 text-xs leading-relaxed"
                />

                <input
                  type="url"
                  aria-label="Optional source URL"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="Optional link (https://...)"
                  className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2 text-xs min-h-[38px]"
                />

                {error && (
                  <p className="text-[11px] font-semibold text-[#B91C1C]">{error}</p>
                )}

                {busy && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="op-fade-in rounded-xl border border-[#183D32]/20 bg-[#E8EEE8]/70 p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-[#183D32]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      <span>{SCAN_STEPS[scanStep]}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white overflow-hidden">
                      <div
                        className="h-full bg-[#183D32] transition-all duration-300 ease-out"
                        style={{ width: `${((scanStep + 1) / SCAN_STEPS.length) * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="op-btn w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#183D32] text-[#F7F6F0] px-4 py-2.5 text-xs font-bold hover:bg-[#122e25] min-h-[42px] disabled:opacity-60"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <SearchCheck className="h-3.5 w-3.5" />
                  )}
                  <span>{busy ? 'Analysing...' : 'Analyse opportunity'}</span>
                </button>
              </form>
            ) : (
              <div className="op-fade-in space-y-3">
                <div
                  className={`rounded-xl border p-3 space-y-1 ${badgeClass(
                    result.assessment.outcome
                  )}`}
                >
                  <p className="text-[10px] font-extrabold uppercase tracking-wider">
                    Preliminary Risk Assessment
                  </p>
                  <p className="text-sm font-extrabold">{result.assessment.outcome}</p>
                  <p className="text-xs leading-relaxed">{result.assessment.explanation}</p>
                </div>

                {result.findings.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A5550]">
                      Warning Signs ({result.findings.length})
                    </p>
                    <ul className="space-y-1.5">
                      {result.findings.slice(0, 3).map((f, i) => (
                        <li
                          key={i}
                          className="rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] p-2.5 text-xs space-y-0.5"
                        >
                          <p className="font-bold text-[#202824] flex items-center gap-1">
                            <AlertTriangle className="h-3.5 w-3.5 text-[#B91C1C] shrink-0" />
                            <span>{f.title}</span>
                          </p>
                          <p className="text-[11px] text-[#4A5550] italic">
                            “{f.sourceExcerpt}”
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] p-2.5 space-y-1">
                  <p className="text-[11px] font-bold text-[#183D32]">
                    What should you verify?
                  </p>
                  <ul className="list-disc list-inside text-[11px] text-[#202824] space-y-0.5">
                    {result.verificationActions.slice(0, 3).map((act, i) => (
                      <li key={i}>{act}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E8E3] px-3 py-1.5 text-xs font-semibold text-[#202824] hover:bg-[#E8EEE8]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Check another</span>
                  </button>
                  <Link
                    to="/safety-check"
                    onClick={() => setOpen(false)}
                    className="text-xs font-bold text-[#183D32] hover:underline"
                  >
                    Open full report view →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
