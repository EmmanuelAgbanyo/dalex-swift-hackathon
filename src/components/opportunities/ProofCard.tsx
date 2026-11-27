import React from 'react';
import { Check, X, Minus, ShieldCheck, AlertCircle } from 'lucide-react';
import { ProofCheckStatus, ProofData } from '../../types/opportunity';

interface ProofCardProps {
  proof: ProofData;
}

const CONFIDENCE_BADGE: Record<ProofData['confidence'], string> = {
  Verified: 'bg-[#E8EEE8] text-[#183D32] border border-[#183D32]/20',
  'Partially verified': 'bg-[#FEF3C7]/80 text-[#92400E] border border-[#F59E0B]/35',
  Unconfirmed: 'bg-[#F3F4F6] text-[#4A5550] border border-[#D1D5DB]',
};

function CheckMark({ status }: { status: ProofCheckStatus }) {
  if (status === 'pass') {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#E8EEE8] text-[#183D32] shrink-0">
        <Check className="h-3.5 w-3.5" aria-label="Confirmed" />
      </span>
    );
  }
  if (status === 'fail') {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FEF2F2] text-[#B91C1C] shrink-0">
        <X className="h-3.5 w-3.5" aria-label="Issue found" />
      </span>
    );
  }
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F3F4F6] text-[#6B7280] shrink-0">
      <Minus className="h-3.5 w-3.5" aria-label="Not confirmed" />
    </span>
  );
}

function statusText(status: ProofCheckStatus): string {
  if (status === 'pass') return 'Confirmed';
  if (status === 'fail') return 'Flagged';
  return 'Unconfirmed';
}

export const ProofCard: React.FC<ProofCardProps> = ({ proof }) => {
  return (
    <section
      aria-labelledby="proof-card-heading"
      className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5550] flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#183D32]" />
            <span>Verification Report</span>
          </p>
          <h2 id="proof-card-heading" className="text-xl font-bold text-[#202824]">
            How this listing was checked
          </h2>
        </div>

        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
            CONFIDENCE_BADGE[proof.confidence]
          }`}
        >
          {proof.confidence}
        </span>
      </div>

      <dl className="divide-y divide-[#E5E8E3] border-y border-[#E5E8E3]">
        {proof.checks.map((check) => (
          <div
            key={check.key}
            className="py-3 flex items-start justify-between gap-4"
          >
            <dt className="flex items-start gap-3">
              <CheckMark status={check.status} />
              <div>
                <p className="text-sm font-medium text-[#202824]">{check.label}</p>
                {check.note && (
                  <p className="text-xs text-[#4A5550] mt-0.5">{check.note}</p>
                )}
              </div>
            </dt>
            <dd
              className={`text-xs font-semibold shrink-0 pt-0.5 ${
                check.status === 'pass'
                  ? 'text-[#183D32]'
                  : check.status === 'fail'
                    ? 'text-[#B91C1C]'
                    : 'text-[#6B7280]'
              }`}
            >
              {statusText(check.status)}
            </dd>
          </div>
        ))}
      </dl>

      {proof.missing.length > 0 && (
        <div className="rounded-xl bg-[#FEF3C7]/45 border border-[#F59E0B]/30 px-4 py-3 space-y-1">
          <p className="text-xs font-semibold text-[#92400E] flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>Still unconfirmed</span>
          </p>
          <ul className="list-disc list-inside text-xs text-[#78350F] space-y-0.5">
            {proof.missing.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5550]">
        <span>
          Last checked:{' '}
          <strong className="font-semibold text-[#202824]">
            {proof.lastChecked
              ? new Date(proof.lastChecked).toLocaleDateString('en-GH', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : 'Not yet reviewed'}
          </strong>
        </span>
        <span>
          Reviewer:{' '}
          <strong className="font-semibold text-[#202824]">
            {proof.checkedBy || 'Pending editorial review'}
          </strong>
        </span>
      </div>
    </section>
  );
};
