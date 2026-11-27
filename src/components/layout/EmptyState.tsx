import React from 'react';
import { SearchX } from 'lucide-react';

export const OpportunityCardSkeleton: React.FC = () => (
  <div className="rounded-xl border border-[#DCDAD0] bg-white p-5 space-y-3 animate-pulse">
    <div className="flex justify-between gap-4">
      <div className="h-4 w-24 rounded bg-[#E7E5DC]" />
      <div className="h-5 w-28 rounded-full bg-[#E7E5DC]" />
    </div>
    <div className="h-6 w-3/4 rounded bg-[#E7E5DC]" />
    <div className="h-4 w-1/2 rounded bg-[#E7E5DC]" />
    <div className="h-12 w-full rounded bg-[#F5F4EE]" />
  </div>
);

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
}) => (
  <div className="rounded-xl border border-dashed border-[#C7C4B8] bg-white p-8 text-center">
    <SearchX className="mx-auto h-9 w-9 text-[#4A5550]" />
    <h3 className="mt-3 text-base font-bold text-[#111814]">{title}</h3>
    <p className="mt-1 text-sm text-[#4A5550] max-w-md mx-auto">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
