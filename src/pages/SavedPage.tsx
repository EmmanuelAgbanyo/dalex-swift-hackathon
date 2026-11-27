import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Bookmark, Trash2, ArrowRight } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { EmptyState } from '../components/layout/EmptyState';
import {
  getWorkspaceSnapshot,
  JOURNEY_STAGES,
} from '../hooks/useOpportunityWorkspace';
import { getStructuredEligibility } from '../lib/eligibilityAdapter';

export const SavedPage: React.FC = () => {
  const {
    role,
    userId,
    saved,
    opportunities,
    notifications,
    toggleSaveOpportunity,
    markNotificationRead,
  } = useDesk();

  const mySaved = saved.filter((s) => s.userId === userId);
  const myNotifs = notifications.filter((n) => n.userId === userId);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-[#202824]">
          My Desk — Saved Deadlines &amp; Alerts
        </h1>
        {role === 'public' && (
          <Link
            to="/sign-in"
            className="text-xs font-semibold text-[#183D32] underline"
          >
            Optional: Sign in to sync across devices
          </Link>
        )}
      </div>

      {myNotifs.length > 0 && (
        <section className="rounded-xl border border-[#F59E0B] bg-[#FEF3C7]/70 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#92400E]">
            <Bell className="h-4 w-4" />
            <span>Notifications ({myNotifs.filter((n) => !n.read).length} unread)</span>
          </div>
          <ul className="space-y-2">
            {myNotifs.map((n) => (
              <li
                key={n.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3 text-xs border border-[#F59E0B]/40"
              >
                <span className={n.read ? 'text-[#4A5550]' : 'font-bold text-[#111814]'}>
                  {n.message}
                </span>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="rounded border border-[#C7C4B8] px-2.5 py-1 text-[11px] font-semibold"
                  >
                    Mark read
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {mySaved.length === 0 ? (
        <EmptyState
          title="No saved opportunities yet"
          description="Open any listing and tap 'Save Deadline' to track it here."
          action={
            <Link
              to="/"
              className="inline-block rounded-lg bg-[#111814] text-[#F5F4EE] px-4 py-2.5 text-sm font-bold"
            >
              Browse opportunities
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {mySaved.map((item) => {
            const opp = opportunities.find((o) => o.id === item.opportunityId);
            const expired = opp?.status === 'archived';
            const snap = getWorkspaceSnapshot(item.opportunityId);
            const stageLabel =
              JOURNEY_STAGES.find((s) => s.id === snap.journeyStage)?.label ||
              'Discovered';
            const reqCount = opp
              ? getStructuredEligibility(opp).applicationRequirements.length
              : 0;
            const readyCount = Object.values(snap.prepStatuses).filter(
              (v) => v === 'ready'
            ).length;

            return (
              <li
                key={item.id}
                className="rounded-2xl border border-[#E5E8E3] bg-white p-5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Bookmark className="h-4 w-4 text-[#183D32]" />
                    <Link
                      to={`/opportunity/${item.opportunityId}`}
                      className="text-sm font-bold text-[#202824] hover:underline"
                    >
                      {item.opportunityTitle}
                    </Link>
                    <span className="rounded-full bg-[#E8EEE8] px-2.5 py-0.5 text-[11px] font-bold text-[#183D32]">
                      {stageLabel}
                    </span>
                    {expired && (
                      <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                        Expired / Archived
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#4A5550]">
                    Deadline:{' '}
                    {new Date(item.deadline).toLocaleDateString('en-GH', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                    {reqCount > 0 && ` • Checklist: ${readyCount}/${reqCount} ready`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/opportunity/${item.opportunityId}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#111814] text-[#F5F4EE] px-3 py-2 text-xs font-bold min-h-[40px]"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  {opp && (
                    <button
                      type="button"
                      onClick={() => toggleSaveOpportunity(opp)}
                      title="Remove saved item"
                      className="rounded-lg border border-[#C7C4B8] p-2 text-[#4A5550] hover:text-[#B91C1C] min-h-[40px]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
