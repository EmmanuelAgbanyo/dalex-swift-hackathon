import React, { useState } from 'react';
import { FileEdit, CheckCircle2 } from 'lucide-react';
import { useDesk } from '../../context/DeskContext';

type CorrectableField = 'deadline' | 'title' | 'officialUrl' | 'plainSummary' | 'region';

export const CorrectionsPanel: React.FC = () => {
  const { opportunities, corrections, applyCorrection } = useDesk();
  const published = opportunities.filter((o) => o.status === 'published');

  const [oppId, setOppId] = useState(published[0]?.id || '');
  const [field, setField] = useState<CorrectableField>('deadline');
  const [newValue, setNewValue] = useState('');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedOpp = published.find((o) => o.id === oppId) || published[0];

  const getPreviousValue = () => {
    if (!selectedOpp) return '';
    if (field === 'deadline') return selectedOpp.deadline.slice(0, 10);
    return String(selectedOpp[field] || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOpp || !newValue.trim() || reason.trim().length < 5) {
      setFeedback('Enter a new value and a clear correction reason (at least 5 characters).');
      return;
    }

    const prevVal = getPreviousValue();
    const updates =
      field === 'deadline'
        ? { deadline: new Date(`${newValue.trim()}T23:59:00`).toISOString() }
        : { [field]: newValue.trim() };

    await applyCorrection({
      opportunityId: selectedOpp.id,
      fieldChanged: field,
      previousValue: prevVal,
      newValue: newValue.trim(),
      reason: reason.trim(),
      updates,
    });

    setFeedback('Correction published and recorded in the audit trail.');
    setNewValue('');
    setReason('');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FileEdit className="h-5 w-5 text-[#183D32]" />
          <h2 className="text-lg font-extrabold text-[#202824]">
            Correct Published Listing
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#202824] mb-1">
                Published opportunity
              </label>
              <select
                value={selectedOpp?.id || ''}
                onChange={(e) => setOppId(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
              >
                {published.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202824] mb-1">
                Field to correct
              </label>
              <select
                value={field}
                onChange={(e) => setField(e.target.value as CorrectableField)}
                className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
              >
                <option value="deadline">Application deadline</option>
                <option value="officialUrl">Official application URL</option>
                <option value="title">Opportunity title</option>
                <option value="plainSummary">Plain-language summary</option>
                <option value="region">Region</option>
              </select>
            </div>
          </div>

          {selectedOpp && (
            <p className="text-xs text-[#4A5550] bg-[#F7F6F0] rounded-xl p-3 border border-[#E5E8E3]">
              <strong>Current value:</strong> {getPreviousValue() || 'Empty'}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#202824] mb-1">
                New corrected value
              </label>
              <input
                type={field === 'deadline' ? 'date' : 'text'}
                required
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202824] mb-1">
                Reason for correction (source-backed)
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Provider extended closing date on official portal"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-xs font-bold min-h-[42px]"
          >
            Publish Correction
          </button>
        </form>

        {feedback && (
          <p className="rounded-xl bg-[#E8EEE8] p-3 text-xs font-bold text-[#183D32] flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            <span>{feedback}</span>
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-3">
        <h3 className="text-base font-extrabold text-[#202824]">
          Correction History ({corrections.length})
        </h3>
        {corrections.length === 0 ? (
          <p className="text-xs text-[#4A5550]">No corrections recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[#E5E8E3]">
            {corrections.map((c) => (
              <li key={c.id} className="py-3 text-xs space-y-1">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-bold text-[#202824]">
                    {c.opportunityTitle} — {c.fieldChanged}
                  </span>
                  <span className="text-[#4A5550]">
                    {new Date(c.timestamp).toLocaleString('en-GH')}
                  </span>
                </div>
                <p className="text-[#4A5550]">
                  Changed from <em>“{c.previousValue}”</em> to{' '}
                  <strong className="text-[#183D32]">“{c.newValue}”</strong>
                </p>
                <p className="text-[#202824]">
                  Reason: {c.reason} ({c.editorName})
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
