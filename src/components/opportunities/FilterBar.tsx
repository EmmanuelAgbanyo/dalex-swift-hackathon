import React from 'react';
import { Search, Clock, RotateCcw } from 'lucide-react';
import {
  EducationLevel,
  GHANA_REGIONS,
  OpportunityCategory,
} from '../../types/opportunity';

export interface DirectoryFilters {
  search: string;
  category: OpportunityCategory | 'all';
  region: string;
  level: EducationLevel | 'all';
  cost: 'all' | 'free' | 'paid';
  remoteOnly: boolean;
  closingThisWeek: boolean;
}

interface FilterBarProps {
  filters: DirectoryFilters;
  onChange: (next: DirectoryFilters) => void;
  onReset: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChange,
  onReset,
}) => {
  const update = <K extends keyof DirectoryFilters>(
    key: K,
    val: DirectoryFilters[K]
  ) => onChange({ ...filters, [key]: val });

  return (
    <section
      aria-label="Search and filter opportunities"
      className="rounded-xl border border-[#DCDAD0] bg-white p-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#4A5550] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => update('search', e.target.value)}
            placeholder="Search scholarships, internships, MTN, MEST, Kumasi..."
            aria-label="Search opportunities"
            className="w-full rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] pl-10 pr-3 py-2.5 text-sm min-h-[46px]"
          />
        </div>

        <button
          type="button"
          onClick={() => update('closingThisWeek', !filters.closingThisWeek)}
          aria-pressed={filters.closingThisWeek}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-bold min-h-[46px] ${
            filters.closingThisWeek
              ? 'border-[#183D32] bg-[#183D32] text-[#F7F6F0]'
              : 'border-[#E5E8E3] bg-[#F7F6F0] text-[#202824] hover:bg-[#E8EEE8]'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Closing this week</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) =>
            update('category', e.target.value as DirectoryFilters['category'])
          }
          className="rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] px-2.5 py-2 text-sm min-h-[44px]"
        >
          <option value="all">All categories</option>
          <option value="scholarship">Scholarship</option>
          <option value="internship">Internship</option>
          <option value="training">Training</option>
          <option value="funding">Funding / Grant</option>
          <option value="programme">Programme</option>
        </select>

        <select
          aria-label="Filter by region"
          value={filters.region}
          onChange={(e) => update('region', e.target.value)}
          className="rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] px-2.5 py-2 text-sm min-h-[44px]"
        >
          <option value="all">All regions</option>
          {GHANA_REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by education level"
          value={filters.level}
          onChange={(e) =>
            update('level', e.target.value as DirectoryFilters['level'])
          }
          className="rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] px-2.5 py-2 text-sm min-h-[44px]"
        >
          <option value="all">All levels</option>
          <option value="SHS">SHS / TVET</option>
          <option value="tertiary">Tertiary</option>
          <option value="graduate">Graduate</option>
          <option value="any">Any level</option>
        </select>

        <select
          aria-label="Filter by cost"
          value={filters.cost}
          onChange={(e) =>
            update('cost', e.target.value as DirectoryFilters['cost'])
          }
          className="rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] px-2.5 py-2 text-sm min-h-[44px]"
        >
          <option value="all">Free &amp; Paid</option>
          <option value="free">Free only</option>
          <option value="paid">Fee disclosed</option>
        </select>

        <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
          <button
            type="button"
            onClick={() => update('remoteOnly', !filters.remoteOnly)}
            aria-pressed={filters.remoteOnly}
            className={`flex-1 rounded-lg border px-2.5 py-2 text-sm font-semibold min-h-[44px] ${
              filters.remoteOnly
                ? 'border-[#0F6E4A] bg-[#0F6E4A] text-white'
                : 'border-[#C7C4B8] bg-[#F5F4EE] text-[#111814]'
            }`}
          >
            Remote
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Reset filters"
            aria-label="Reset filters"
            className="rounded-lg border border-[#C7C4B8] bg-white p-2.5 text-[#4A5550] hover:bg-[#F5F4EE] min-h-[44px]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
