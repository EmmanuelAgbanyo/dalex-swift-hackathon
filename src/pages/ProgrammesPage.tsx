import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDesk } from '../context/DeskContext';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { EmptyState } from '../components/layout/EmptyState';

export const ProgrammesPage: React.FC = () => {
  const { opportunities, lowData } = useDesk();

  const programmes = useMemo(() => {
    const now = Date.now();
    return opportunities
      .filter(
        (o) =>
          o.status === 'published' &&
          new Date(o.deadline).getTime() >= now &&
          (o.category === 'programme' || o.category === 'training')
      )
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  }, [opportunities]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8">
      <section className="overflow-hidden rounded-2xl border border-[#E5E8E3] bg-[#183D32] text-[#F7F6F0] grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-4 flex flex-col justify-center">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
            Community Programmes &amp; Training Pathways
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Beyond opportunities. Into possibilities.
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-xl">
            Explore youth leadership fellowships, TVET apprenticeships, digital skills cohorts, and mentorship initiatives active across Ghana.
          </p>
        </div>
        {!lowData && (
          <div className="lg:col-span-5">
            <img
              src="/images/skills-training.jpg"
              alt="Mentor guiding young African participants in a hands-on skills training workshop"
              className="h-64 lg:h-full w-full object-cover"
            />
          </div>
        )}
      </section>

      {programmes.length === 0 ? (
        <EmptyState
          title="No active programmes right now"
          description="Check the full opportunity directory for scholarships, internships, and funding."
          action={
            <Link
              to="/discover"
              className="inline-block rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-sm font-bold"
            >
              Browse all opportunities
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {programmes.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
      )}
    </div>
  );
};
