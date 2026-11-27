import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  deleteDoc,
  addDoc,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';
import { onAuthStateChanged, signInAnonymously, signOut } from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import {
  AppNotification,
  AuditLogEntry,
  ContentReport,
  ConversationPost,
  ConversationThread,
  ConversationTopic,
  CorrectionRecord,
  DEFAULT_PROOF_CHECKS,
  Opportunity,
  OpportunityQuestion,
  ProofData,
  SavedOpportunity,
  ScamFlag,
  ScamReport,
  UserRole,
} from '../types/opportunity';
import {
  SEED_CONVERSATION_POSTS,
  SEED_CONVERSATIONS,
  SEED_OPPORTUNITIES,
  SEED_QUESTIONS,
} from '../data/seedOpportunities';
import { auth, db, functions, isFirebaseConfigured, useEmulators } from '../lib/firebase';
import { sanitizeText } from '../lib/sanitize';

const STORAGE_KEYS = {
  opportunities: 'openpath_opportunities_v1',
  questions: 'openpath_questions_v1',
  saved: 'openpath_saved_v1',
  reports: 'openpath_reports_v1',
  audit: 'openpath_audit_v1',
  notifications: 'openpath_notifications_v1',
  lowData: 'openpath_low_data_v1',
  demoRole: 'openpath_demo_role_v1',
  guestId: 'openpath_guest_id_v1',
  guestName: 'openpath_guest_name_v1',
  conversations: 'openpath_conversations_v1',
  conversationPosts: 'openpath_conversation_posts_v1',
  contentReports: 'openpath_content_reports_v1',
  rateLog: 'openpath_rate_log_v1',
  corrections: 'openpath_corrections_v1',
};

function getOrCreateGuestId(): string {
  const existing = loadLocal<string>(STORAGE_KEYS.guestId, '');
  if (existing) return existing;
  const fresh = `guest-${Math.random().toString(36).slice(2, 10)}`;
  saveLocal(STORAGE_KEYS.guestId, fresh);
  return fresh;
}

function checkLocalSafetyAndRate(text: string): void {
  if (/(send\s+momo|processing\s+fee|whatsapp\.com\/send|<script)/i.test(text)) {
    throw new Error(
      'Your contribution was held by our safety filter. Please avoid payment requests or script tags.'
    );
  }
  const now = Date.now();
  const log = loadLocal<{ timestamps: number[]; lastText?: string }>(
    STORAGE_KEYS.rateLog,
    { timestamps: [] }
  );
  const recent = log.timestamps.filter((t) => t > now - 120_000);
  if (recent.length >= 5) {
    throw new Error(
      'You are posting very quickly. Please wait a moment before posting again.'
    );
  }
  if (log.lastText && log.lastText === text.trim()) {
    throw new Error('This exact contribution was just posted.');
  }
  saveLocal(STORAGE_KEYS.rateLog, {
    timestamps: [...recent, now],
    lastText: text.trim(),
  });
}

const useLiveFirebase = Boolean(db && (isFirebaseConfigured || useEmulators));

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in low-end browsers
  }
}

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function buildLocalAiDraft(sourceUrl: string, rawText: string): Opportunity {
  const combined = `${sourceUrl}\n${rawText}`.trim();
  const lower = combined.toLowerCase();
  const flags: ScamFlag[] = [];
  let score = 0;

  if (/(fee|momo|mobile money|ghs\s*\d+|cedis|pay\s+to|registration\s+fee|processing\s+fee)/i.test(combined)) {
    score += 40;
    const match = combined.match(/.{0,35}(fee|momo|ghs\s*\d+|processing).{0,35}/i);
    flags.push({
      type: 'application_fee',
      explanation: 'Mentions an application, registration, or Mobile Money fee.',
      excerpt: match?.[0]?.trim(),
    });
  }

  if (/@(gmail|yahoo|hotmail|outlook)\.com/i.test(combined)) {
    score += 25;
    const match = combined.match(/[a-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook)\.com/i);
    flags.push({
      type: 'free_email',
      explanation: 'Uses a free webmail address instead of an official organisation domain.',
      excerpt: match?.[0],
    });
  }

  if (/(urgent|24 hours|today only|guaranteed|instant|limited slots left|act now)/i.test(combined)) {
    score += 20;
    const match = combined.match(/.{0,25}(urgent|24 hours|today only|guaranteed|instant).{0,25}/i);
    flags.push({
      type: 'urgency',
      explanation: 'Uses high-pressure urgency or guaranteed-outcome language.',
      excerpt: match?.[0]?.trim(),
    });
  }

  if (/(blogspot|wordpress\.com|bit\.ly|tinyurl|whatsapp)/i.test(lower)) {
    score += 25;
    flags.push({
      type: 'domain_mismatch',
      explanation: 'Links to a free blog, URL shortener, or WhatsApp-only channel instead of an official domain.',
      excerpt: sourceUrl || 'Unverified external link',
    });
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const title = sanitizeText(lines[0] || 'AI Extracted Draft Opportunity', 140);
  const firstSentence = sanitizeText(lines.slice(0, 3).join(' ') || rawText, 400);

  const deadline = new Date();
  deadline.setDate(deadline.getDate() + 14);

  return {
    id: `draft-${Date.now()}`,
    title,
    organisation: /un\b|united nations/i.test(combined)
      ? 'Unverified UN-Claiming Sender'
      : 'Extracted Organisation (Verify)',
    category: /scholar/i.test(lower)
      ? 'scholarship'
      : /intern/i.test(lower)
        ? 'internship'
        : /grant|fund/i.test(lower)
          ? 'funding'
          : /train|bootcamp/i.test(lower)
            ? 'training'
            : 'programme',
    description: firstSentence,
    plainSummary:
      score >= 50
        ? 'WARNING: High scam-risk signals detected. Keep as draft or reject to Scam Alerts.'
        : 'AI-extracted draft summary. Editor must verify official link and deadline before publishing.',
    eligibility: [
      {
        field: 'level',
        operator: 'eq',
        value: /shs|wassce/i.test(lower)
          ? 'SHS'
          : /graduate/i.test(lower)
            ? 'graduate'
            : /tertiary|university/i.test(lower)
              ? 'tertiary'
              : 'any',
        label: 'Extracted education requirement (verify against source)',
        sourceExcerpt: sanitizeText(lines[1] || lines[0] || rawText, 160),
      },
    ],
    region: /ashanti|kumasi/i.test(lower)
      ? 'Ashanti'
      : /northern|tamale/i.test(lower)
        ? 'Northern'
        : /accra/i.test(lower)
          ? 'Greater Accra'
          : 'National',
    level: 'any',
    isFree: !flags.some((f) => f.type === 'application_fee'),
    isRemote: /remote|online/i.test(lower),
    deadline: deadline.toISOString(),
    officialUrl: sourceUrl || 'https://example.org',
    sourceUrl: sourceUrl || 'pasted-text',
    status: 'draft',
    proof: {
      checks: DEFAULT_PROOF_CHECKS.map((c) => {
        if (c.key === 'no_fee' && flags.some((f) => f.type === 'application_fee')) {
          return { ...c, status: 'fail', note: 'Fee detected in source text' };
        }
        if (c.key === 'domain_match' && flags.some((f) => f.type === 'domain_mismatch')) {
          return { ...c, status: 'fail', note: 'Suspicious domain/channel' };
        }
        if (c.key === 'contact_confirmed' && flags.some((f) => f.type === 'free_email')) {
          return { ...c, status: 'fail', note: 'Free email detected' };
        }
        return { ...c };
      }),
      confidence: 'Unconfirmed', // AI never marks anything Verified
      lastChecked: null,
      checkedBy: null,
      missing: ['Human editor verification required before publishing'],
    },
    scamRisk: {
      score: Math.min(100, score),
      flags,
    },
    isDemo: true,
    createdAt: new Date().toISOString(),
  };
}

interface DeskContextValue {
  role: UserRole;
  isAnonymousSession: boolean;
  userId: string;
  userLabel: string;
  guestDisplayName: string;
  setGuestDisplayName: (name: string) => void;
  setDemoRole: (role: UserRole) => void;
  logout: () => Promise<void>;
  lowData: boolean;
  toggleLowData: () => void;
  loading: boolean;
  opportunities: Opportunity[];
  questions: OpportunityQuestion[];
  conversations: ConversationThread[];
  conversationPosts: ConversationPost[];
  contentReports: ContentReport[];
  saved: SavedOpportunity[];
  scamReports: ScamReport[];
  auditLog: AuditLogEntry[];
  corrections: CorrectionRecord[];
  notifications: AppNotification[];
  toggleSaveOpportunity: (opp: Opportunity) => Promise<void>;
  isSaved: (opportunityId: string) => boolean;
  submitQuestion: (opportunityId: string, text: string, guestName?: string) => Promise<void>;
  approveQuestion: (questionId: string, answerText?: string) => Promise<void>;
  createThread: (input: {
    title: string;
    body: string;
    topic: ConversationTopic;
    opportunityId?: string | null;
    authorName?: string;
  }) => Promise<ConversationThread>;
  replyToThread: (input: {
    conversationId: string;
    parentPostId?: string | null;
    content: string;
    authorName?: string;
  }) => Promise<ConversationPost>;
  editContribution: (input: {
    targetType: 'thread' | 'post';
    targetId: string;
    title?: string;
    body: string;
  }) => Promise<void>;
  deleteContribution: (targetType: 'thread' | 'post', targetId: string) => Promise<void>;
  toggleHelpful: (targetType: 'thread' | 'post', targetId: string) => Promise<void>;
  voteContribution: (
    targetType: 'thread' | 'post',
    targetId: string,
    direction: 'up' | 'down'
  ) => Promise<void>;
  reportContribution: (
    targetType: 'thread' | 'post',
    targetId: string,
    reason: string
  ) => Promise<void>;
  submitScamReport: (opp: Opportunity, reason: string) => Promise<void>;
  resolveScamReport: (reportId: string, decision: 'confirmed' | 'dismissed') => Promise<void>;
  runAiIntake: (input: { sourceUrl: string; rawText: string }) => Promise<Opportunity>;
  reviewListing: (params: {
    opportunityId: string;
    action: 'approve_publish' | 'reject' | 'edit';
    proof?: ProofData;
    scamAlertNote?: string;
    updates?: Partial<Opportunity>;
  }) => Promise<void>;
  createManualOpportunity: (
    opp: Omit<Opportunity, 'id' | 'createdAt' | 'scamRisk'>
  ) => Promise<Opportunity>;
  applyCorrection: (params: {
    opportunityId: string;
    fieldChanged: string;
    previousValue: string;
    newValue: string;
    reason: string;
    updates: Partial<Opportunity>;
  }) => Promise<void>;
  archiveListing: (opportunityId: string, reason?: string) => Promise<void>;
  restoreListing: (opportunityId: string) => Promise<void>;
  simulateExpiry: (opportunityId?: string) => Promise<{ archivedCount: number; notifiedUsers: number }>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  resetDemoData: () => void;
}

const DeskContext = createContext<DeskContextValue | null>(null);

export const DeskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole>(() =>
    loadLocal<UserRole>(STORAGE_KEYS.demoRole, 'public')
  );
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [firebaseEmail, setFirebaseEmail] = useState<string | null>(null);
  const [isAnonymousFirebase, setIsAnonymousFirebase] = useState<boolean>(false);
  const [localGuestId] = useState<string>(() => getOrCreateGuestId());
  const [guestDisplayName, setGuestDisplayNameState] = useState<string>(() =>
    loadLocal<string>(STORAGE_KEYS.guestName, 'Guest Explorer')
  );
  const [lowData, setLowData] = useState<boolean>(() =>
    loadLocal<boolean>(STORAGE_KEYS.lowData, false)
  );
  const [loading, setLoading] = useState<boolean>(useLiveFirebase);

  const [opportunities, setOpportunities] = useState<Opportunity[]>(() =>
    loadLocal<Opportunity[]>(STORAGE_KEYS.opportunities, SEED_OPPORTUNITIES)
  );
  const [questions, setQuestions] = useState<OpportunityQuestion[]>(() =>
    loadLocal<OpportunityQuestion[]>(STORAGE_KEYS.questions, SEED_QUESTIONS)
  );
  const [conversations, setConversations] = useState<ConversationThread[]>(() =>
    loadLocal<ConversationThread[]>(STORAGE_KEYS.conversations, SEED_CONVERSATIONS)
  );
  const [conversationPosts, setConversationPosts] = useState<ConversationPost[]>(() =>
    loadLocal<ConversationPost[]>(STORAGE_KEYS.conversationPosts, SEED_CONVERSATION_POSTS)
  );
  const [contentReports, setContentReports] = useState<ContentReport[]>(() =>
    loadLocal<ContentReport[]>(STORAGE_KEYS.contentReports, [])
  );
  const [saved, setSaved] = useState<SavedOpportunity[]>(() =>
    loadLocal<SavedOpportunity[]>(STORAGE_KEYS.saved, [])
  );
  const [scamReports, setScamReports] = useState<ScamReport[]>(() =>
    loadLocal<ScamReport[]>(STORAGE_KEYS.reports, [])
  );
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(() =>
    loadLocal<AuditLogEntry[]>(STORAGE_KEYS.audit, [
      {
        id: 'audit-init-1',
        opportunityId: 'mtn-ghana-foundation-scholarship',
        opportunityTitle: 'MTN Ghana Foundation Bright Scholarship',
        editorId: 'editor-ewura',
        editorName: 'Ewura Adams (Desk Editor)',
        action: 'approve_publish',
        details: 'Verified official mtn.com.gh domain and closing date.',
        timestamp: new Date(Date.now() - 86400_000).toISOString(),
      },
      {
        id: 'audit-init-2',
        opportunityId: 'demo-scam-un-youth-grant',
        opportunityTitle: '[DEMO SCAM ALERT] Urgent UN Ghana Youth Cash Grant',
        editorId: 'editor-ewura',
        editorName: 'Ewura Adams (Desk Editor)',
        action: 'reject',
        details: 'Rejected: GHS 150 MoMo fee and Blogspot impersonation.',
        timestamp: new Date(Date.now() - 43200_000).toISOString(),
      },
    ])
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadLocal<AppNotification[]>(STORAGE_KEYS.notifications, [])
  );
  const [corrections, setCorrections] = useState<CorrectionRecord[]>(() =>
    loadLocal<CorrectionRecord[]>(STORAGE_KEYS.corrections, [])
  );

  // Sync low-data class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('low-data', lowData);
    saveLocal(STORAGE_KEYS.lowData, lowData);
  }, [lowData]);

  // Persist local state when not using live Firebase
  useEffect(() => {
    if (!useLiveFirebase) {
      saveLocal(STORAGE_KEYS.opportunities, opportunities);
    }
  }, [opportunities]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.questions, questions);
  }, [questions]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.saved, saved);
  }, [saved]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.reports, scamReports);
  }, [scamReports]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.audit, auditLog);
  }, [auditLog]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.notifications, notifications);
  }, [notifications]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.conversations, conversations);
  }, [conversations]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.conversationPosts, conversationPosts);
  }, [conversationPosts]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.contentReports, contentReports);
  }, [contentReports]);

  useEffect(() => {
    if (!useLiveFirebase) saveLocal(STORAGE_KEYS.corrections, corrections);
  }, [corrections]);

  // Firebase Auth listener when configured (keeps anonymous guests as 'public' role for UI/admin gating)
  useEffect(() => {
    if (!useLiveFirebase || !auth) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUid(null);
        setFirebaseEmail(null);
        setIsAnonymousFirebase(false);
        setRole('public');
        return;
      }
      setFirebaseUid(user.uid);
      setFirebaseEmail(user.email);
      setIsAnonymousFirebase(user.isAnonymous);
      if (user.isAnonymous) {
        setRole('public');
        return;
      }
      const token = await user.getIdTokenResult();
      const claimRole = (token.claims.role as UserRole) || 'member';
      setRole(claimRole);
    });
    return unsub;
  }, []);

  // Firestore real-time listeners when configured
  useEffect(() => {
    if (!useLiveFirebase || !db) return;

    const qOpps = query(collection(db, 'opportunities'), orderBy('deadline', 'asc'));
    const unsubOpps = onSnapshot(
      qOpps,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as Omit<Opportunity, 'id'>),
            id: d.id,
            deadline: toIso(data.deadline),
            createdAt: toIso(data.createdAt),
            proof: {
              ...data.proof,
              lastChecked: data.proof?.lastChecked ? toIso(data.proof.lastChecked) : null,
            },
          } as Opportunity;
        });
        setOpportunities(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    const qConvs = query(collection(db, 'conversations'), orderBy('createdAt', 'desc'));
    const unsubConvs = onSnapshot(qConvs, (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<ConversationThread, 'id'>),
          id: d.id,
          createdAt: toIso(data.createdAt),
        } as ConversationThread;
      });
      setConversations(list);
    });

    const qPosts = query(collection(db, 'conversationPosts'), orderBy('createdAt', 'asc'));
    const unsubPosts = onSnapshot(qPosts, (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<ConversationPost, 'id'>),
          id: d.id,
          createdAt: toIso(data.createdAt),
        } as ConversationPost;
      });
      setConversationPosts(list);
    });

    return () => {
      unsubOpps();
      unsubConvs();
      unsubPosts();
    };
  }, []);

  const userId = firebaseUid || (role === 'public' ? localGuestId : `demo-${role}`);
  const isAnonymousSession = isAnonymousFirebase || role === 'public';
  const userLabel =
    firebaseEmail ||
    (role === 'admin'
      ? 'Admin (Demo)'
      : role === 'editor'
        ? 'Ewura Adams (Editor)'
        : role === 'member'
          ? 'Youth Member (Demo)'
          : guestDisplayName);

  const setGuestDisplayName = (name: string) => {
    const clean = sanitizeText(name, 50) || 'Guest Explorer';
    setGuestDisplayNameState(clean);
    saveLocal(STORAGE_KEYS.guestName, clean);
  };

  /**
   * Silently establishes a Firebase Anonymous Auth session when Firebase is active
   * so guests can post/reply/react without any login wall.
   */
  const ensureGuestSession = async (): Promise<string> => {
    if (useLiveFirebase && auth) {
      if (!auth.currentUser) {
        const cred = await signInAnonymously(auth);
        setFirebaseUid(cred.user.uid);
        setIsAnonymousFirebase(true);
        return cred.user.uid;
      }
      return auth.currentUser.uid;
    }
    return userId;
  };

  const setDemoRole = (newRole: UserRole) => {
    setRole(newRole);
    saveLocal(STORAGE_KEYS.demoRole, newRole);
  };

  const logout = async () => {
    if (useLiveFirebase && auth) {
      await signOut(auth);
    }
    setDemoRole('public');
  };

  const toggleLowData = () => setLowData((prev) => !prev);

  const isSaved = (opportunityId: string) =>
    saved.some((s) => s.opportunityId === opportunityId && s.userId === userId);

  const toggleSaveOpportunity = async (opp: Opportunity) => {
    const uid = await ensureGuestSession();
    const existing = saved.find(
      (s) => s.opportunityId === opp.id && s.userId === uid
    );
    const docId = `${uid}_${opp.id}`;

    if (useLiveFirebase && db) {
      const ref = doc(db, 'savedOpportunities', docId);
      if (existing) {
        await deleteDoc(ref);
      } else {
        await setDoc(ref, {
          userId: uid,
          opportunityId: opp.id,
          opportunityTitle: opp.title,
          deadline: Timestamp.fromDate(new Date(opp.deadline)),
          savedAt: Timestamp.now(),
          reminderSent: false,
          expiryNotified: false,
        });
      }
    }

    if (existing) {
      setSaved((prev) => prev.filter((s) => s.id !== existing.id));
    } else {
      setSaved((prev) => [
        ...prev,
        {
          id: docId,
          userId: uid,
          opportunityId: opp.id,
          opportunityTitle: opp.title,
          deadline: opp.deadline,
          savedAt: new Date().toISOString(),
          reminderSent: false,
          expiryNotified: false,
        },
      ]);
    }
  };

  const submitQuestion = async (
    opportunityId: string,
    text: string,
    guestName?: string
  ) => {
    const uid = await ensureGuestSession();
    if (guestName && guestName.trim()) {
      setGuestDisplayName(guestName);
    }
    const clean = sanitizeText(text, 600);
    if (clean.length < 5) {
      throw new Error('Question must be at least 5 characters.');
    }
    checkLocalSafetyAndRate(clean);

    if (useLiveFirebase && db) {
      await addDoc(collection(db, 'questions'), {
        opportunityId,
        text: clean,
        authorId: uid,
        status: 'pending',
        answer: null,
        createdAt: Timestamp.now(),
      });
    }

    setQuestions((prev) => [
      {
        id: `q-${Date.now()}`,
        opportunityId,
        text: clean,
        authorId: uid,
        status: 'pending',
        answer: null,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const createThread = async ({
    title,
    body,
    topic,
    opportunityId,
    authorName,
  }: {
    title: string;
    body: string;
    topic: ConversationTopic;
    opportunityId?: string | null;
    authorName?: string;
  }): Promise<ConversationThread> => {
    const uid = await ensureGuestSession();
    const displayName =
      sanitizeText(authorName || guestDisplayName, 50) || 'Guest Explorer';
    if (authorName && authorName.trim()) setGuestDisplayName(displayName);

    const safeTitle = sanitizeText(title, 160);
    const safeBody = sanitizeText(body, 2000);
    if (safeTitle.length < 5 || safeBody.length < 5) {
      throw new Error('Title and details must each be at least 5 characters.');
    }
    checkLocalSafetyAndRate(`${safeTitle}::${safeBody}`);

    const linkedOpp = opportunityId
      ? opportunities.find((o) => o.id === opportunityId)
      : null;

    if (useLiveFirebase && functions) {
      try {
        const fn = httpsCallable<Record<string, unknown>, { id: string }>(
          functions,
          'postContribution'
        );
        const res = await fn({
          kind: 'thread',
          title: safeTitle,
          body: safeBody,
          topic,
          opportunityId: linkedOpp?.id || null,
          opportunityTitle: linkedOpp?.title || null,
          authorName: displayName,
        });
        return {
          id: res.data.id,
          title: safeTitle,
          body: safeBody,
          topic,
          opportunityId: linkedOpp?.id || null,
          opportunityTitle: linkedOpp?.title || null,
          authorId: uid,
          authorName: displayName,
          authorRole: isAnonymousSession ? 'guest' : role,
          helpfulBy: [],
          helpfulCount: 0,
          replyCount: 0,
          status: 'published',
          createdAt: new Date().toISOString(),
        };
      } catch (err) {
        if ((err as { code?: string }).code === 'functions/resource-exhausted') {
          throw err;
        }
      }
    }

    const thread: ConversationThread = {
      id: `conv-${Date.now()}`,
      title: safeTitle,
      body: safeBody,
      topic,
      opportunityId: linkedOpp?.id || null,
      opportunityTitle: linkedOpp?.title || null,
      authorId: uid,
      authorName: displayName,
      authorRole: isAnonymousSession ? 'guest' : role,
      helpfulBy: [],
      helpfulCount: 0,
      replyCount: 0,
      status: 'published',
      createdAt: new Date().toISOString(),
    };
    setConversations((prev) => [thread, ...prev]);
    return thread;
  };

  const replyToThread = async ({
    conversationId,
    parentPostId,
    content,
    authorName,
  }: {
    conversationId: string;
    parentPostId?: string | null;
    content: string;
    authorName?: string;
  }): Promise<ConversationPost> => {
    const uid = await ensureGuestSession();
    const displayName =
      sanitizeText(authorName || guestDisplayName, 50) || 'Guest Explorer';
    if (authorName && authorName.trim()) setGuestDisplayName(displayName);

    const safeContent = sanitizeText(content, 1500);
    if (safeContent.length < 2) {
      throw new Error('Reply must be at least 2 characters.');
    }
    checkLocalSafetyAndRate(`${conversationId}::${safeContent}`);

    if (useLiveFirebase && functions) {
      try {
        const fn = httpsCallable<Record<string, unknown>, { id: string }>(
          functions,
          'postContribution'
        );
        const res = await fn({
          kind: 'post',
          conversationId,
          parentPostId: parentPostId || null,
          body: safeContent,
          authorName: displayName,
        });
        return {
          id: res.data.id,
          conversationId,
          parentPostId: parentPostId || null,
          content: safeContent,
          authorId: uid,
          authorName: displayName,
          authorRole: isAnonymousSession ? 'guest' : role,
          helpfulBy: [],
          helpfulCount: 0,
          status: 'published',
          createdAt: new Date().toISOString(),
        };
      } catch (err) {
        if ((err as { code?: string }).code === 'functions/resource-exhausted') {
          throw err;
        }
      }
    }

    const post: ConversationPost = {
      id: `post-${Date.now()}`,
      conversationId,
      parentPostId: parentPostId || null,
      content: safeContent,
      authorId: uid,
      authorName: displayName,
      authorRole: isAnonymousSession ? 'guest' : role,
      helpfulBy: [],
      helpfulCount: 0,
      status: 'published',
      createdAt: new Date().toISOString(),
    };
    setConversationPosts((prev) => [...prev, post]);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, replyCount: c.replyCount + 1 } : c
      )
    );
    return post;
  };

  const editContribution = async ({
    targetType,
    targetId,
    title,
    body,
  }: {
    targetType: 'thread' | 'post';
    targetId: string;
    title?: string;
    body: string;
  }) => {
    const uid = await ensureGuestSession();
    const safeBody = sanitizeText(body, 2000);
    if (safeBody.length < 2) throw new Error('Content cannot be empty.');

    if (targetType === 'thread') {
      const safeTitle = title ? sanitizeText(title, 160) : undefined;
      if (useLiveFirebase && db) {
        await updateDoc(doc(db, 'conversations', targetId), {
          ...(safeTitle ? { title: safeTitle } : {}),
          body: safeBody,
        });
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId && (c.authorId === uid || role === 'editor' || role === 'admin')
            ? { ...c, ...(safeTitle ? { title: safeTitle } : {}), body: safeBody }
            : c
        )
      );
    } else {
      if (useLiveFirebase && db) {
        await updateDoc(doc(db, 'conversationPosts', targetId), {
          content: safeBody,
        });
      }
      setConversationPosts((prev) =>
        prev.map((p) =>
          p.id === targetId && (p.authorId === uid || role === 'editor' || role === 'admin')
            ? { ...p, content: safeBody }
            : p
        )
      );
    }
  };

  const deleteContribution = async (
    targetType: 'thread' | 'post',
    targetId: string
  ) => {
    const uid = await ensureGuestSession();
    if (targetType === 'thread') {
      if (useLiveFirebase && db) {
        await deleteDoc(doc(db, 'conversations', targetId));
      }
      setConversations((prev) =>
        prev.filter(
          (c) => !(c.id === targetId && (c.authorId === uid || role === 'editor' || role === 'admin'))
        )
      );
    } else {
      const targetPost = conversationPosts.find((p) => p.id === targetId);
      if (useLiveFirebase && db) {
        await deleteDoc(doc(db, 'conversationPosts', targetId));
      }
      setConversationPosts((prev) =>
        prev.filter(
          (p) => !(p.id === targetId && (p.authorId === uid || role === 'editor' || role === 'admin'))
        )
      );
      if (targetPost) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetPost.conversationId
              ? { ...c, replyCount: Math.max(0, c.replyCount - 1) }
              : c
          )
        );
      }
    }
  };

  const toggleHelpful = async (
    targetType: 'thread' | 'post',
    targetId: string
  ) => {
    const uid = await ensureGuestSession();
    if (useLiveFirebase && functions) {
      try {
        const fn = httpsCallable(functions, 'toggleHelpfulReaction');
        await fn({ targetType, targetId });
        return;
      } catch {
        // Fallback to local toggle if emulator isn't running
      }
    }

    const updateList = <T extends { id: string; helpfulBy: string[]; helpfulCount: number }>(
      items: T[]
    ): T[] =>
      items.map((item) => {
        if (item.id !== targetId) return item;
        const has = item.helpfulBy.includes(uid);
        const nextBy = has
          ? item.helpfulBy.filter((x) => x !== uid)
          : [...item.helpfulBy, uid];
        return { ...item, helpfulBy: nextBy, helpfulCount: nextBy.length };
      });

    if (targetType === 'thread') {
      setConversations((prev) => updateList(prev));
    } else {
      setConversationPosts((prev) => updateList(prev));
    }
  };

  const voteContribution = async (
    targetType: 'thread' | 'post',
    targetId: string,
    direction: 'up' | 'down'
  ) => {
    const uid = await ensureGuestSession();

    const updateVotes = <
      T extends {
        id: string;
        helpfulBy: string[];
        downvotedBy?: string[];
        helpfulCount: number;
      },
    >(
      items: T[]
    ): T[] =>
      items.map((item) => {
        if (item.id !== targetId) return item;
        const ups = item.helpfulBy || [];
        const downs = item.downvotedBy || [];
        const hasUp = ups.includes(uid);
        const hasDown = downs.includes(uid);

        let nextUps = ups;
        let nextDowns = downs;

        if (direction === 'up') {
          nextUps = hasUp ? ups.filter((x) => x !== uid) : [...ups, uid];
          nextDowns = downs.filter((x) => x !== uid);
        } else {
          nextDowns = hasDown ? downs.filter((x) => x !== uid) : [...downs, uid];
          nextUps = ups.filter((x) => x !== uid);
        }

        return {
          ...item,
          helpfulBy: nextUps,
          downvotedBy: nextDowns,
          helpfulCount: nextUps.length - nextDowns.length,
        };
      });

    if (targetType === 'thread') {
      setConversations((prev) => updateVotes(prev));
    } else {
      setConversationPosts((prev) => updateVotes(prev));
    }
  };

  const reportContribution = async (
    targetType: 'thread' | 'post',
    targetId: string,
    reason: string
  ) => {
    const uid = await ensureGuestSession();
    const clean = sanitizeText(reason, 800);
    if (clean.length < 5) {
      throw new Error('Please provide a brief reason (at least 5 characters).');
    }

    if (useLiveFirebase && db) {
      await addDoc(collection(db, 'contentReports'), {
        targetType,
        targetId,
        reason: clean,
        reporterId: uid,
        status: 'pending',
        createdAt: Timestamp.now(),
      });
    }

    setContentReports((prev) => [
      {
        id: `crep-${Date.now()}`,
        targetType,
        targetId,
        reason: clean,
        reporterId: uid,
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const approveQuestion = async (questionId: string, answerText?: string) => {
    const cleanAns = answerText ? sanitizeText(answerText, 800) : '';
    const answerObj = cleanAns
      ? {
          text: cleanAns,
          authorRole: (role === 'admin' ? 'admin' : 'editor') as 'admin' | 'editor',
          isOfficial: true,
        }
      : null;

    if (useLiveFirebase && db) {
      await updateDoc(doc(db, 'questions', questionId), {
        status: 'approved',
        ...(answerObj ? { answer: answerObj } : {}),
      });
    }

    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? { ...q, status: 'approved', answer: answerObj ?? q.answer }
          : q
      )
    );
  };

  const submitScamReport = async (opp: Opportunity, reason: string) => {
    if (role === 'public') {
      throw new Error('Sign in as a member to report a listing.');
    }
    const clean = sanitizeText(reason, 800);
    if (clean.length < 5) {
      throw new Error('Please describe why this listing looks suspicious.');
    }

    if (useLiveFirebase && db) {
      await addDoc(collection(db, 'scamReports'), {
        opportunityId: opp.id,
        opportunityTitle: opp.title,
        reason: clean,
        reporterId: userId,
        status: 'pending',
        createdAt: Timestamp.now(),
      });
    }

    setScamReports((prev) => [
      {
        id: `rep-${Date.now()}`,
        opportunityId: opp.id,
        opportunityTitle: opp.title,
        reason: clean,
        reporterId: userId,
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const resolveScamReport = async (
    reportId: string,
    decision: 'confirmed' | 'dismissed'
  ) => {
    const report = scamReports.find((r) => r.id === reportId);
    if (!report) return;

    if (useLiveFirebase && db) {
      await updateDoc(doc(db, 'scamReports', reportId), { status: decision });
    }

    setScamReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: decision } : r))
    );

    if (decision === 'confirmed') {
      await reviewListing({
        opportunityId: report.opportunityId,
        action: 'reject',
        scamAlertNote: `Confirmed scam from member report: ${report.reason}`,
      });
    }
  };

  const runAiIntake = async ({
    sourceUrl,
    rawText,
  }: {
    sourceUrl: string;
    rawText: string;
  }): Promise<Opportunity> => {
    if (useLiveFirebase && functions) {
      try {
        const fn = httpsCallable<
          { sourceUrl: string; rawText: string },
          { id: string; draft: Opportunity }
        >(functions, 'intakeWithGemini');
        const res = await fn({ sourceUrl, rawText });
        return { ...res.data.draft, id: res.data.id };
      } catch {
        // Fallback to local structured extractor if emulator/API key isn't active
      }
    }

    const draft = buildLocalAiDraft(sourceUrl, rawText);
    setOpportunities((prev) => [draft, ...prev]);
    setAuditLog((prev) => [
      {
        id: `audit-${Date.now()}`,
        opportunityId: draft.id,
        opportunityTitle: draft.title,
        editorId: userId,
        editorName: userLabel,
        action: 'create_draft',
        details: `AI intake draft created (scamRisk score: ${draft.scamRisk.score}).`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
    return draft;
  };

  const reviewListing = async ({
    opportunityId,
    action,
    proof,
    scamAlertNote,
    updates,
  }: {
    opportunityId: string;
    action: 'approve_publish' | 'reject' | 'edit';
    proof?: ProofData;
    scamAlertNote?: string;
    updates?: Partial<Opportunity>;
  }) => {
    if (useLiveFirebase && functions) {
      try {
        const fn = httpsCallable(functions, 'reviewOpportunity');
        await fn({ opportunityId, action, proof, scamAlertNote, updates });
        return;
      } catch {
        // Fallback to local state update
      }
    }

    const nowIso = new Date().toISOString();
    let targetTitle = '';

    setOpportunities((prev) =>
      prev.map((opp) => {
        if (opp.id !== opportunityId) return opp;
        targetTitle = updates?.title || opp.title;
        const nextStatus =
          action === 'approve_publish'
            ? 'published'
            : action === 'reject'
              ? 'rejected'
              : opp.status;

        return {
          ...opp,
          ...updates,
          status: nextStatus,
          scamAlertNote: scamAlertNote ?? opp.scamAlertNote,
          scamRisk:
            action === 'reject' && opp.scamRisk.score < 50
              ? { ...opp.scamRisk, score: 75 }
              : opp.scamRisk,
          proof: proof
            ? { ...proof, lastChecked: nowIso, checkedBy: userLabel }
            : opp.proof,
        };
      })
    );

    setAuditLog((prev) => [
      {
        id: `audit-${Date.now()}`,
        opportunityId,
        opportunityTitle: targetTitle || opportunityId,
        editorId: userId,
        editorName: userLabel,
        action,
        details: scamAlertNote || `Editor action: ${action}`,
        timestamp: nowIso,
      },
      ...prev,
    ]);
  };

  const simulateExpiry = async (opportunityId?: string) => {
    if (useLiveFirebase && functions) {
      try {
        const fn = httpsCallable<
          { opportunityId?: string },
          { archivedCount: number; notifiedUsers: number }
        >(functions, 'simulateExpiryNow');
        const res = await fn({ opportunityId });
        return res.data;
      } catch {
        // Fallback to local simulation
      }
    }

    const nowMs = Date.now();
    const expiredIds: string[] = [];
    const expiredTitles: Record<string, string> = {};

    setOpportunities((prev) =>
      prev.map((opp) => {
        const isTarget = opportunityId ? opp.id === opportunityId : false;
        const isPast = new Date(opp.deadline).getTime() < nowMs;
        if (opp.status === 'published' && (isTarget || isPast)) {
          expiredIds.push(opp.id);
          expiredTitles[opp.id] = opp.title;
          return {
            ...opp,
            status: 'archived',
            deadline: isTarget ? new Date(nowMs - 60_000).toISOString() : opp.deadline,
          };
        }
        return opp;
      })
    );

    let notifiedUsers = 0;
    if (expiredIds.length > 0) {
      const nowIso = new Date().toISOString();
      setAuditLog((prev) => [
        ...expiredIds.map((id) => ({
          id: `audit-exp-${id}-${Date.now()}`,
          opportunityId: id,
          opportunityTitle: expiredTitles[id],
          editorId: userId,
          editorName: 'Auto-Expiry Sweep',
          action: 'archive_expired' as const,
          details: 'Deadline passed; listing archived and removed from discovery.',
          timestamp: nowIso,
        })),
        ...prev,
      ]);

      const newNotifs: AppNotification[] = [];
      setSaved((prev) =>
        prev.map((s) => {
          if (expiredIds.includes(s.opportunityId) && !s.expiryNotified) {
            notifiedUsers += 1;
            newNotifs.push({
              id: `notif-${s.opportunityId}-${Date.now()}`,
              userId: s.userId,
              opportunityId: s.opportunityId,
              message: `Expired: "${s.opportunityTitle}" has passed its deadline and was archived.`,
              read: false,
              createdAt: nowIso,
            });
            return { ...s, expiryNotified: true };
          }
          return s;
        })
      );
      if (newNotifs.length > 0) {
        setNotifications((prev) => [...newNotifs, ...prev]);
      }
    }

    return { archivedCount: expiredIds.length, notifiedUsers };
  };

  const createManualOpportunity = async (
    draftInput: Omit<Opportunity, 'id' | 'createdAt' | 'scamRisk'>
  ): Promise<Opportunity> => {
    if (role !== 'editor' && role !== 'admin') {
      throw new Error('Only authorised editors or admins can create listings.');
    }
    const nowIso = new Date().toISOString();
    const id = `opp-${Date.now()}`;
    const newOpp: Opportunity = {
      ...draftInput,
      id,
      scamRisk: { score: 0, flags: [] },
      createdAt: nowIso,
      updatedAt: nowIso,
      publishedAt: draftInput.status === 'published' ? nowIso : undefined,
    };

    if (useLiveFirebase && db) {
      await setDoc(doc(db, 'opportunities', id), {
        ...newOpp,
        deadline: Timestamp.fromDate(new Date(newOpp.deadline)),
        createdAt: Timestamp.now(),
        proof: {
          ...newOpp.proof,
          lastChecked: newOpp.proof.lastChecked
            ? Timestamp.fromDate(new Date(newOpp.proof.lastChecked))
            : null,
        },
      });
    }

    setOpportunities((prev) => [newOpp, ...prev]);
    setAuditLog((prev) => [
      {
        id: `audit-${Date.now()}`,
        opportunityId: id,
        opportunityTitle: newOpp.title,
        editorId: userId,
        editorName: userLabel,
        action: newOpp.status === 'published' ? 'approve_publish' : 'create_draft',
        details: `Created via Editorial Control Centre (${newOpp.status}).`,
        timestamp: nowIso,
      },
      ...prev,
    ]);
    return newOpp;
  };

  const applyCorrection = async ({
    opportunityId,
    fieldChanged,
    previousValue,
    newValue,
    reason,
    updates,
  }: {
    opportunityId: string;
    fieldChanged: string;
    previousValue: string;
    newValue: string;
    reason: string;
    updates: Partial<Opportunity>;
  }) => {
    if (role !== 'editor' && role !== 'admin') {
      throw new Error('Only authorised editors or admins can record corrections.');
    }
    const nowIso = new Date().toISOString();
    const target = opportunities.find((o) => o.id === opportunityId);
    if (!target) throw new Error('Opportunity not found.');

    await reviewListing({
      opportunityId,
      action: 'edit',
      updates: { ...updates, updatedAt: nowIso },
      scamAlertNote: undefined,
    });

    const record: CorrectionRecord = {
      id: `corr-${Date.now()}`,
      opportunityId,
      opportunityTitle: target.title,
      fieldChanged,
      previousValue,
      newValue,
      reason: sanitizeText(reason, 400),
      editorId: userId,
      editorName: userLabel,
      timestamp: nowIso,
    };

    setCorrections((prev) => [record, ...prev]);
    setAuditLog((prev) => [
      {
        id: `audit-corr-${Date.now()}`,
        opportunityId,
        opportunityTitle: target.title,
        editorId: userId,
        editorName: userLabel,
        action: 'correction',
        details: `Corrected ${fieldChanged}: "${previousValue}" -> "${newValue}". Reason: ${record.reason}`,
        timestamp: nowIso,
      },
      ...prev,
    ]);
  };

  const archiveListing = async (opportunityId: string, reason?: string) => {
    if (role !== 'editor' && role !== 'admin') {
      throw new Error('Only authorised editors or admins can archive listings.');
    }
    const nowIso = new Date().toISOString();
    const target = opportunities.find((o) => o.id === opportunityId);
    if (!target) return;

    if (useLiveFirebase && db) {
      await updateDoc(doc(db, 'opportunities', opportunityId), {
        status: 'archived',
        reviewStatus: 'archived',
        archivedAt: nowIso,
      });
    }

    setOpportunities((prev) =>
      prev.map((o) =>
        o.id === opportunityId
          ? { ...o, status: 'archived', reviewStatus: 'archived', archivedAt: nowIso }
          : o
      )
    );

    setAuditLog((prev) => [
      {
        id: `audit-arch-${Date.now()}`,
        opportunityId,
        opportunityTitle: target.title,
        editorId: userId,
        editorName: userLabel,
        action: 'archive_expired',
        details: reason || 'Manually archived in Editorial Control Centre.',
        timestamp: nowIso,
      },
      ...prev,
    ]);
  };

  const restoreListing = async (opportunityId: string) => {
    if (role !== 'editor' && role !== 'admin') {
      throw new Error('Only authorised editors or admins can restore listings.');
    }
    const nowIso = new Date().toISOString();
    const target = opportunities.find((o) => o.id === opportunityId);
    if (!target) return;

    if (useLiveFirebase && db) {
      await updateDoc(doc(db, 'opportunities', opportunityId), {
        status: 'draft',
        reviewStatus: 'under_review',
        updatedAt: nowIso,
      });
    }

    setOpportunities((prev) =>
      prev.map((o) =>
        o.id === opportunityId
          ? { ...o, status: 'draft', reviewStatus: 'under_review', updatedAt: nowIso }
          : o
      )
    );

    setAuditLog((prev) => [
      {
        id: `audit-rest-${Date.now()}`,
        opportunityId,
        opportunityTitle: target.title,
        editorId: userId,
        editorName: userLabel,
        action: 'republish',
        details: 'Restored from archive to draft for fresh source verification before publication.',
        timestamp: nowIso,
      },
      ...prev,
    ]);
  };

  const markNotificationRead = async (notificationId: string) => {
    if (useLiveFirebase && db) {
      await updateDoc(doc(db, 'notifications', notificationId), { read: true });
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  };

  const resetDemoData = () => {
    setOpportunities(SEED_OPPORTUNITIES);
    setQuestions(SEED_QUESTIONS);
    setConversations(SEED_CONVERSATIONS);
    setConversationPosts(SEED_CONVERSATION_POSTS);
    setContentReports([]);
    setSaved([]);
    setScamReports([]);
    setNotifications([]);
  };

  const value = useMemo<DeskContextValue>(
    () => ({
      role,
      isAnonymousSession,
      userId,
      userLabel,
      guestDisplayName,
      setGuestDisplayName,
      setDemoRole,
      logout,
      lowData,
      toggleLowData,
      loading,
      opportunities,
      questions,
      conversations,
      conversationPosts,
      contentReports,
      saved,
      scamReports,
      auditLog,
      corrections,
      notifications,
      toggleSaveOpportunity,
      isSaved,
      submitQuestion,
      approveQuestion,
      createThread,
      replyToThread,
      editContribution,
      deleteContribution,
      toggleHelpful,
      voteContribution,
      reportContribution,
      submitScamReport,
      resolveScamReport,
      runAiIntake,
      reviewListing,
      createManualOpportunity,
      applyCorrection,
      archiveListing,
      restoreListing,
      simulateExpiry,
      markNotificationRead,
      resetDemoData,
    }),
    [
      role,
      isAnonymousSession,
      userId,
      userLabel,
      guestDisplayName,
      lowData,
      loading,
      opportunities,
      questions,
      conversations,
      conversationPosts,
      contentReports,
      saved,
      scamReports,
      auditLog,
      corrections,
      notifications,
    ]
  );

  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
};

export function useDesk(): DeskContextValue {
  const ctx = useContext(DeskContext);
  if (!ctx) throw new Error('useDesk must be used inside DeskProvider');
  return ctx;
}
