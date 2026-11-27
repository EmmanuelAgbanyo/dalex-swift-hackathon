import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import { useDesk } from '../../context/DeskContext';
import {
  DEFAULT_PROOF_CHECKS,
  ProofCheck,
  ProofCheckStatus,
  ProofConfidence,
} from '../../types/opportunity';

interface VerificationWorkspaceProps {
  initialOpportunityId?: string | null;
}

export const VerificationWorkspace: React.FC<VerificationWorkspaceProps> = ({
  initialOpportunityId,
}) => {
  const { opportunities, reviewListing } = useDesk();
  const [selectedId, setSelectedId] = useState<string>(
    initialOpportunityId || opportunities[0]?.id || ''
  );

  useEffect(() => {
    if (initialOpportunityId) setSelectedId(initialOpportunityId);
  }, [initialOpportunityId]);

  const opp = opportunities.find((o) => o.id === selectedId) || opportunities[0];

  const [checks, setChecks] = useState<ProofCheck[]>(
    opp?.proof.checks || DEFAULT_PROOF_CHECKS
  );
  const [confidence, setConfidence] = useState<ProofConfidence>(
    opp?.proof.confidence || 'Unconfirmed'
  );
  const [missingText, setMissingText] = useState(
    opp?.proof.missing.join('\n') || ''
  );
  const [notes, setNotes] = useState(opp?.verificationNotes || '');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!opp) return;
    setChecks(opp.proof.checks);
    setConfidence(opp.proof.confidence);
    setMissingText(opp.proof.missing.join('\n'));
    setNotes(opp.verificationNotes || '');
    setMsg(null);
  }, [opp?.id]);

  if (!opp) return null;

  const updateCheckStatus = (key: ProofCheck['key'], status: ProofCheckStatus) => {
    setChecks((prev) => prev.map((c) => (c.key === key ? { ...c, status } : c)));
  };

  const handleSaveVerification = async (
    action: 'approve_publish' | 'edit' | 'reject'
  ) => {
    const missing = missingText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    await reviewListing({
      opportunityId: opp.id,
      action,
      proof: {
        ...opp.proof,
        checks,
        confidence,
        missing,
      },
      updates: {
        verificationNotes: notes,
        reviewStatus:
          action === 'approve_publish'
            ? 'published'
            : action === 'reject'
              ? 'rejected'
              : 'under_review',
      },
      scamAlertNote:
        action === 'reject'
          ? notes || 'Rejected during editorial source verification.'
          : undefined,
    });

    setMsg(
      action === 'approve_publish'
        ? 'Verification recorded and opportunity published.'
        : action === 'reject'
          ? 'Opportunity rejected and moved to Scam Alerts.'
          : 'Verification findings saved.'
    );
  };

  return (
    <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#183D32]" />
          <h2 className="text-lg font-extrabold text-[#202824]">
            Source Verification Workspace
          </h2>
        </div>

        <select
          aria-label="Select opportunity to verify"
          value={opp.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2 text-xs font-semibold max-w-xs min-h-[40px]"
        >
          {opportunities.map((o) => (
            <option key={o.id} value={o.id}>
              [{o.status.toUpperCase()}] {o.title}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl bg-[#F7F6F0] border border-[#E5E8E3] p-4 text-xs space-y-1">
        <p>
          <strong>Organisation:</strong> {opp.organisation}
        </p>
        <p className="break-all">
          <strong>Source URL:</strong> {opp.sourceUrl}
        </p>
        <p className="break-all">
          <strong>Official Application URL:</strong> {opp.officialUrl}
        </p>
      </div>

      {/* Checklist */}
      <ul className="divide-y divide-[#E5E8E3] border-y border-[#E5E8E3]">
        {checks.map((c) => (
          <li
            key={c.key}
            className="py-3 flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-sm font-medium text-[#202824]">{c.label}</span>
            <div className="flex gap-1.5">
              {(
                [
                  { val: 'pass', label: 'Pass', icon: CheckCircle2 },
                  { val: 'fail', label: 'Fail', icon: XCircle },
                  { val: 'unknown', label: 'Unknown', icon: HelpCircle },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = c.status === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => updateCheckStatus(c.key, opt.val)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                      active
                        ? opt.val === 'pass'
                          ? 'bg-[#183D32] text-white'
                          : opt.val === 'fail'
                            ? 'bg-[#B91C1C] text-white'
                            : 'bg-[#4A5550] text-white'
                        : 'bg-[#F7F6F0] text-[#4A5550] hover:bg-[#E8EEE8]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-[#202824] mb-1">
            Editorial Confidence Decision
          </label>
          <select
            value={confidence}
            onChange={(e) => setConfidence(e.target.value as ProofConfidence)}
            className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
          >
            <option value="Verified">Verified (all checks confirmed on official source)</option>
            <option value="Partially verified">Partially verified</option>
            <option value="Unconfirmed">Unconfirmed</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#202824] mb-1">
            What is still missing / unverified (one per line)
          </label>
          <textarea
            rows={2}
            value={missingText}
            onChange={(e) => setMissingText(e.target.value)}
            className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-2.5 text-xs"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#202824] mb-1">
          Verification Notes
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Document how the source was checked or discrepancies found..."
          className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-2.5 text-xs"
        />
      </div>

      {msg && (
        <p className="rounded-xl bg-[#E8EEE8] p-3 text-xs font-bold text-[#183D32]">
          {msg}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleSaveVerification('approve_publish')}
          className="rounded-xl bg-[#183D32] text-[#F7F6F0] px-4 py-2.5 text-xs font-bold min-h-[42px]"
        >
          Approve &amp; Publish
        </button>
        <button
          type="button"
          onClick={() => handleSaveVerification('edit')}
          className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-4 py-2.5 text-xs font-bold text-[#202824] min-h-[42px]"
        >
          Save Verification Record
        </button>
        <button
          type="button"
          onClick={() => handleSaveVerification('reject')}
          className="rounded-xl bg-[#B91C1C] text-white px-4 py-2.5 text-xs font-bold min-h-[42px]"
        >
          Reject Listing
        </button>
      </div>
    </section>
  );
};
