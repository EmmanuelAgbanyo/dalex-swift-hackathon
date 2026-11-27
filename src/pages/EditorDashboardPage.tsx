import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Inbox,
  PlusCircle,
  FileEdit,
  Archive,
  History,
  Search,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { AiIntakePanel } from '../components/editor/AiIntakePanel';
import { ReviewQueue } from '../components/editor/ReviewQueue';
import { AuditPanel } from '../components/editor/AuditPanel';
import { OpportunityEditorPanel } from '../components/editor/OpportunityEditorPanel';
import { VerificationWorkspace } from '../components/editor/VerificationWorkspace';
import { CorrectionsPanel } from '../components/editor/CorrectionsPanel';
import { EmptyState } from '../components/layout/EmptyState';

type EditorSection =
  | 'overview'
  | 'queue'
  | 'create'
  | 'verification'
  | 'corrections'
  | 'expired'
  | 'activity';

const SECTIONS: Array<{
  id: EditorSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'queue', label: 'Review Queue', icon: Inbox },
  { id: 'create', label: 'Create & AI Intake', icon: PlusCircle },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
  { id: 'corrections', label: 'Corrections', icon: FileEdit },
  { id: 'expired', label: 'Expired & Archive', icon: Archive },
  { id: 'activity', label: 'Editorial Activity', icon: History },
];

export const EditorDashboardPage: React.FC = () => {
  const {
    role,
    opportunities,
    scamReports,
    questions,
    corrections,
    archiveListing,
    restoreListing,
    reviewListing,
  } = useDesk();

  const [activeSection, setActiveSection] = useState<EditorSection>('overview');
  const [verifyTargetId, setVerifyTargetId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'deadline' | 'newest' | 'title'>('deadline');

  const now = Date.now();

  const metrics = useMemo(() => {
    const published = opportunities.filter((o) => o.status === 'published');
    const drafts = opportunities.filter((o) => o.status === 'draft');
    const pendingVerification = opportunities.filter(
      (o) => o.status === 'draft' || o.proof.confidence === 'Unconfirmed'
    );
    const requiringCorrection = opportunities.filter(
      (o) =>
        o.proof.missing.length > 0 ||
        scamReports.some((r) => r.opportunityId === o.id && r.status === 'pending')
    );
    const expiredPendingArchival = published.filter(
      (o) => new Date(o.deadline).getTime() < now
    );
    return {
      totalCount: opportunities.length,
      pendingVerificationCount: pendingVerification.length,
      awaitingPublicationCount: drafts.length,
      publishedCount: published.length,
      requiringCorrectionCount: requiringCorrection.length,
      expiredPendingArchivalCount: expiredPendingArchival.length,
      pendingQueueBadge:
        drafts.length +
        scamReports.filter((r) => r.status === 'pending').length +
        questions.filter((q) => q.status === 'pending').length,
      correctionsCount: corrections.length,
    };
  }, [opportunities, scamReports, questions, corrections, now]);

  const filteredListings = useMemo(() => {
    return opportunities
      .filter((o) => {
        if (statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && o.category !== categoryFilter) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.trim().toLowerCase();
          const hay = `${o.title} ${o.organisation} ${o.category} ${o.id}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'newest') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      });
  }, [opportunities, statusFilter, categoryFilter, searchTerm, sortBy]);

  const expiredOrPastDue = useMemo(() => {
    return opportunities.filter(
      (o) =>
        o.status === 'archived' ||
        (o.status === 'published' && new Date(o.deadline).getTime() < now)
    );
  }, [opportunities, now]);

  if (role !== 'editor' && role !== 'admin') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Editor or Admin role required"
          description="This workspace is restricted to authorised Desk Editors and Admins. Switch to an Editor or Admin role on the Sign-In page to test the workflow."
          action={
            <Link
              to="/sign-in"
              className="inline-block rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-sm font-bold"
            >
              Go to Account &amp; Role Access
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-[#183D32] text-[#F7F6F0] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#C4934D] text-xs font-bold uppercase tracking-[0.15em]">
            <ShieldCheck className="h-4 w-4" />
            <span>Desk Moderation &amp; Reliability Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Editorial Control Centre
          </h1>
          <p className="text-sm text-white/80">
            Review, verify and maintain reliable opportunities for the OPENPATH community.
          </p>
        </div>
        <span className="rounded-full bg-white/15 border border-white/25 px-3.5 py-1.5 text-xs font-bold uppercase text-white">
          Role: {role}
        </span>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation */}
        <aside className="lg:col-span-3 rounded-2xl border border-[#E5E8E3] bg-white p-2.5 flex lg:flex-col gap-1 overflow-x-auto">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold whitespace-nowrap transition-colors min-h-[42px] ${
                  active
                    ? 'bg-[#183D32] text-[#F7F6F0]'
                    : 'text-[#202824] hover:bg-[#E8EEE8]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[#E5E8E3] bg-white p-4">
                  <p className="text-xs font-semibold text-[#4A5550]">Total Opportunities</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#202824]">
                    {metrics.totalCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E8E3] bg-white p-4">
                  <p className="text-xs font-semibold text-[#4A5550]">Pending Verification</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#C4934D]">
                    {metrics.pendingVerificationCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E8E3] bg-white p-4">
                  <p className="text-xs font-semibold text-[#4A5550]">Awaiting Publication</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#202824]">
                    {metrics.awaitingPublicationCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E8E3] bg-white p-4">
                  <p className="text-xs font-semibold text-[#4A5550]">Published Listings</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#183D32]">
                    {metrics.publishedCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E8E3] bg-white p-4">
                  <p className="text-xs font-semibold text-[#4A5550]">Requiring Correction</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#92400E]">
                    {metrics.requiringCorrectionCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E8E3] bg-white p-4">
                  <p className="text-xs font-semibold text-[#4A5550]">Expired Needing Archival</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#B91C1C]">
                    {metrics.expiredPendingArchivalCount}
                  </p>
                </div>
              </div>

              {/* Full Searchable Opportunity CRM Table */}
              <section className="rounded-2xl border border-[#E5E8E3] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-[#202824]">
                    Opportunity CRM ({filteredListings.length})
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search className="h-3.5 w-3.5 text-[#4A5550] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search title, org, ID..."
                        className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] pl-8 pr-3 py-1.5 text-xs min-h-[36px]"
                      />
                    </div>
                    <select
                      aria-label="Filter listings by category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-2.5 py-1.5 text-xs min-h-[36px]"
                    >
                      <option value="all">All categories</option>
                      <option value="scholarship">Scholarship</option>
                      <option value="internship">Internship</option>
                      <option value="training">Training</option>
                      <option value="funding">Funding</option>
                      <option value="programme">Programme</option>
                    </select>
                    <select
                      aria-label="Filter listings by status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-2.5 py-1.5 text-xs min-h-[36px]"
                    >
                      <option value="all">All statuses</option>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <select
                      aria-label="Sort CRM listings"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'deadline' | 'newest' | 'title')}
                      className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-2.5 py-1.5 text-xs min-h-[36px]"
                    >
                      <option value="deadline">Sort: Closing soonest</option>
                      <option value="newest">Sort: Newest</option>
                      <option value="title">Sort: Title A–Z</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E8E3] text-[#4A5550] uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 pr-3">Opportunity</th>
                        <th className="py-2.5 px-3">Organisation &amp; Source</th>
                        <th className="py-2.5 px-3">Verification</th>
                        <th className="py-2.5 px-3">Deadline</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E8E3]">
                      {filteredListings.map((opp) => (
                        <tr key={opp.id} className="hover:bg-[#F7F6F0]/60">
                          <td className="py-3 pr-3 max-w-[220px]">
                            <p className="font-bold text-[#202824] truncate">{opp.title}</p>
                            <p className="text-[11px] text-[#4A5550] uppercase">{opp.category}</p>
                          </td>
                          <td className="py-3 px-3 max-w-[180px]">
                            <p className="font-medium text-[#202824] truncate">{opp.organisation}</p>
                            <p className="text-[11px] text-[#4A5550] truncate">{opp.sourceUrl}</p>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="font-semibold text-[#183D32]">
                              {opp.proof.confidence}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-[#4A5550]">
                            {new Date(opp.deadline).toLocaleDateString('en-GH', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="rounded-full bg-[#E8EEE8] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#183D32]">
                              {opp.status}
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setVerifyTargetId(opp.id);
                                setActiveSection('verification');
                              }}
                              className="rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] px-2.5 py-1 font-bold text-[#183D32] hover:bg-[#E8EEE8]"
                            >
                              Verify
                            </button>
                            {opp.status === 'published' && (
                              <button
                                type="button"
                                onClick={() => setActiveSection('corrections')}
                                className="rounded-lg border border-[#E5E8E3] bg-white px-2.5 py-1 font-semibold text-[#202824] hover:bg-[#F7F6F0]"
                              >
                                Correct
                              </button>
                            )}
                            {opp.status !== 'archived' ? (
                              <button
                                type="button"
                                onClick={() => archiveListing(opp.id)}
                                className="rounded-lg border border-[#E5E8E3] bg-white px-2.5 py-1 font-semibold text-[#4A5550] hover:text-[#B91C1C]"
                              >
                                Archive
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => restoreListing(opp.id)}
                                className="rounded-lg border border-[#183D32]/30 bg-[#E8EEE8] px-2.5 py-1 font-bold text-[#183D32]"
                              >
                                Restore
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'queue' && (
            <ReviewQueue
              onInspectInVerification={(id) => {
                setVerifyTargetId(id);
                setActiveSection('verification');
              }}
            />
          )}

          {activeSection === 'create' && (
            <div className="space-y-6">
              <AiIntakePanel />
              <OpportunityEditorPanel />
            </div>
          )}

          {activeSection === 'verification' && (
            <VerificationWorkspace initialOpportunityId={verifyTargetId} />
          )}

          {activeSection === 'corrections' && <CorrectionsPanel />}

          {activeSection === 'expired' && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-4">
                <h2 className="text-lg font-extrabold text-[#202824]">
                  Expired &amp; Archived Opportunities ({expiredOrPastDue.length})
                </h2>
                {expiredOrPastDue.length === 0 ? (
                  <p className="text-sm text-[#4A5550]">
                    No expired or archived listings right now.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E5E8E3]">
                    {expiredOrPastDue.map((opp) => (
                      <li
                        key={opp.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#202824]">{opp.title}</p>
                          <p className="text-[#4A5550]">
                            Status: <strong>{opp.status}</strong> • Deadline:{' '}
                            {new Date(opp.deadline).toLocaleDateString('en-GH')}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {opp.status !== 'archived' ? (
                            <button
                              type="button"
                              onClick={() => archiveListing(opp.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#183D32] text-white px-3 py-1.5 font-bold"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Archive Listing</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => restoreListing(opp.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#183D32]/30 bg-[#E8EEE8] text-[#183D32] px-3 py-1.5 font-bold"
                            >
                              <span>Restore to Draft</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              reviewListing({
                                opportunityId: opp.id,
                                action: 'reject',
                                scamAlertNote: 'Closed/rejected by editor.',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E8E3] px-3 py-1.5 font-semibold text-[#B91C1C]"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <AuditPanel />
            </div>
          )}

          {activeSection === 'activity' && <AuditPanel />}
        </div>
      </div>
    </div>
  );
};
