import { useCallback, useEffect, useState } from 'react';
import { Opportunity } from '../types/opportunity';

export type JourneyStage =
  | 'discovered'
  | 'reviewing'
  | 'checking_eligibility'
  | 'preparing'
  | 'ready_to_apply'
  | 'link_opened'
  | 'completed_or_paused';

export const JOURNEY_STAGES: Array<{ id: JourneyStage; label: string }> = [
  { id: 'discovered', label: 'Discovered' },
  { id: 'reviewing', label: 'Reviewing' },
  { id: 'checking_eligibility', label: 'Checking eligibility' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready_to_apply', label: 'Ready to apply' },
  { id: 'link_opened', label: 'Application link opened' },
  { id: 'completed_or_paused', label: 'Completed / No longer pursuing' },
];

export type PrepStatus = 'outstanding' | 'needs_attention' | 'ready';

export interface OpportunityWorkspaceState {
  journeyStage: JourneyStage;
  prepStatuses: Record<string, PrepStatus>;
  lastSeenDeadline?: string;
  lastSeenUpdatedAt?: string;
}

const STORAGE_PREFIX = 'openpath_opp_workspace_v1_';
const INTERESTS_KEY = 'openpath_interests_v1';

export const INTEREST_OPTIONS = [
  'Education',
  'Scholarships',
  'Internships',
  'Technology',
  'Entrepreneurship',
  'Creative industries',
  'Skills training',
  'Community programmes',
] as const;

export type InterestOption = (typeof INTEREST_OPTIONS)[number];

export function loadInterests(): InterestOption[] {
  try {
    const raw = localStorage.getItem(INTERESTS_KEY);
    return raw ? (JSON.parse(raw) as InterestOption[]) : [];
  } catch {
    return [];
  }
}

export function saveInterests(interests: InterestOption[]): void {
  try {
    localStorage.setItem(INTERESTS_KEY, JSON.stringify(interests));
  } catch {
    // Ignore storage quota errors
  }
}

export function getWorkspaceSnapshot(opportunityId: string): OpportunityWorkspaceState {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${opportunityId}`);
    if (raw) return JSON.parse(raw) as OpportunityWorkspaceState;
  } catch {
    // Ignore parse errors
  }
  return {
    journeyStage: 'discovered',
    prepStatuses: {},
  };
}

export function useOpportunityWorkspace(opp: Opportunity) {
  const [state, setState] = useState<OpportunityWorkspaceState>(() =>
    getWorkspaceSnapshot(opp.id)
  );
  const [changeNotices, setChangeNotices] = useState<string[]>([]);

  useEffect(() => {
    const loaded = getWorkspaceSnapshot(opp.id);
    const notices: string[] = [];

    if (loaded.lastSeenDeadline && loaded.lastSeenDeadline !== opp.deadline) {
      notices.push('The listed application deadline has changed since your last visit.');
    }
    if (
      loaded.lastSeenUpdatedAt &&
      opp.proof.lastChecked &&
      loaded.lastSeenUpdatedAt !== opp.proof.lastChecked
    ) {
      notices.push('An editor has updated the verification or eligibility record.');
    }
    if (opp.status === 'archived') {
      notices.push('This opportunity has expired and was archived.');
    }

    setChangeNotices(notices);

    const next: OpportunityWorkspaceState = {
      ...loaded,
      lastSeenDeadline: opp.deadline,
      lastSeenUpdatedAt: opp.proof.lastChecked ?? undefined,
    };
    setState(next);
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${opp.id}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, [opp.id, opp.deadline, opp.proof.lastChecked, opp.status]);

  const persist = useCallback(
    (updater: (prev: OpportunityWorkspaceState) => OpportunityWorkspaceState) => {
      setState((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(`${STORAGE_PREFIX}${opp.id}`, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    },
    [opp.id]
  );

  const setJourneyStage = useCallback(
    (journeyStage: JourneyStage) => {
      persist((prev) => ({ ...prev, journeyStage }));
    },
    [persist]
  );

  const setPrepStatus = useCallback(
    (itemLabel: string, status: PrepStatus) => {
      persist((prev) => ({
        ...prev,
        prepStatuses: { ...prev.prepStatuses, [itemLabel]: status },
      }));
    },
    [persist]
  );

  const resetWorkspace = useCallback(() => {
    const fresh: OpportunityWorkspaceState = {
      journeyStage: 'discovered',
      prepStatuses: {},
      lastSeenDeadline: opp.deadline,
      lastSeenUpdatedAt: opp.proof.lastChecked ?? undefined,
    };
    setState(fresh);
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${opp.id}`, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  }, [opp.id, opp.deadline, opp.proof.lastChecked]);

  return {
    journeyStage: state.journeyStage,
    prepStatuses: state.prepStatuses,
    changeNotices,
    setJourneyStage,
    setPrepStatus,
    resetWorkspace,
  };
}
