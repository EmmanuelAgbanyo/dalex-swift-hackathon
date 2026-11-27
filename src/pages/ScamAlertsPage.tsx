import React from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { EmptyState } from '../components/layout/EmptyState';

export const ScamAlertsPage: React.FC = () => {
  const { opportunities } = useDesk();

  const scamAlerts = opportunities.filter(
    (o) => o.status === 'rejected' && (o.scamRisk.score >= 50 || o.isDemoScam)
  );

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <section className="rounded-2xl border border-[#B91C1C]/30 bg-[#FEF2F2] p-6 space-y-2">
        <div className="flex items-center gap-2 text-[#B91C1C]">
          <ShieldAlert className="h-6 w-6" />
          <h1 className="text-2xl font-extrabold">Public Scam Alerts</h1>
        </div>
        <p className="text-sm text-[#7F1D1D] max-w-2xl">
          Listings below were rejected by OPENPATH Desk Editors or flagged for red-flag patterns such as Mobile Money processing fees, impersonated domains, or free Gmail contacts. Never pay to apply for a youth grant or internship.
        </p>
      </section>

      {scamAlerts.length === 0 ? (
        <EmptyState
          title="No active scam alerts"
          description="Rejected or flagged listings will appear here to warn applicants."
        />
      ) : (
        <ul className="space-y-4">
          {scamAlerts.map((opp) => (
            <li
              key={opp.id}
              className="rounded-xl border border-[#B91C1C]/30 bg-white p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#111814]">{opp.title}</h2>
                <span className="rounded-full bg-[#B91C1C] px-3 py-1 text-xs font-extrabold text-white">
                  Risk Score: {opp.scamRisk.score}/100
                </span>
              </div>

              <p className="text-xs font-semibold text-[#4A5550]">
                Claimed source: {opp.organisation} ({opp.officialUrl})
              </p>

              <p className="text-sm text-[#7F1D1D] bg-[#FEF2F2] rounded-lg p-3 border border-[#B91C1C]/20">
                {opp.scamAlertNote || opp.plainSummary || opp.description}
              </p>

              {opp.scamRisk.flags.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#4A5550]">
                    Red flags detected
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {opp.scamRisk.flags.map((flag, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-[#DCDAD0] bg-[#F5F4EE] p-2.5 text-xs"
                      >
                        <div className="flex items-center gap-1 font-bold text-[#B91C1C]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>{flag.type.replace('_', ' ').toUpperCase()}</span>
                        </div>
                        <p className="mt-0.5 text-[#111814]">{flag.explanation}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
