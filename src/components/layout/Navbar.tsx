import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  Wifi,
  Bookmark,
  ClipboardCheck,
  LogOut,
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  Coins,
  Lightbulb,
  Compass,
  ShieldAlert,
  Clock,
  Users,
  ArrowRight,
} from 'lucide-react';
import { useDesk } from '../../context/DeskContext';

const DISCOVER_ITEMS = [
  { label: 'All opportunities', desc: 'Browse all active verified & reviewed listings', to: '/discover', icon: Compass },
  { label: 'Closing this week', desc: 'Deadlines within the next 7 days', to: '/discover?closing=week', icon: Clock },
  { label: 'Internships', desc: 'Work placements and graduate trainee tracks', to: '/discover?category=internship', icon: Briefcase },
  { label: 'Scholarships', desc: 'SHS, tertiary, and postgraduate funding', to: '/discover?category=scholarship', icon: GraduationCap },
  { label: 'Training', desc: 'Digital skills, bootcamps, and TVET', to: '/discover?category=training', icon: Wrench },
  { label: 'Funding', desc: 'Grants and micro-enterprise support', to: '/discover?category=funding', icon: Coins },
  { label: 'Entrepreneurship', desc: 'Incubators and venture-building pathways', to: '/discover?q=entrepreneur', icon: Lightbulb },
  { label: 'Safety Check', desc: 'Check any external announcement for warning signs', to: '/safety-check', icon: ShieldAlert },
  { label: 'Scam Alerts', desc: 'Rejected listings and public safety warnings', to: '/scam-alerts', icon: ShieldAlert },
];

const PROGRAMMES_ITEMS = [
  { label: 'All programmes & pathways', desc: 'Fellowships, civic labs, and training cohorts', to: '/programmes', icon: Users },
  { label: 'Community programmes', desc: 'Leadership and community participation', to: '/discover?category=programme', icon: Compass },
  { label: 'Skills & workshops', desc: 'Practical training and apprenticeships', to: '/discover?category=training', icon: Wrench },
];

function OpenPathMark({ light }: { light: boolean }) {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        width="32"
        height="32"
        rx="8"
        fill={light ? '#F7F6F0' : '#183D32'}
      />
      <path
        d="M10 22V15C10 11.6863 12.6863 9 16 9C19.3137 9 22 11.6863 22 15V22"
        stroke={light ? '#183D32' : '#F7F6F0'}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="16" cy="15.5" r="2.6" fill="#C4934D" />
    </svg>
  );
}

export const Navbar: React.FC = () => {
  const {
    role,
    userLabel,
    lowData,
    toggleLowData,
    notifications,
    opportunities,
    logout,
  } = useDesk();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'discover' | 'programmes' | 'account' | null>(null);

  const headerRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';
  const overHero = isHome && !scrolled && !mobileOpen;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const draftCount = opportunities.filter((o) => o.status === 'draft').length;
  const isAuthenticated = role !== 'public';
  const isEditorOrAdmin = role === 'editor' || role === 'admin';

  // Scroll state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [location.pathname, location.search]);

  // Prevent background scrolling when mobile drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  // Escape & click-outside handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const navItemClass = (active: boolean) =>
    `relative inline-flex items-center gap-1 px-1 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
      overHero
        ? active
          ? 'text-white font-semibold'
          : 'text-white/85 hover:text-white'
        : active
          ? 'text-[#183D32] font-semibold'
          : 'text-[#202824]/80 hover:text-[#183D32]'
    }`;

  const activeIndicator = (active: boolean) =>
    active ? (
      <span
        className={`absolute bottom-0 left-1 right-1 h-0.5 rounded-full ${
          overHero ? 'bg-[#C4934D]' : 'bg-[#183D32]'
        }`}
      />
    ) : null;

  const isDiscoverActive =
    location.pathname === '/discover' ||
    location.pathname.startsWith('/opportunity') ||
    location.pathname === '/scam-alerts';
  const isProgrammesActive = location.pathname === '/programmes';

  const handleSignOut = async () => {
    await logout();
    setOpenMenu(null);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <>
      <header
        ref={headerRef}
        className={`${
          isHome ? 'fixed top-0 inset-x-0' : 'sticky top-0'
        } z-40 transition-all duration-200 ${
          overHero
            ? 'bg-[#183D32]/35 backdrop-blur-md border-b border-white/15 text-white'
            : 'glass-nav shadow-[0_1px_12px_rgba(24,61,50,0.06)] text-[#202824]'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* LEFT: BRAND IDENTITY */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 group focus-visible:rounded-lg"
            aria-label="OPENPATH Home"
          >
            <OpenPathMark light={overHero} />
            <div className="leading-none">
              <span className="block text-[15px] font-extrabold tracking-[0.12em]">
                OPENPATH
              </span>
              <span
                className={`block text-[9.5px] font-semibold tracking-[0.14em] mt-0.5 ${
                  overHero ? 'text-white/75' : 'text-[#4A5550]'
                }`}
              >
                YOUTH OPPORTUNITY DESK
              </span>
            </div>
          </Link>

          {/* CENTRE: PRIMARY NAVIGATION (4 items) */}
          <nav
            className="hidden lg:flex items-center gap-7"
            aria-label="Primary navigation"
          >
            {/* Discover Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'discover'}
                aria-haspopup="true"
                onClick={() =>
                  setOpenMenu((p) => (p === 'discover' ? null : 'discover'))
                }
                className={navItemClass(isDiscoverActive)}
              >
                <span>Discover</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    openMenu === 'discover' ? 'rotate-180' : ''
                  }`}
                />
                {activeIndicator(isDiscoverActive)}
              </button>

              {openMenu === 'discover' && (
                <div
                  role="menu"
                  className="op-menu-in absolute left-0 top-full mt-2 w-[480px] rounded-2xl border border-[#E5E8E3] bg-white/98 backdrop-blur-xl p-3 shadow-xl text-[#202824] grid grid-cols-2 gap-1"
                >
                  {DISCOVER_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.label}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-[#E8EEE8]/70 transition-colors"
                      >
                        <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E8EEE8] text-[#183D32]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span>
                          <span className="block text-xs font-bold text-[#202824]">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-[#4A5550] leading-snug mt-0.5">
                            {item.desc}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <NavLink
              to="/conversations"
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <span>Conversations</span>
                  {activeIndicator(isActive)}
                </>
              )}
            </NavLink>

            {/* Programmes Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'programmes'}
                aria-haspopup="true"
                onClick={() =>
                  setOpenMenu((p) => (p === 'programmes' ? null : 'programmes'))
                }
                className={navItemClass(isProgrammesActive)}
              >
                <span>Programmes</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    openMenu === 'programmes' ? 'rotate-180' : ''
                  }`}
                />
                {activeIndicator(isProgrammesActive)}
              </button>

              {openMenu === 'programmes' && (
                <div
                  role="menu"
                  className="op-menu-in absolute left-0 top-full mt-2 w-72 rounded-2xl border border-[#E5E8E3] bg-white/98 backdrop-blur-xl p-2 shadow-xl text-[#202824] space-y-1"
                >
                  {PROGRAMMES_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.label}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-[#E8EEE8]/70 transition-colors"
                      >
                        <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E8EEE8] text-[#183D32]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span>
                          <span className="block text-xs font-bold text-[#202824]">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-[#4A5550] leading-snug mt-0.5">
                            {item.desc}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <NavLink
              to="/about"
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <span>About</span>
                  {activeIndicator(isActive)}
                </>
              )}
            </NavLink>
          </nav>

          {/* RIGHT: USER ACTIONS */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLowData}
              aria-pressed={lowData}
              aria-label={lowData ? 'Disable low-data mode' : 'Enable low-data mode'}
              title={lowData ? 'Low-Data Mode: ON' : 'Low-Data Mode (3G friendly)'}
              className={`inline-flex items-center justify-center rounded-lg p-2 min-h-[38px] min-w-[38px] transition-colors ${
                lowData
                  ? 'bg-[#C4934D] text-white'
                  : overHero
                    ? 'text-white/80 hover:text-white hover:bg-white/10'
                    : 'text-[#4A5550] hover:text-[#183D32] hover:bg-[#E8EEE8]'
              }`}
            >
              <Wifi className="h-4 w-4" />
            </button>

            {!isAuthenticated ? (
              <>
                <Link
                  to="/sign-in"
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors min-h-[38px] inline-flex items-center ${
                    overHero
                      ? 'text-white/90 hover:text-white hover:bg-white/10'
                      : 'text-[#202824] hover:text-[#183D32] hover:bg-[#E8EEE8]'
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  to="/sign-in"
                  className={`op-btn op-btn-lift inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold min-h-[38px] ${
                    overHero
                      ? 'bg-[#F7F6F0] text-[#183D32] hover:bg-white'
                      : 'bg-[#183D32] text-[#F7F6F0] hover:bg-[#122e25]'
                  }`}
                >
                  <span>Join OpenPath</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/saved"
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors min-h-[38px] ${
                    overHero
                      ? 'text-white/90 hover:text-white hover:bg-white/10'
                      : 'text-[#202824] hover:bg-[#E8EEE8]'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                  <span>My Desk</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#C4934D] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>

                {/* Authenticated Account Menu */}
                <div className="relative">
                  <button
                    type="button"
                    aria-expanded={openMenu === 'account'}
                    aria-haspopup="true"
                    onClick={() =>
                      setOpenMenu((p) => (p === 'account' ? null : 'account'))
                    }
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold min-h-[38px] transition-colors ${
                      overHero
                        ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                        : 'border-[#E5E8E3] bg-white text-[#202824] hover:bg-[#E8EEE8]'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span className="max-w-[110px] truncate">{userLabel}</span>
                    <ChevronDown className="h-3 w-3 opacity-75" />
                  </button>

                  {openMenu === 'account' && (
                    <div
                      role="menu"
                      className="op-menu-in absolute right-0 top-full mt-2 w-60 rounded-2xl border border-[#E5E8E3] bg-white/98 backdrop-blur-xl p-2 shadow-xl text-[#202824] space-y-1"
                    >
                      <div className="px-3 py-2 border-b border-[#E5E8E3]">
                        <p className="text-xs font-bold text-[#202824] truncate">
                          {userLabel}
                        </p>
                        <p className="text-[11px] uppercase tracking-wider text-[#C4934D] font-bold mt-0.5">
                          {role} account
                        </p>
                      </div>

                      <Link
                        to="/saved"
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[#E8EEE8]"
                      >
                        <Bookmark className="h-3.5 w-3.5 text-[#183D32]" />
                        <span>My Desk</span>
                      </Link>

                      {isEditorOrAdmin && (
                        <Link
                          to="/editor"
                          role="menuitem"
                          onClick={() => setOpenMenu(null)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[#E8EEE8]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <ClipboardCheck className="h-3.5 w-3.5 text-[#183D32]" />
                            <span>Editor Desk</span>
                          </span>
                          {draftCount > 0 && (
                            <span className="rounded-full bg-[#183D32] px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {draftCount}
                            </span>
                          )}
                        </Link>
                      )}

                      <Link
                        to="/sign-in"
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[#E8EEE8]"
                      >
                        <User className="h-3.5 w-3.5 text-[#4A5550]" />
                        <span>Switch role / account</span>
                      </Link>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* MOBILE MENU TRIGGER */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-label="Open navigation menu"
            className={`lg:hidden inline-flex items-center justify-center rounded-xl p-2 min-h-[44px] min-w-[44px] transition-colors ${
              overHero
                ? 'text-white hover:bg-white/15'
                : 'text-[#202824] hover:bg-[#E8EEE8]'
            }`}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* MOBILE FULL-HEIGHT SLIDE-OUT NAVIGATION PANEL */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          {/* Backdrop */}
          <div
            className="op-fade-in fixed inset-0 bg-[#183D32]/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />

          {/* Slide-out panel */}
          <div className="op-drawer-in relative z-10 w-full max-w-sm h-full bg-[#F7F6F0] text-[#202824] shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="px-5 h-16 border-b border-[#E5E8E3] flex items-center justify-between">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <OpenPathMark light={false} />
                  <span className="text-sm font-extrabold tracking-[0.12em] text-[#183D32]">
                    OPENPATH
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex items-center justify-center rounded-xl p-2 min-h-[44px] min-w-[44px] text-[#202824] hover:bg-[#E8EEE8]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="p-5 space-y-1" aria-label="Mobile links">
                <NavLink
                  to="/discover"
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-semibold min-h-[48px] ${
                      isActive ? 'bg-[#183D32] text-[#F7F6F0]' : 'hover:bg-[#E8EEE8]'
                    }`
                  }
                >
                  <span>Discover</span>
                  <ArrowRight className="h-4 w-4 opacity-60" />
                </NavLink>
                <NavLink
                  to="/conversations"
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-semibold min-h-[48px] ${
                      isActive ? 'bg-[#183D32] text-[#F7F6F0]' : 'hover:bg-[#E8EEE8]'
                    }`
                  }
                >
                  <span>Conversations</span>
                  <ArrowRight className="h-4 w-4 opacity-60" />
                </NavLink>
                <NavLink
                  to="/programmes"
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-semibold min-h-[48px] ${
                      isActive ? 'bg-[#183D32] text-[#F7F6F0]' : 'hover:bg-[#E8EEE8]'
                    }`
                  }
                >
                  <span>Programmes</span>
                  <ArrowRight className="h-4 w-4 opacity-60" />
                </NavLink>
                <NavLink
                  to="/about"
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-semibold min-h-[48px] ${
                      isActive ? 'bg-[#183D32] text-[#F7F6F0]' : 'hover:bg-[#E8EEE8]'
                    }`
                  }
                >
                  <span>About</span>
                  <ArrowRight className="h-4 w-4 opacity-60" />
                </NavLink>
                <NavLink
                  to="/safety-check"
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold min-h-[44px] ${
                      isActive ? 'bg-[#183D32] text-[#F7F6F0]' : 'text-[#183D32] hover:bg-[#E8EEE8]'
                    }`
                  }
                >
                  <span>Opportunity Safety Check</span>
                  <ArrowRight className="h-4 w-4 opacity-60" />
                </NavLink>
                <NavLink
                  to="/scam-alerts"
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold min-h-[44px] ${
                      isActive ? 'bg-[#B91C1C] text-white' : 'text-[#4A5550] hover:bg-[#E8EEE8]'
                    }`
                  }
                >
                  <span>Scam Alerts</span>
                  <ShieldAlert className="h-4 w-4" />
                </NavLink>
              </nav>

              <div className="px-5 pt-2">
                <button
                  type="button"
                  onClick={toggleLowData}
                  aria-pressed={lowData}
                  className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-3 text-xs font-semibold min-h-[44px] ${
                    lowData
                      ? 'border-[#C4934D] bg-[#C4934D] text-white'
                      : 'border-[#E5E8E3] bg-white text-[#202824]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Wifi className="h-4 w-4" />
                    <span>Low-Data Mode (3G)</span>
                  </span>
                  <span>{lowData ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>

            {/* Mobile Account / CTA Footer */}
            <div className="p-5 border-t border-[#E5E8E3] bg-white space-y-2.5">
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/sign-in"
                    className="w-full inline-flex items-center justify-center rounded-xl bg-[#183D32] text-[#F7F6F0] px-4 py-3 text-sm font-bold min-h-[48px]"
                  >
                    Join OpenPath
                  </Link>
                  <Link
                    to="/sign-in"
                    className="w-full inline-flex items-center justify-center rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] text-[#202824] px-4 py-3 text-sm font-semibold min-h-[48px]"
                  >
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  <div className="pb-1">
                    <p className="text-xs font-bold text-[#202824] truncate">{userLabel}</p>
                    <p className="text-[11px] uppercase tracking-wider font-bold text-[#C4934D]">
                      {role} account
                    </p>
                  </div>

                  <Link
                    to="/saved"
                    className="w-full flex items-center justify-between rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3.5 py-2.5 text-sm font-semibold min-h-[44px]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Bookmark className="h-4 w-4 text-[#183D32]" />
                      <span>My Desk</span>
                    </span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-[#C4934D] px-2 py-0.5 text-xs font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </Link>

                  {isEditorOrAdmin && (
                    <Link
                      to="/editor"
                      className="w-full flex items-center justify-between rounded-xl bg-[#183D32] text-[#F7F6F0] px-3.5 py-2.5 text-sm font-semibold min-h-[44px]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ClipboardCheck className="h-4 w-4" />
                        <span>Editor Desk</span>
                      </span>
                      {draftCount > 0 && (
                        <span className="rounded-full bg-[#C4934D] px-2 py-0.5 text-xs font-bold text-white">
                          {draftCount}
                        </span>
                      )}
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-[#B91C1C] px-3.5 py-2.5 text-sm font-bold min-h-[44px]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign out</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
