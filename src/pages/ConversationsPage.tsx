import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  ArrowBigUp,
  ArrowBigDown,
  Reply,
  Flag,
  Plus,
  Pencil,
  Trash2,
  ShieldAlert,
  BadgeCheck,
  ArrowRight,
  MinusSquare,
  PlusSquare,
} from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import {
  CONVERSATION_TOPICS,
  ConversationPost,
  ConversationThread,
  ConversationTopic,
  GUEST_DISPLAY_NAMES,
} from '../types/opportunity';
import { EmptyState } from '../components/layout/EmptyState';
import { OpenPathFolderCard } from '../components/common/OpenPathFolderCard';

export const ConversationsPage: React.FC = () => {
  const {
    userId,
    role,
    isAnonymousSession,
    guestDisplayName,
    setGuestDisplayName,
    opportunities,
    conversations,
    conversationPosts,
    createThread,
    replyToThread,
    editContribution,
    deleteContribution,
    voteContribution,
    reportContribution,
    lowData,
  } = useDesk();

  const [selectedTopic, setSelectedTopic] = useState<ConversationTopic | 'All'>('All');
  const [sortBy, setSortBy] = useState<'recent' | 'active' | 'helpful'>('helpful');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [collapsedPostIds, setCollapsedPostIds] = useState<Record<string, boolean>>({});

  const toggleCollapse = (postId: string) => {
    setCollapsedPostIds((p) => ({ ...p, [postId]: !p[postId] }));
  };

  // New Thread Composer
  const [showComposer, setShowComposer] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newTopic, setNewTopic] = useState<ConversationTopic>('Opportunities');
  const [newOppId, setNewOppId] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState(guestDisplayName);
  const [composerMsg, setComposerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Reply / Edit / Report states
  const [replyTarget, setReplyTarget] = useState<{ threadId: string; parentPostId: string | null } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyMsg, setReplyMsg] = useState<string | null>(null);

  const [editing, setEditing] = useState<{ targetType: 'thread' | 'post'; targetId: string; title?: string; body: string } | null>(null);
  const [reporting, setReporting] = useState<{ targetType: 'thread' | 'post'; targetId: string } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  const activeOpps = useMemo(
    () => opportunities.filter((o) => o.status === 'published'),
    [opportunities]
  );

  const visibleThreads = useMemo(() => {
    const filtered = conversations
      .filter((c) => c.status === 'published')
      .filter((c) => (selectedTopic === 'All' ? true : c.topic === selectedTopic));

    return [...filtered].sort((a, b) => {
      if (sortBy === 'helpful') return b.helpfulCount - a.helpfulCount;
      if (sortBy === 'active') return b.replyCount - a.replyCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [conversations, selectedTopic, sortBy]);

  const activeThread: ConversationThread | null =
    visibleThreads.find((t) => t.id === activeThreadId) || visibleThreads[0] || null;

  const threadPosts = useMemo(() => {
    if (!activeThread) return [];
    return conversationPosts.filter(
      (p) => p.conversationId === activeThread.id && p.status === 'published'
    );
  }, [conversationPosts, activeThread]);

  const handleStartConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setComposerMsg(null);
    try {
      const created = await createThread({
        title: newTitle,
        body: newBody,
        topic: newTopic,
        opportunityId: newOppId || null,
        authorName: displayNameInput,
      });
      setNewTitle('');
      setNewBody('');
      setNewOppId('');
      setShowComposer(false);
      setActiveThreadId(created.id);
      setComposerMsg({ type: 'ok', text: 'Conversation posted.' });
    } catch (err) {
      setComposerMsg({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget) return;
    setReplyMsg(null);
    try {
      await replyToThread({
        conversationId: replyTarget.threadId,
        parentPostId: replyTarget.parentPostId,
        content: replyText,
        authorName: displayNameInput,
      });
      setReplyText('');
      setReplyTarget(null);
      setReplyMsg('Reply posted.');
    } catch (err) {
      setReplyMsg((err as Error).message);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await editContribution(editing);
    setEditing(null);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reporting) return;
    try {
      await reportContribution(reporting.targetType, reporting.targetId, reportReason);
      setReporting(null);
      setReportReason('');
      setReportMsg('Report sent to moderators. Thank you.');
    } catch (err) {
      setReportMsg((err as Error).message);
    }
  };

  const renderPostTree = (parentId: string | null, depth = 0): React.ReactNode => {
    const children = threadPosts.filter((p) => p.parentPostId === parentId);
    if (children.length === 0) return null;

    return (
      <div className={depth > 0 ? 'mt-3 pl-3.5 sm:pl-5 border-l-2 border-[#E5E8E3] hover:border-[#183D32]/40 transition-colors space-y-3' : 'space-y-3'}>
        {children.map((post: ConversationPost) => {
          const isOwner = post.authorId === userId || role === 'editor' || role === 'admin';
          const upvoted = post.helpfulBy.includes(userId);
          const downvoted = Boolean(post.downvotedBy?.includes(userId));
          const isCollapsed = Boolean(collapsedPostIds[post.id]);
          const childCount = threadPosts.filter((p) => p.parentPostId === post.id).length;
          const isReplyingHere =
            replyTarget?.threadId === activeThread?.id &&
            replyTarget?.parentPostId === post.id;

          return (
            <div
              key={post.id}
              className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0]/60 p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCollapse(post.id)}
                    aria-label={isCollapsed ? 'Expand comment thread' : 'Collapse comment thread'}
                    className="text-[#4A5550] hover:text-[#183D32]"
                  >
                    {isCollapsed ? (
                      <PlusSquare className="h-3.5 w-3.5" />
                    ) : (
                      <MinusSquare className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <span className="font-bold text-[#202824]">{post.authorName}</span>
                  {(post.authorRole === 'editor' || post.authorRole === 'admin') && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E8EEE8] px-2 py-0.5 text-[10px] font-bold text-[#183D32]">
                      <BadgeCheck className="h-3 w-3" />
                      Facilitator / Desk
                    </span>
                  )}
                  <span className="text-[#4A5550]">
                    •{' '}
                    {new Date(post.createdAt).toLocaleDateString('en-GH', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                {isCollapsed && (
                  <span className="text-[11px] font-semibold text-[#4A5550]">
                    Collapsed ({childCount} {childCount === 1 ? 'reply' : 'replies'})
                  </span>
                )}
              </div>

              {!isCollapsed && (
                <>
                  {editing?.targetType === 'post' && editing.targetId === post.id ? (
                    <form onSubmit={handleSaveEdit} className="space-y-2">
                      <textarea
                        rows={2}
                        value={editing.body}
                        onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                        className="w-full rounded-lg border border-[#E5E8E3] bg-white p-2.5 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="rounded-lg bg-[#183D32] text-[#F7F6F0] px-3 py-1.5 text-xs font-bold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="rounded-lg border border-[#E5E8E3] bg-white px-3 py-1.5 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="text-sm text-[#202824] leading-relaxed">{post.content}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    {/* Reddit-style Upvote / Score / Downvote */}
                    <div className="inline-flex items-center rounded-lg border border-[#E5E8E3] bg-white">
                      <button
                        type="button"
                        aria-label="Upvote comment"
                        onClick={() => voteContribution('post', post.id, 'up')}
                        className={`p-1.5 rounded-l-lg transition-colors ${
                          upvoted
                            ? 'bg-[#183D32] text-[#F7F6F0]'
                            : 'text-[#4A5550] hover:text-[#183D32] hover:bg-[#E8EEE8]'
                        }`}
                      >
                        <ArrowBigUp className="h-4 w-4" />
                      </button>
                      <span className="px-2 font-bold text-[#202824] tabular-nums">
                        {post.helpfulCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Downvote comment"
                        onClick={() => voteContribution('post', post.id, 'down')}
                        className={`p-1.5 rounded-r-lg transition-colors ${
                          downvoted
                            ? 'bg-[#B91C1C] text-white'
                            : 'text-[#4A5550] hover:text-[#B91C1C] hover:bg-[#FEF2F2]'
                        }`}
                      >
                        <ArrowBigDown className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setReplyTarget({ threadId: post.conversationId, parentPostId: post.id });
                        setReplyText('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-[#183D32] hover:bg-[#E8EEE8] min-h-[34px]"
                    >
                      <Reply className="h-3.5 w-3.5" />
                      <span>Reply</span>
                    </button>

                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({ targetType: 'post', targetId: post.id, body: post.content })
                          }
                          className="inline-flex items-center gap-1 text-[#4A5550] hover:text-[#183D32]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteContribution('post', post.id)}
                          className="inline-flex items-center gap-1 text-[#B91C1C] hover:underline"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setReporting({ targetType: 'post', targetId: post.id })}
                      className="ml-auto inline-flex items-center gap-1 text-[#4A5550] hover:text-[#B91C1C]"
                    >
                      <Flag className="h-3 w-3" />
                      <span>Report</span>
                    </button>
                  </div>

                  {isReplyingHere && (
                    <form onSubmit={handlePostReply} className="pt-2 space-y-2">
                      <textarea
                        rows={2}
                        required
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Reply as ${displayNameInput || guestDisplayName}...`}
                        className="w-full rounded-lg border border-[#E5E8E3] bg-white p-2.5 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="rounded-lg bg-[#183D32] text-[#F7F6F0] px-4 py-2 text-xs font-bold min-h-[38px]"
                        >
                          Post reply
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyTarget(null)}
                          className="rounded-lg border border-[#E5E8E3] bg-white px-3 py-2 text-xs font-semibold min-h-[38px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {renderPostTree(post.id, depth + 1)}
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      {/* Header Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E8E3] bg-[#183D32] text-[#F7F6F0] grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-4 flex flex-col justify-center">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
            Open Community Conversations
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Good opportunities grow through shared knowledge.
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-xl">
            Ask questions, share experiences, and reply right away — no sign-up required. Choose a display name or post as {guestDisplayName}.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setShowComposer((p) => !p)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F7F6F0] text-[#183D32] px-5 py-2.5 text-sm font-bold hover:bg-white min-h-[44px]"
            >
              <Plus className="h-4 w-4" />
              <span>Start a conversation</span>
            </button>
            <Link
              to="/scam-alerts"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 min-h-[44px]"
            >
              <ShieldAlert className="h-4 w-4 text-[#C4934D]" />
              <span>Scam Alerts</span>
            </Link>
          </div>
        </div>

        {!lowData && (
          <div className="lg:col-span-5">
            <img
              src="/images/community-discussion.jpg"
              alt="Young Ghanaian participants engaged in an open community discussion"
              className="h-56 lg:h-full w-full object-cover"
            />
          </div>
        )}
      </section>

      {/* Guest Identity & Composer */}
      {showComposer && (
        <form
          onSubmit={handleStartConversation}
          className="rounded-2xl border border-[#183D32]/25 bg-white p-6 space-y-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#202824]">Start a conversation</h2>
            {isAnonymousSession && (
              <span className="text-xs text-[#4A5550]">
                Posting as guest — tied to this browser session, no email needed.
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="conv-name" className="block text-xs font-semibold text-[#202824] mb-1">
                Display name (optional)
              </label>
              <input
                id="conv-name"
                type="text"
                value={displayNameInput}
                onChange={(e) => {
                  setDisplayNameInput(e.target.value);
                  setGuestDisplayName(e.target.value);
                }}
                list="guest-name-presets"
                placeholder="Guest Explorer"
                className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
              />
              <datalist id="guest-name-presets">
                {GUEST_DISPLAY_NAMES.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="conv-topic" className="block text-xs font-semibold text-[#202824] mb-1">
                Topic
              </label>
              <select
                id="conv-topic"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value as ConversationTopic)}
                className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
              >
                {CONVERSATION_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="conv-opp" className="block text-xs font-semibold text-[#202824] mb-1">
                Link an opportunity (optional)
              </label>
              <select
                id="conv-opp"
                value={newOppId}
                onChange={(e) => setNewOppId(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
              >
                <option value="">General discussion</option>
                {activeOpps.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="conv-title" className="block text-xs font-semibold text-[#202824] mb-1">
              Discussion title
            </label>
            <input
              id="conv-title"
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. How should I prepare my portfolio for MEST?"
              className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="conv-body" className="block text-xs font-semibold text-[#202824] mb-1">
              Have something to add?
            </label>
            <textarea
              id="conv-body"
              rows={3}
              required
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Share your thoughts, ask a question or help someone understand this opportunity."
              className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-sm font-bold hover:bg-[#122e25] min-h-[44px]"
            >
              {submitting ? 'Posting...' : 'Post contribution'}
            </button>
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="rounded-xl border border-[#E5E8E3] bg-white px-4 py-2.5 text-sm font-semibold min-h-[44px]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {composerMsg && (
        <p
          className={`rounded-xl p-3 text-xs font-semibold ${
            composerMsg.type === 'ok'
              ? 'bg-[#E8EEE8] text-[#183D32]'
              : 'bg-[#FEF2F2] text-[#B91C1C]'
          }`}
        >
          {composerMsg.text}
        </p>
      )}
      {reportMsg && (
        <p className="rounded-xl bg-[#E8EEE8] p-3 text-xs font-semibold text-[#183D32]">
          {reportMsg}
        </p>
      )}

      {/* Community Topic Collection Folders (Restrained variant) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Featured discussion collections">
        {(
          [
            {
              topic: 'Opportunities' as const,
              desc: 'Application tips, eligibility clarifications, and deadline updates.',
            },
            {
              topic: 'Tech & Skills' as const,
              desc: 'Bootcamps, digital hubs, NSS schedules, and portfolio advice.',
            },
            {
              topic: 'Community' as const,
              desc: 'Safety reminders, spotting fake forwards, and local events.',
            },
          ] as const
        ).map((col) => {
          const count = conversations.filter(
            (c) => c.status === 'published' && c.topic === col.topic
          ).length;
          return (
            <OpenPathFolderCard
              key={col.topic}
              to={`/conversations`}
              variant="topic"
              tone="charcoal"
              size="sm"
              category="Topic Collection"
              title={col.topic}
              supportingText={col.desc}
              revealNote={`${count} active ${count === 1 ? 'thread' : 'threads'}`}
              metaLeft={
                <span>
                  {count} {count === 1 ? 'discussion' : 'discussions'}
                </span>
              }
              actionLabel="Browse topic"
            />
          );
        })}
      </section>

      {/* Filters & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...CONVERSATION_TOPICS] as const).map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold min-h-[38px] ${
                selectedTopic === topic
                  ? 'bg-[#183D32] text-[#F7F6F0]'
                  : 'bg-white border border-[#E5E8E3] text-[#202824] hover:bg-[#E8EEE8]'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>

        <select
          aria-label="Sort conversations"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'recent' | 'active' | 'helpful')}
          className="rounded-xl border border-[#E5E8E3] bg-white px-3 py-2 text-xs font-semibold min-h-[38px]"
        >
          <option value="helpful">Sort: Top (Most Upvoted)</option>
          <option value="recent">Sort: New</option>
          <option value="active">Sort: Most Discussed</option>
        </select>
      </div>

      {/* Main Split: Thread List + Active Thread */}
      {visibleThreads.length === 0 ? (
        <EmptyState
          title="No conversations in this topic yet"
          description="Be the first to start a discussion — no registration required."
          action={
            <button
              type="button"
              onClick={() => setShowComposer(true)}
              className="rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-sm font-bold min-h-[44px]"
            >
              Start a conversation
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Thread List */}
          <div className="lg:col-span-5 space-y-3">
            {visibleThreads.map((thread) => {
              const selected = activeThread?.id === thread.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    setActiveThreadId(thread.id);
                    setReplyTarget(null);
                  }}
                  className={`w-full text-left rounded-2xl border p-4 space-y-2 transition-colors ${
                    selected
                      ? 'border-[#183D32] bg-white shadow-sm'
                      : 'border-[#E5E8E3] bg-white/80 hover:border-[#183D32]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-md bg-[#E8EEE8] px-2 py-0.5 font-bold text-[#183D32]">
                      {thread.topic}
                    </span>
                    <span className="text-[#4A5550]">
                      {thread.replyCount} {thread.replyCount === 1 ? 'reply' : 'replies'} •{' '}
                      {thread.helpfulCount} helpful
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-[#202824] leading-snug">
                    {thread.title}
                  </h2>
                  <p className="text-xs text-[#4A5550] line-clamp-2">{thread.body}</p>
                  <p className="text-[11px] font-semibold text-[#4A5550]">
                    By {thread.authorName}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right: Active Thread & Nested Replies */}
          {activeThread && (
            <div className="lg:col-span-7 rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-5">
              <div className="space-y-3 border-b border-[#E5E8E3] pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-[#E8EEE8] px-2.5 py-1 text-xs font-bold text-[#183D32]">
                    {activeThread.topic}
                  </span>
                  <span className="text-xs text-[#4A5550]">
                    {new Date(activeThread.createdAt).toLocaleDateString('en-GH', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold text-[#202824]">
                  {activeThread.title}
                </h2>

                {activeThread.opportunityId && activeThread.opportunityTitle && (
                  <Link
                    to={`/opportunity/${activeThread.opportunityId}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F6F0] border border-[#E5E8E3] px-3 py-1.5 text-xs font-bold text-[#183D32] hover:underline"
                  >
                    <span>Linked opportunity: {activeThread.opportunityTitle}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}

                {editing?.targetType === 'thread' && editing.targetId === activeThread.id ? (
                  <form onSubmit={handleSaveEdit} className="space-y-2 pt-2">
                    <input
                      type="text"
                      value={editing.title || ''}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                      className="w-full rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2 text-sm font-bold"
                    />
                    <textarea
                      rows={3}
                      value={editing.body}
                      onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                      className="w-full rounded-lg border border-[#E5E8E3] bg-[#F7F6F0] p-2.5 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-[#183D32] text-[#F7F6F0] px-3 py-1.5 text-xs font-bold"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        className="rounded-lg border border-[#E5E8E3] px-3 py-1.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-sm text-[#202824] leading-relaxed">
                    {activeThread.body}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <span className="font-bold text-[#202824]">
                    {activeThread.authorName}
                  </span>

                  {/* Reddit-style Upvote / Score / Downvote */}
                  <div className="inline-flex items-center rounded-xl border border-[#E5E8E3] bg-[#F7F6F0]">
                    <button
                      type="button"
                      aria-label="Upvote post"
                      onClick={() => voteContribution('thread', activeThread.id, 'up')}
                      className={`p-1.5 rounded-l-xl transition-colors ${
                        activeThread.helpfulBy.includes(userId)
                          ? 'bg-[#183D32] text-[#F7F6F0]'
                          : 'text-[#4A5550] hover:text-[#183D32] hover:bg-[#E8EEE8]'
                      }`}
                    >
                      <ArrowBigUp className="h-4 w-4" />
                    </button>
                    <span className="px-2.5 font-bold text-[#202824] tabular-nums">
                      {activeThread.helpfulCount}
                    </span>
                    <button
                      type="button"
                      aria-label="Downvote post"
                      onClick={() => voteContribution('thread', activeThread.id, 'down')}
                      className={`p-1.5 rounded-r-xl transition-colors ${
                        activeThread.downvotedBy?.includes(userId)
                          ? 'bg-[#B91C1C] text-white'
                          : 'text-[#4A5550] hover:text-[#B91C1C] hover:bg-[#FEF2F2]'
                      }`}
                    >
                      <ArrowBigDown className="h-4 w-4" />
                    </button>
                  </div>

                  {(activeThread.authorId === userId || role === 'editor' || role === 'admin') && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            targetType: 'thread',
                            targetId: activeThread.id,
                            title: activeThread.title,
                            body: activeThread.body,
                          })
                        }
                        className="inline-flex items-center gap-1 text-[#4A5550] hover:text-[#183D32]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteContribution('thread', activeThread.id)}
                        className="inline-flex items-center gap-1 text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setReporting({ targetType: 'thread', targetId: activeThread.id })
                    }
                    className="ml-auto inline-flex items-center gap-1 text-[#4A5550] hover:text-[#B91C1C]"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Report</span>
                  </button>
                </div>
              </div>

              {/* Report Modal/Inline */}
              {reporting && (
                <form
                  onSubmit={handleReportSubmit}
                  className="rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] p-4 space-y-2"
                >
                  <p className="text-xs font-bold text-[#B91C1C]">
                    Report inappropriate or misleading content
                  </p>
                  <input
                    type="text"
                    required
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Reason for reporting..."
                    className="w-full rounded-lg border border-[#E5E8E3] bg-white px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-lg bg-[#B91C1C] text-white px-3 py-1.5 text-xs font-bold"
                    >
                      Submit report
                    </button>
                    <button
                      type="button"
                      onClick={() => setReporting(null)}
                      className="rounded-lg border border-[#E5E8E3] bg-white px-3 py-1.5 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Direct Reply Composer (always open, zero login wall) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setReplyMsg(null);
                  replyToThread({
                    conversationId: activeThread.id,
                    parentPostId: null,
                    content: replyTarget?.parentPostId ? '' : replyText,
                    authorName: displayNameInput,
                  })
                    .then(() => {
                      setReplyText('');
                      setReplyMsg('Contribution posted.');
                    })
                    .catch((err) => setReplyMsg((err as Error).message));
                }}
                className="rounded-xl bg-[#F7F6F0] border border-[#E5E8E3] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#202824]">
                      Have something to add?
                    </p>
                    <p className="text-xs text-[#4A5550]">
                      Share your thoughts, ask a question or help someone understand this opportunity.
                    </p>
                  </div>
                  <input
                    type="text"
                    aria-label="Guest display name"
                    value={displayNameInput}
                    onChange={(e) => {
                      setDisplayNameInput(e.target.value);
                      setGuestDisplayName(e.target.value);
                    }}
                    placeholder="Guest Explorer"
                    className="rounded-lg border border-[#E5E8E3] bg-white px-2.5 py-1.5 text-xs font-semibold w-40"
                  />
                </div>

                {!replyTarget?.parentPostId && (
                  <>
                    <textarea
                      rows={2}
                      required
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write your reply..."
                      className="w-full rounded-lg border border-[#E5E8E3] bg-white p-2.5 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#183D32] text-[#F7F6F0] px-4 py-2 text-xs font-bold hover:bg-[#122e25] min-h-[40px]"
                    >
                      Post contribution
                    </button>
                  </>
                )}

                {replyMsg && (
                  <p className="text-xs font-semibold text-[#183D32]">{replyMsg}</p>
                )}
              </form>

              {/* Nested Replies */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5550] flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Replies ({threadPosts.length})</span>
                </h3>
                {threadPosts.length === 0 ? (
                  <p className="text-xs text-[#4A5550]">
                    No replies yet. Add the first helpful reply above.
                  </p>
                ) : (
                  renderPostTree(null)
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
