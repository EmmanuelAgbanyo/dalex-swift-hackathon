import React from 'react';
import { Calendar, ShieldCheck } from 'lucide-react';
import { Opportunity } from '../../types/opportunity';
import { OpenPathFolderCard } from '../common/OpenPathFolderCard';

interface OpportunityCardProps {
  opportunity: Opportunity;
}

export function getDaysLeft(deadlineIso: string): number {
  const diff = new Date(deadlineIso).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export const OpportunityCard: React.FC<OpportunityCardProps> = ({ opportunity }) => {
  const daysLeft = getDaysLeft(opportunity.deadline);
  const closingSoon = daysLeft >= 0 && daysLeft <= 7;

  const badgeClass =
    opportunity.proof.confidence === 'Verified'
      ? 'bg-[#183D32] text-[#F7F6F0]'
      : opportunity.proof.confidence === 'Partially verified'
        ? 'bg-[#FEF3C7] text-[#92400E]'
        : 'bg-[#E5E8E3] text-[#374151]';

  const checkedText = opportunity.proof.lastChecked
    ? `Checked ${new Date(opportunity.proof.lastChecked).toLocaleDateString('en-GH', {
        month: 'short',
        day: 'numeric',
      })}`
    : 'Pending verification';

  return (
    <OpenPathFolderCard
      to={`/opportunity/${opportunity.id}`}
      variant="opportunity"
      tone={opportunity.proof.confidence === 'Verified' ? 'forest' : 'sage'}
      category={opportunity.category}
      title={opportunity.title}
      subtitle={opportunity.organisation}
      supportingText={opportunity.plainSummary || opportunity.description}
      revealNote={`${opportunity.proof.confidence} • ${checkedText}`}
      tags={[
        opportunity.isRemote ? 'Remote / Online' : opportunity.region,
        `Level: ${opportunity.level}`,
        opportunity.isFree ? 'Free to apply' : 'Fee disclosed',
      ]}
      badge={
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
        >
          <ShieldCheck className="h-3 w-3" />
          {opportunity.proof.confidence}
        </span>
      }
      metaLeft={
        <div className="space-y-0.5">
          <span
            className={`inline-flex items-center gap-1 font-bold ${
              closingSoon ? 'text-[#B91C1C]' : 'text-[#4A5550]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            {daysLeft <= 0
              ? 'Closing today'
              : daysLeft === 1
                ? '1 day left'
                : `${daysLeft} days left`}
          </span>
          <p className="text-[11px] text-[#4A5550]">{checkedText}</p>
        </div>
      }
      actionLabel="View & Check Fit"
    />
  );
};
