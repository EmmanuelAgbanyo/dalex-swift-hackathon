import React, { useState } from 'react';
import { History, TimerOff } from 'lucide-react';
import { useDesk } from '../../context/DeskContext';

export const AuditPanel: React.FC = () => {
  const { role, opportunities, auditLog, simulateExpiry } = useDesk();
  const [selectedOppId, setSelectedOppId] = useState<string>('');
  const [simResult, setSimResult] = useState<string | null>(null);

  const publishedOpps = opportunities.filter((o) => o.status === 'published');
  const reviewedCount = auditLog.filter((a) =>
    ['approve_publish', 'reject', 'edit'].includes(a.action)
  ).length;
  const scamsFlaggedCount = opportunities.filter(
    (o) => o.status === 'rejected' || o.scamRisk.score >= 50
  ).length;
  const estimatedMinutesSaved = auditLog.filter(
    (a) => a.action === 'create_draft' || a.action === 'archive_expired'
  ).length * 12;

  const handleSimulateExpiry = async () => {
    const res = await simulateExpiry(selectedOppId || undefined);
    setSimResult(
      res.archivedCount > 0
        ? `Archived ${res.archivedCount} expired listing(s) and notified ${res.notifiedUsers} member(s).`
        : 'No past-deadline published listings found. Select a listing above to force-expire it for the demo.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#DCDAD0] bg-white p-4">
          <p className="text-xs font-semibold text-[#4A5550]">Listings Reviewed</p>
          <p className="mt-1 text-2xl font-extrabold text-[#111814]">{reviewedCount}</p>
        </div>
        <div className="rounded-xl border border-[#DCDAD0] bg-white p-4">
          <p className="text-xs font-semibold text-[#4A5550]">Scams Flagged</p>
          <p className="mt-1 text-2xl font-extrabold text-[#B91C1C]">{scamsFlaggedCount}</p>
        </div>
        <div className="rounded-xl border border-[#DCDAD0] bg-white p-4">
          <p className="text-xs font-semibold text-[#4A5550]">Est. Desk Time Saved</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F6E4A]">
            {estimatedMinutesSaved} mins
          </p>
        </div>
      </div>

      {/* Admin-only Simulate Expiry Demo Control */}
      {role === 'admin' && (
        <section className="rounded-xl border border-[#183D32]/25 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <TimerOff className="h-5 w-5 text-[#B91C1C]" />
            <h2 className="text-base font-bold text-[#202824]">
              Admin System Control — Auto-Expiry Sweep
            </h2>
          </div>
          <p className="text-xs text-[#4A5550]">
            Restricted to Administrators. Triggers the server-side expiry sweep immediately for the live demo.
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <select
              aria-label="Select listing to expire for demo"
              value={selectedOppId}
              onChange={(e) => setSelectedOppId(e.target.value)}
              className="flex-1 rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2 text-sm min-h-[44px]"
            >
              <option value="">Sweep all past-deadline listings</option>
              {publishedOpps.map((opp) => (
                <option key={opp.id} value={opp.id}>
                  Force-expire: {opp.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSimulateExpiry}
              className="rounded-lg bg-[#B91C1C] text-white px-4 py-2.5 text-sm font-bold hover:bg-[#991B1B] min-h-[44px]"
            >
              Simulate Expiry Now
            </button>
          </div>

          {simResult && (
            <p className="rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/30 p-3 text-xs font-bold text-[#7F1D1D]">
              {simResult}
            </p>
          )}
        </section>
      )}

      {/* Audit Trail */}
      <section className="rounded-xl border border-[#DCDAD0] bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[#0F6E4A]" />
          <h2 className="text-base font-bold text-[#111814]">Audit Trail</h2>
        </div>
        <ul className="divide-y divide-[#ECEAE2] max-h-80 overflow-y-auto">
          {auditLog.map((entry) => (
            <li key={entry.id} className="py-2.5 text-xs space-y-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#111814]">
                  {entry.action.toUpperCase()} — {entry.opportunityTitle || entry.opportunityId}
                </span>
                <span className="text-[#4A5550]">
                  {new Date(entry.timestamp).toLocaleString('en-GH')}
                </span>
              </div>
              <p className="text-[#4A5550]">
                {entry.editorName}: {entry.details}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
