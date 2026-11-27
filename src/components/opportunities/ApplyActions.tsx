import React, { useState } from 'react';
import { ExternalLink, Bookmark, BookmarkCheck, CalendarPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Opportunity } from '../../types/opportunity';
import { useDesk } from '../../context/DeskContext';
import { getSafeHref } from '../../lib/sanitize';
import { downloadOpportunityIcs } from '../../lib/ics';

interface ApplyActionsProps {
  opportunity: Opportunity;
}

export const ApplyActions: React.FC<ApplyActionsProps> = ({ opportunity }) => {
  const { role, isSaved, toggleSaveOpportunity } = useDesk();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState<string | null>(null);
  const saved = isSaved(opportunity.id);

  const handleSave = async () => {
    if (role === 'public') {
      navigate('/sign-in');
      return;
    }
    try {
      await toggleSaveOpportunity(opportunity);
      setFeedback(saved ? 'Removed from saved deadlines.' : 'Saved! You will get expiry & deadline reminders.');
    } catch (err) {
      setFeedback((err as Error).message);
    }
  };

  return (
    <div className="rounded-xl border border-[#DCDAD0] bg-white p-5 space-y-3">
      <h2 className="text-base font-bold text-[#111814]">Take Action</h2>
      <p className="text-xs text-[#4A5550]">
        OPENPATH never collects your CV or personal documents. Apply directly on the official page.
      </p>

      <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
        <a
          href={getSafeHref(opportunity.officialUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-3 text-sm font-bold hover:bg-[#122e25] min-h-[48px] flex-1 sm:flex-none"
        >
          <span>Open Official Application</span>
          <ExternalLink className="h-4 w-4" />
        </a>

        <button
          type="button"
          onClick={handleSave}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-bold min-h-[48px] ${
            saved
              ? 'border-[#0F6E4A] bg-[#ECFDF5] text-[#0F6E4A]'
              : 'border-[#C7C4B8] bg-[#F5F4EE] text-[#111814] hover:bg-[#E7E5DC]'
          }`}
        >
          {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          <span>{saved ? 'Saved' : role === 'public' ? 'Sign in to Save' : 'Save Deadline'}</span>
        </button>

        <button
          type="button"
          onClick={() => downloadOpportunityIcs(opportunity)}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#C7C4B8] bg-white text-[#111814] px-4 py-3 text-sm font-semibold hover:bg-[#F5F4EE] min-h-[48px]"
        >
          <CalendarPlus className="h-4 w-4 text-[#0F6E4A]" />
          <span>Add to Calendar (.ics)</span>
        </button>
      </div>

      {feedback && (
        <p className="text-xs font-medium text-[#0F6E4A]" role="status">
          {feedback}
        </p>
      )}
    </div>
  );
};
