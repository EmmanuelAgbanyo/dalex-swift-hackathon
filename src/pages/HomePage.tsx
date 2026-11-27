import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  GraduationCap,
  Wrench,
  Coins,
  Lightbulb,
  Users,
  Search,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  ShieldCheck,
  MessageSquare,
  Compass,
} from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { useReveal } from '../hooks/useReveal';
import { GHANA_REGIONS, OpportunityCategory } from '../types/opportunity';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { OpenPathFolderCard } from '../components/common/OpenPathFolderCard';
import { ProofCard } from '../components/opportunities/ProofCard';

const VgpuHeroBackdrop = lazy(
  () => import('../components/common/VgpuHeroBackdrop')
);

const RevealBlock: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const { ref, visible } = useReveal();
  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      className={`op-reveal ${className}`}
    >
      {children}
    </div>
  );
};

const CATEGORY_CARDS: {
  id: OpportunityCategory;
  href?: string;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'internship',
    label: 'Internships',
    desc: 'Hands-on placements with Ghanaian and regional teams.',
    icon: Briefcase,
  },
  {
    id: 'scholarship',
    label: 'Scholarships',
    desc: 'SHS, tertiary, and postgraduate tuition support.',
    icon: GraduationCap,
  },
  {
    id: 'training',
    label: 'Skills Training',
    desc: 'Bootcamps, TVET apprenticeships, and digital cohorts.',
    icon: Wrench,
  },
  {
    id: 'funding',
    label: 'Funding & Grants',
    desc: 'Starter capital and enterprise support for young founders.',
    icon: Coins,
  },
  {
    id: 'programme',
    label: 'Community Programmes',
    desc: 'Leadership fellowships, civic labs, and mentorship.',
    icon: Users,
  },
  {
    id: 'funding',
    href: '/discover?q=entrepreneur',
    label: 'Entrepreneurship',
    desc: 'Venture building, incubators, and micro-enterprise pathways.',
    icon: Lightbulb,
  },
];

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'Find',
    desc: 'Explore public opportunities by topic, location or eligibility.',
    icon: Search,
  },
  {
    num: '02',
    title: 'Check the Fit',
    desc: 'Understand the requirements, deadline, original source and last verification date.',
    icon: CheckCircle2,
  },
  {
    num: '03',
    title: 'Take Action',
    desc: 'Open the official application page or save the deadline.',
    icon: ExternalLink,
  },
  {
    num: '04',
    title: 'Keep It Reliable',
    desc: 'Editors verify listings, correct mistakes and archive expired opportunities.',
    icon: ClipboardCheck,
  },
];

const SERVE_PROFILES = [
  {
    title: 'Young People Seeking Opportunities',
    desc: 'Discover opportunities, access clear eligibility details, ask questions and explore practical pathways.',
    image: '/images/opportunity-learning.jpg',
    alt: 'Young Ghanaian student studying with a laptop and notebook in a sunlit campus room',
  },
  {
    title: 'Community Participants',
    desc: 'Join discussions, share experiences and participate in meaningful community initiatives.',
    image: '/images/community-discussion.jpg',
    alt: 'Young Ghanaian community participants in an open group discussion',
  },
  {
    title: 'Facilitators',
    desc: 'Lead conversations, support engagement and provide relevant guidance to applicants.',
    image: '/images/skills-training.jpg',
    alt: 'Mentor guiding young African participants during a hands-on skills workshop',
  },
  {
    title: 'Programme Partners',
    desc: 'Share opportunities, contribute verified programme information and connect with communities.',
    image: '/images/entrepreneurship.jpg',
    alt: 'Young African startup founders planning ideas together in a sunlit workspace',
  },
];

export const HomePage: React.FC = () => {
  const { opportunities, conversations, lowData } = useDesk();
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState('');
  const [searchCategory, setSearchCategory] = useState('all');
  const [searchRegion, setSearchRegion] = useState('all');

  const activeOpportunities = useMemo(() => {
    const now = Date.now();
    return opportunities
      .filter((o) => o.status === 'published' && new Date(o.deadline).getTime() >= now)
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  }, [opportunities]);

  const featuredOpportunities = activeOpportunities.slice(0, 4);
  const featuredProgrammes = activeOpportunities
    .filter((o) => o.category === 'programme' || o.category === 'training')
    .slice(0, 3);

  const featuredConversations = useMemo(() => {
    return conversations.filter((c) => c.status === 'published').slice(0, 3);
  }, [conversations]);

  const proofPreviewOpp =
    activeOpportunities.find((o) => o.proof.confidence === 'Verified') ||
    activeOpportunities[0];

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchText.trim()) params.set('q', searchText.trim());
    if (searchCategory !== 'all') params.set('category', searchCategory);
    if (searchRegion !== 'all') params.set('region', searchRegion);
    navigate(`/discover${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="bg-[#F7F6F0] text-[#202824]">
      {/* SECTION 2: IMMERSIVE HERO EXPERIENCE */}
      <section className="relative overflow-hidden bg-[#133A2E] text-[#FAF8F2]">
        {!lowData && (
          <img
            src="/images/hero-community.jpg"
            alt="Young Ghanaian students and professionals collaborating around a wooden table in an Accra innovation hub"
            className="absolute inset-0 h-full w-full object-cover object-center saturate-[1.12] contrast-[1.04]"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(100deg, rgba(16, 46, 36, 0.80) 0%, rgba(16, 46, 36, 0.44) 55%, rgba(16, 46, 36, 0.18) 100%)',
          }}
        />
        {!lowData && typeof navigator !== 'undefined' && 'gpu' in navigator && (
          <Suspense fallback={null}>
            <VgpuHeroBackdrop disabled={lowData} />
          </Suspense>
        )}

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-28 pb-28 sm:pt-36 sm:pb-36 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-6">
            <p className="op-fade-up inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#E3A83B]">
              <span className="inline-block h-1.5 w-6 rounded-full bg-[#E3A83B]" />
              <span>A Youth Opportunity &amp; Community Network</span>
            </p>

            <h1
              className="op-fade-up text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white max-w-3xl"
              style={{ animationDelay: '60ms' }}
            >
              Your next opportunity starts with a connection.
            </h1>

            <p
              className="op-fade-up text-base sm:text-lg text-white/90 max-w-2xl leading-relaxed"
              style={{ animationDelay: '120ms' }}
            >
              Discover opportunities, join meaningful conversations and connect with practical pathways to learning, growth and support.
            </p>

            <div
              className="op-fade-up flex flex-wrap gap-3 pt-1"
              style={{ animationDelay: '170ms' }}
            >
              <Link
                to="/discover"
                className="op-btn op-btn-lift inline-flex items-center gap-2 rounded-xl bg-[#F7F6F0] text-[#183D32] px-6 py-3.5 text-sm font-bold hover:bg-white min-h-[48px]"
              >
                <span>Explore opportunities</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/conversations"
                className="op-btn inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 text-white px-6 py-3.5 text-sm font-semibold hover:bg-white/20 min-h-[48px]"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Join the conversation</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 op-fade-up" style={{ animationDelay: '180ms' }}>
            <div className="glass-dark rounded-2xl p-5 space-y-3 text-white shadow-lg">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4934D]">
                <ShieldCheck className="h-4 w-4" />
                <span>Transparent Public Desk</span>
              </div>
              <p className="text-sm text-white/90 leading-relaxed">
                Currently listing{' '}
                <strong className="text-white">{activeOpportunities.length} active</strong>{' '}
                opportunities in Ghana — each with source details, Proof Card checks, and automatic deadline expiry.
              </p>
              <Link
                to="/scam-alerts"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F7F6F0] underline underline-offset-4 hover:text-white"
              >
                <span>View public Scam Alerts</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: QUICK OPPORTUNITY DISCOVERY (Floating Glassmorphic Search Panel) */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 -mt-14">
        <form
          onSubmit={handleQuickSearch}
          className="glass-surface rounded-2xl p-4 sm:p-6 shadow-md space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#183D32]">
              Find opportunities that move you forward
            </p>
            <Link
              to="/discover?closing=week"
              className="text-xs font-semibold text-[#183D32] hover:underline"
            >
              View closing this week →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5 relative">
              <Search className="h-4 w-4 text-[#4A5550] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Keyword (e.g. MTN, scholarship, solar, Accra)"
                aria-label="Search opportunities by keyword"
                className="w-full rounded-xl border border-[#E5E8E3] bg-white pl-10 pr-3 py-3 text-sm min-h-[46px]"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="Select opportunity category"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8E3] bg-white px-3 py-3 text-sm min-h-[46px]"
              >
                <option value="all">All categories</option>
                <option value="internship">Internships</option>
                <option value="scholarship">Scholarships</option>
                <option value="training">Skills Training</option>
                <option value="funding">Funding &amp; Grants</option>
                <option value="programme">Community Programmes</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <select
                aria-label="Select region"
                value={searchRegion}
                onChange={(e) => setSearchRegion(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8E3] bg-white px-3 py-3 text-sm min-h-[46px]"
              >
                <option value="all">All regions</option>
                {GHANA_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full rounded-xl bg-[#183D32] text-[#F7F6F0] px-4 py-3 text-sm font-bold hover:bg-[#122e25] transition-colors min-h-[46px]"
              >
                Search
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* SECTION 4: OPPORTUNITY CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-20 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
              Browse by pathway
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#202824]">
              Explore credible pathways across Ghana
            </h2>
          </div>
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#183D32] hover:underline"
          >
            <span>Browse all categories</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CATEGORY_CARDS.map((cat) => {
            const Icon = cat.icon;
            return (
              <OpenPathFolderCard
                key={cat.label}
                to={cat.href || `/discover?category=${cat.id}`}
                variant="category"
                tone="sage"
                size="sm"
                category={cat.label}
                title={cat.label}
                supportingText={cat.desc}
                revealNote="Filter active listings in this pathway"
                icon={<Icon className="h-4 w-4" />}
                actionLabel="Explore pathway"
              />
            );
          })}
        </div>
      </section>

      {/* SECTION 5: FEATURED OPPORTUNITIES */}
      <section className="bg-[#E8EEE8]/55 border-y border-[#E5E8E3] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#183D32]">
                Active &amp; checked listings
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#202824]">
                Opportunities worth exploring.
              </h2>
            </div>
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-sm font-bold hover:bg-[#122e25] min-h-[44px]"
            >
              <span>Explore all opportunities</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {featuredOpportunities.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E8E3] bg-white p-8 text-center">
              <p className="text-sm font-semibold text-[#202824]">
                No active opportunities published right now. Check back soon or explore recent community conversations.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {featuredOpportunities.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 6: HOW OPENPATH WORKS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-20">
        <RevealBlock className="space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
            The Service Journey
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#202824]">
            Four clear steps from discovery to action
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {JOURNEY_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold tracking-widest text-[#C4934D]">
                    {step.num}
                  </span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#E8EEE8] text-[#183D32]">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#202824]">{step.title}</h3>
                <p className="text-sm text-[#4A5550] leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
        </RevealBlock>
      </section>

      {/* SECTION 7: CONVERSATIONS — COMMUNITY EXPERIENCE */}
      <section className="bg-white border-y border-[#E5E8E3] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
              OPENPATH Conversations
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#202824]">
              Good opportunities grow through shared knowledge.
            </h2>
            <p className="text-base text-[#4A5550] leading-relaxed">
              Ask questions. Share experiences. Learn from people. Take the next step together. Every question is pre-moderated, and official desk answers are clearly labelled.
            </p>

            <div className="space-y-3 pt-2">
              {featuredConversations.map((thread) => (
                <Link
                  key={thread.id}
                  to="/conversations"
                  className="block rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-4 hover:border-[#183D32]/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#4A5550] mb-1">
                    <span className="font-bold text-[#183D32]">{thread.topic}</span>
                    <span>
                      {thread.replyCount} {thread.replyCount === 1 ? 'reply' : 'replies'} •{' '}
                      {thread.helpfulCount} helpful
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#202824]">{thread.title}</p>
                  <p className="text-xs text-[#4A5550] mt-1">
                    Started by {thread.authorName}
                  </p>
                </Link>
              ))}
            </div>

            <div className="pt-2">
              <Link
                to="/conversations"
                className="inline-flex items-center gap-2 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-3 text-sm font-bold hover:bg-[#122e25] min-h-[44px]"
              >
                <span>Explore conversations</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            {!lowData && (
              <div className="overflow-hidden rounded-2xl border border-[#E5E8E3] shadow-md">
                <img
                  src="/images/community-discussion.jpg"
                  alt="Young Ghanaian community participants and a facilitator in a respectful group discussion"
                  loading="lazy"
                  className="w-full h-[360px] sm:h-[440px] object-cover saturate-[1.12] contrast-[1.04]"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 8: COMMUNITY PROGRAMMES & PRACTICAL PATHWAYS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 order-2 lg:order-1">
          {!lowData && (
            <div className="overflow-hidden rounded-2xl border border-[#E5E8E3] shadow-md">
              <img
                src="/images/youth-programmes.jpg"
                alt="Young Ghanaians participating in an outdoor community leadership and mentorship workshop"
                loading="lazy"
                className="w-full h-[360px] sm:h-[440px] object-cover saturate-[1.12] contrast-[1.04]"
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
            Community Programmes &amp; Pathways
          </p>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#202824]">
            Beyond opportunities. Into possibilities.
          </h2>
          <p className="text-base text-[#4A5550] leading-relaxed">
            Discover community programmes, training initiatives and practical pathways that help you turn ambition into action.
          </p>

          <div className="space-y-4">
            {featuredProgrammes.slice(0, 2).map((prog) => (
              <OpenPathFolderCard
                key={prog.id}
                to={`/opportunity/${prog.id}`}
                variant="programme"
                tone="amber"
                size="sm"
                category={prog.category}
                title={prog.title}
                subtitle={prog.organisation}
                supportingText={prog.plainSummary || prog.description}
                revealNote={`${prog.isRemote ? 'Remote' : prog.region} • ${prog.proof.confidence}`}
                metaLeft={<span>{prog.isRemote ? 'Remote' : prog.region}</span>}
                actionLabel="View programme"
              />
            ))}
          </div>

          <div className="pt-1">
            <Link
              to="/programmes"
              className="inline-flex items-center gap-2 rounded-xl border border-[#183D32] text-[#183D32] px-5 py-3 text-sm font-bold hover:bg-[#E8EEE8] min-h-[44px]"
            >
              <span>Explore programmes</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 9: WHO WE SERVE */}
      <section className="bg-[#E8EEE8]/55 border-y border-[#E5E8E3] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#183D32]">
              Who We Serve
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#202824]">
              One connected ecosystem for youth development
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SERVE_PROFILES.map((profile) => (
              <article
                key={profile.title}
                className="group op-interactive-card overflow-hidden rounded-2xl border border-[#E5E8E3] bg-white flex flex-col"
              >
                {!lowData && (
                  <div className="overflow-hidden">
                    <img
                      src={profile.image}
                      alt={profile.alt}
                      loading="lazy"
                      className="op-img-zoom h-44 w-full object-cover object-[center_25%]"
                    />
                  </div>
                )}
                <div className="p-5 space-y-2 flex-1">
                  <h3 className="text-base font-bold text-[#202824]">
                    {profile.title}
                  </h3>
                  <p className="text-sm text-[#4A5550] leading-relaxed">
                    {profile.desc}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 10: TRUST AND TRANSPARENCY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
            Trust &amp; Transparency
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#202824]">
            Know where an opportunity comes from.
          </h2>
          <p className="text-base text-[#4A5550] leading-relaxed">
            Every listing displays a Proof Card showing what has been checked, what remains unconfirmed, who reviewed it, and when. We never fabricate verification claims or hide missing details.
          </p>
          <ul className="space-y-2 text-sm text-[#202824] pt-2">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#183D32]" />
              <span>Original source &amp; official destination domain</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#183D32]" />
              <span>No-fee verification &amp; scam-risk screening</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#183D32]" />
              <span>Last-checked date &amp; human editor accountability</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-7">
          {proofPreviewOpp && <ProofCard proof={proofPreviewOpp.proof} />}
        </div>
      </section>

      {/* SECTION 11: ABOUT OPENPATH SUMMARY */}
      <section className="bg-white border-y border-[#E5E8E3] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
              About OPENPATH
            </p>
            <h2 className="text-2xl font-extrabold text-[#202824]">
              Discover. Connect. Progress.
            </h2>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#183D32] hover:underline pt-1"
            >
              <span>Read how OPENPATH works</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#183D32]">
              What We Offer
            </h3>
            <p className="text-sm text-[#4A5550] leading-relaxed">
              Community programmes, public conversations and practical pathways to training or support. This is a service journey, not a sales funnel.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#183D32]">
              Our Commitment
            </h3>
            <p className="text-sm text-[#4A5550] leading-relaxed">
              Nonpartisan public service. No personal application documents collected, no voter or campaign data, and automatic removal of expired listings.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 12: FINAL CALL TO ACTION */}
      <section className="relative overflow-hidden bg-[#133A2E] text-[#FAF8F2]">
        {!lowData && (
          <img
            src="/images/youth-collaboration.jpg"
            alt="Two Ghanaian students reviewing an opportunity together in warm afternoon sunlight"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover saturate-[1.14] contrast-[1.04]"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(16, 46, 36, 0.78) 0%, rgba(16, 46, 36, 0.56) 100%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-20 text-center space-y-5">
          <Compass className="mx-auto h-8 w-8 text-[#C4934D]" />
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Your next step starts here.
          </h2>
          <p className="text-base text-white/85 max-w-xl mx-auto">
            Find an opportunity. Ask a question. Discover a community. Move forward.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 rounded-xl bg-[#F7F6F0] text-[#183D32] px-6 py-3.5 text-sm font-bold hover:bg-white min-h-[48px]"
            >
              <span>Explore opportunities</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/sign-in"
              className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 text-white px-6 py-3.5 text-sm font-semibold hover:bg-white/20 min-h-[48px]"
            >
              <span>Join the community</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
