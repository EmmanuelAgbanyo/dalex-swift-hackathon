import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import {
  DirectoryFilters,
  FilterBar,
} from '../components/opportunities/FilterBar';
import {
  getDaysLeft,
  OpportunityCard,
} from '../components/opportunities/OpportunityCard';
import {
  EmptyState,
  OpportunityCardSkeleton,
} from '../components/layout/EmptyState';
import {
  INTEREST_OPTIONS,
  InterestOption,
  loadInterests,
  saveInterests,
} from '../hooks/useOpportunityWorkspace';
import { Opportunity, OpportunityCategory } from '../types/opportunity';

const INTEREST_MATCHERS: Record<InterestOption, (o: Opportunity) => boolean> = {
  Education: (o) => o.category === 'scholarship' || /education|university|shs/i.test(o.description),
  Scholarships: (o) => o.category === 'scholarship',
  Internships: (o) => o.category === 'internship',
  Technology: (o) => /tech|software|digital|iot|data|ai|cloud/i.test(`${o.title} ${o.description}`),
  Entrepreneurship: (o) => /entrepreneur|startup|business|enterprise|grant/i.test(`${o.title} ${o.description}`),
  'Creative industries': (o) => /design|media|storytelling|fashion/i.test(`${o.title} ${o.description}`),
  'Skills training': (o) => o.category === 'training',
  'Community programmes': (o) => o.category === 'programme',
};

const INITIAL_FILTERS: DirectoryFilters = {
  search: '',
  category: 'all',
  region: 'all',
  level: 'all',
  cost: 'all',
  remoteOnly: false,
  closingThisWeek: false,
};

export const DirectoryPage: React.FC = () => {
  const { opportunities, loading } = useDesk();
  const [searchParams, setSearchParams] = useSearchParams();
  const [interests, setInterests] = useState<InterestOption[]>(() => loadInterests());

  const toggleInterest = (item: InterestOption) => {
    setInterests((prev) => {
      const next = prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item];
      saveInterests(next);
      return next;
    });
  };

  const [filters, setFilters] = useState<DirectoryFilters>(() => ({
    ...INITIAL_FILTERS,
    search: searchParams.get('q') || '',
    category:
      (searchParams.get('category') as OpportunityCategory | 'all') || 'all',
    region: searchParams.get('region') || 'all',
    closingThisWeek: searchParams.get('closing') === 'week',
  }));

  useEffect(() => {
    const q = searchParams.get('q') || '';
    const category =
      (searchParams.get('category') as OpportunityCategory | 'all') || 'all';
    const region = searchParams.get('region') || 'all';
    const closing = searchParams.get('closing') === 'week';

    if (q || category !== 'all' || region !== 'all' || closing) {
      setFilters((prev) => ({
        ...prev,
        search: q,
        category,
        region,
        closingThisWeek: closing,
      }));
    }
  }, [searchParams]);

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setSearchParams({});
  };

  const activeListings = useMemo(() => {
    const now = Date.now();
    return opportunities
      .filter((opp) => {
        if (opp.status !== 'published') return false;
        if (new Date(opp.deadline).getTime() < now) return false;

        if (filters.closingThisWeek) {
          const days = getDaysLeft(opp.deadline);
          if (days < 0 || days > 7) return false;
        }
        if (filters.category !== 'all' && opp.category !== filters.category) {
          return false;
        }
        if (filters.region !== 'all' && opp.region !== filters.region) {
          return false;
        }
        if (filters.level !== 'all' && opp.level !== filters.level) {
          return false;
        }
        if (filters.cost === 'free' && !opp.isFree) return false;
        if (filters.cost === 'paid' && opp.isFree) return false;
        if (filters.remoteOnly && !opp.isRemote) return false;

        if (filters.search.trim()) {
          const q = filters.search.trim().toLowerCase();
          const haystack = `${opp.title} ${opp.organisation} ${opp.description} ${opp.region} ${opp.category}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (interests.length > 0) {
          const aMatch = interests.some((i) => INTEREST_MATCHERS[i](a)) ? 1 : 0;
          const bMatch = interests.some((i) => INTEREST_MATCHERS[i](b)) ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
        }
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      });
  }, [opportunities, filters, interests]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <section className="rounded-2xl bg-[#183D32] text-[#F7F6F0] p-6 sm:p-8 space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
          01 — Find Opportunities
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Opportunity Directory
        </h1>
        <p className="text-sm sm:text-base text-white/85 max-w-2xl">
          Filter active internships, scholarships, training, funding, and community programmes. Expired listings are automatically removed.
        </p>
        <div className="pt-1">
          <Link
            to="/safety-check"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/25 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#C4934D]" />
            <span>Found an opportunity elsewhere? Run Opportunity Safety Check</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={handleReset}
      />

      {/* Optional Interest Preferences */}
      <section className="rounded-2xl border border-[#E5E8E3] bg-white p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#202824]">
            Optional: Prioritise by your interests (does not affect eligibility)
          </p>
          {interests.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setInterests([]);
                saveInterests([]);
              }}
              className="text-xs font-semibold text-[#183D32] underline"
            >
              Clear interests
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {INTEREST_OPTIONS.map((item) => {
            const active = interests.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleInterest(item)}
                aria-pressed={active}
                className={`op-btn rounded-xl px-3 py-1.5 text-xs font-semibold min-h-[34px] ${
                  active
                    ? 'bg-[#183D32] text-[#F7F6F0]'
                    : 'bg-[#F7F6F0] border border-[#E5E8E3] text-[#202824] hover:bg-[#E8EEE8]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex items-center justify-between text-xs font-semibold text-[#4A5550]">
        <span>
          Showing {activeListings.length} active{' '}
          {activeListings.length === 1 ? 'opportunity' : 'opportunities'}
        </span>
        {filters.closingThisWeek && (
          <span className="text-[#B91C1C] font-bold">
            Filtered: Closing within 7 days
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <OpportunityCardSkeleton />
          <OpportunityCardSkeleton />
          <OpportunityCardSkeleton />
          <OpportunityCardSkeleton />
        </div>
      ) : activeListings.length === 0 ? (
        <EmptyState
          title="No matching active opportunities"
          description="Try clearing a filter or broadening your search. Expired listings are automatically removed."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-sm font-bold min-h-[44px]"
            >
              Reset all filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {activeListings.map((opp) => {
            const matchedInterest = interests.find((i) => INTEREST_MATCHERS[i](opp));
            return (
              <div key={opp.id} className="space-y-1.5">
                {matchedInterest && (
                  <p className="text-[11px] font-bold text-[#183D32]">
                    Prioritised for your interest: {matchedInterest}
                  </p>
                )}
                <OpportunityCard opportunity={opp} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
