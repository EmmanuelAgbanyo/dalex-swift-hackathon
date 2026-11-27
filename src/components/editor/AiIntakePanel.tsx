import React, { useState } from 'react';
import { Sparkles, AlertTriangle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { useDesk } from '../../context/DeskContext';
import { Opportunity } from '../../types/opportunity';

const SAMPLE_SCAM_TEXT = `URGENT: UN Youth Empowerment Grant Ghana 2026!
Guaranteed GHS 12,000 cash support within 24 hours.
All SHS graduates and students qualify.
Send GHS 150 MoMo processing fee today to 024-000-0000 and email your ID to un.ghana.grants2026@gmail.com.
Apply now: https://un-ghana-fast-grant.blogspot.com/`;

export const AiIntakePanel: React.FC = () => {
  const { runAiIntake, reviewListing } = useDesk();
  const [sourceUrl, setSourceUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestDraft, setLatestDraft] = useState<Opportunity | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceUrl.trim() && !rawText.trim()) {
      setError('Paste a source URL or opportunity text first.');
      return;
    }
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const draft = await runAiIntake({ sourceUrl, rawText });
      setLatestDraft(draft);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDecision = async (decision: 'approve_publish' | 'reject') => {
    if (!latestDraft) return;
    await reviewListing({
      opportunityId: latestDraft.id,
      action: decision,
      scamAlertNote:
        decision === 'reject'
          ? `Rejected by editor after AI scam-risk review (score ${latestDraft.scamRisk.score}/100).`
          : undefined,
      proof:
        decision === 'approve_publish'
          ? {
              ...latestDraft.proof,
              confidence: 'Partially verified',
              missing: ['Final periodic re-check scheduled'],
            }
          : latestDraft.proof,
    });
    setActionMsg(
      decision === 'reject'
        ? 'Listing rejected and added to the public Scam Alerts feed.'
        : 'Draft approved and published to the public directory.'
    );
    setLatestDraft(null);
    setRawText('');
    setSourceUrl('');
  };

  return (
    <section className="rounded-xl border border-[#DCDAD0] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#0F6E4A]" />
          <h2 className="text-base font-bold text-[#111814]">
            AI Intake Assistant (Drafts Only — Never Auto-Verified)
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setSourceUrl('https://un-ghana-fast-grant.blogspot.com/');
            setRawText(SAMPLE_SCAM_TEXT);
          }}
          className="rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] px-3 py-1.5 text-xs font-bold text-[#111814] hover:bg-[#E7E5DC]"
        >
          Load Sample Scam Text (Demo)
        </button>
      </div>

      <form onSubmit={handleExtract} className="space-y-3">
        <div>
          <label htmlFor="ai-source-url" className="block text-xs font-semibold text-[#111814] mb-1">
            Official / Source URL (optional)
          </label>
          <input
            id="ai-source-url"
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] px-3 py-2 text-sm min-h-[44px]"
          />
        </div>

        <div>
          <label htmlFor="ai-raw-text" className="block text-xs font-semibold text-[#111814] mb-1">
            Paste opportunity announcement / WhatsApp forward / webpage text
          </label>
          <textarea
            id="ai-raw-text"
            rows={4}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste text here to extract fields, source excerpts, and scam-risk flags..."
            className="w-full rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] p-3 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-[#111814] text-[#F5F4EE] px-4 py-2.5 text-sm font-bold hover:bg-[#233028] min-h-[44px] disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-[#B5EC2E]" />}
          <span>{busy ? 'Extracting...' : 'Extract Draft & Check Scam Risk'}</span>
        </button>
      </form>

      {error && <p className="text-xs font-semibold text-[#B91C1C]">{error}</p>}
      {actionMsg && (
        <p className="rounded-lg bg-[#ECFDF5] border border-[#0F6E4A]/30 p-3 text-xs font-bold text-[#0F6E4A]">
          {actionMsg}
        </p>
      )}

      {latestDraft && (
        <div className="rounded-xl border border-[#111814]/20 bg-[#F5F4EE] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded bg-[#E5E7EB] px-2.5 py-1 text-xs font-bold text-[#374151]">
              STATUS: DRAFT • CONFIDENCE: {latestDraft.proof.confidence.toUpperCase()}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                latestDraft.scamRisk.score >= 50
                  ? 'bg-[#B91C1C] text-white'
                  : 'bg-[#0F6E4A] text-white'
              }`}
            >
              Scam Risk Score: {latestDraft.scamRisk.score}/100
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg bg-white border border-[#DCDAD0] p-3.5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#4A5550]">
                Extracted Fields
              </h3>
              <p className="text-sm font-bold text-[#111814]">{latestDraft.title}</p>
              <p className="text-xs text-[#4A5550]">
                {latestDraft.organisation} • {latestDraft.category} • {latestDraft.region}
              </p>
              <p className="text-sm text-[#111814]">{latestDraft.plainSummary}</p>
            </div>

            <div className="rounded-lg bg-white border border-[#DCDAD0] p-3.5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#4A5550]">
                Source Excerpts &amp; Scam Flags
              </h3>
              {latestDraft.scamRisk.flags.length === 0 ? (
                <p className="text-xs text-[#0F6E4A] font-semibold">
                  No automatic scam flags detected. Still verify official domain manually.
                </p>
              ) : (
                <ul className="space-y-2">
                  {latestDraft.scamRisk.flags.map((flag, i) => (
                    <li
                      key={i}
                      className="rounded border border-[#B91C1C]/30 bg-[#FEF2F2] p-2 text-xs text-[#7F1D1D]"
                    >
                      <div className="flex items-center gap-1 font-bold">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>{flag.type.replace('_', ' ').toUpperCase()}</span>
                      </div>
                      <p className="mt-0.5">{flag.explanation}</p>
                      {flag.excerpt && (
                        <p className="mt-0.5 italic text-[#991B1B]">“{flag.excerpt}”</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleDecision('approve_publish')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E4A] text-white px-4 py-2 text-xs font-bold min-h-[42px]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Approve &amp; Publish</span>
            </button>
            <button
              type="button"
              onClick={() => handleDecision('reject')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B91C1C] text-white px-4 py-2 text-xs font-bold min-h-[42px]"
            >
              <XCircle className="h-4 w-4" />
              <span>Reject as Scam / Invalid</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
