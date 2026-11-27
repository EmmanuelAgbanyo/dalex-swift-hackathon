import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users, Compass, ArrowRight } from 'lucide-react';
import { useDesk } from '../context/DeskContext';

export const AboutPage: React.FC = () => {
  const { lowData } = useDesk();

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-12">
      <section className="space-y-4">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#C4934D]">
          About OPENPATH
        </p>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#202824]">
          Discover. Connect. Progress.
        </h1>
        <p className="text-base sm:text-lg text-[#4A5550] leading-relaxed max-w-3xl">
          OPENPATH — Youth Opportunity Desk is a nonpartisan, mobile-first digital public service built for young people in Ghana. Our service philosophy is simple: community programmes, public conversations and practical pathways to training or support — a service journey, not a sales funnel.
        </p>
      </section>

      {!lowData && (
        <div className="overflow-hidden rounded-2xl border border-[#E5E8E3]">
          <img
            src="/images/hero-community.jpg"
            alt="Young Ghanaian students and professionals collaborating in an innovation hub"
            className="w-full h-72 sm:h-96 object-cover"
          />
        </div>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-2">
          <Compass className="h-5 w-5 text-[#183D32]" />
          <h2 className="text-base font-bold text-[#202824]">What We Offer</h2>
          <p className="text-sm text-[#4A5550] leading-relaxed">
            Verified opportunity listings, Proof Cards, a quick fit checker, pre-moderated Q&amp;A, and automatic expiry when deadlines pass.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-2">
          <Users className="h-5 w-5 text-[#183D32]" />
          <h2 className="text-base font-bold text-[#202824]">Who We Serve</h2>
          <p className="text-sm text-[#4A5550] leading-relaxed">
            Young people seeking opportunities, community participants, facilitators, and programme partners across all 16 regions of Ghana.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-2">
          <ShieldCheck className="h-5 w-5 text-[#183D32]" />
          <h2 className="text-base font-bold text-[#202824]">How Verification Works</h2>
          <p className="text-sm text-[#4A5550] leading-relaxed">
            AI assists editors by extracting drafts and flagging scam signals, but only authorised human editors can verify Proof Cards and publish listings.
          </p>
        </div>
      </section>

      <section id="guidelines" className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-3">
        <h2 className="text-xl font-bold text-[#202824]">Community Guidelines</h2>
        <p className="text-sm text-[#4A5550] leading-relaxed">
          All questions on OPENPATH are pre-moderated to keep discussions constructive, accurate, and free from spam or impersonation. Official answers from Desk Editors are clearly labelled. Do not share personal phone numbers, Ghana Card numbers, or bank details in public questions.
        </p>
      </section>

      <section id="privacy" className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-3">
        <h2 className="text-xl font-bold text-[#202824]">Privacy &amp; Data Policy</h2>
        <p className="text-sm text-[#4A5550] leading-relaxed">
          OPENPATH never collects CVs, transcripts, identity documents, voter data, or political campaign data. Applications take place directly on the official destination website.
        </p>
      </section>

      <section id="terms" className="rounded-2xl border border-[#E5E8E3] bg-white p-6 sm:p-8 space-y-3">
        <h2 className="text-xl font-bold text-[#202824]">Terms of Use</h2>
        <p className="text-sm text-[#4A5550] leading-relaxed">
          The Fit Checker compares your answers against excerpts from published listings to help you prepare — it does not guarantee eligibility or selection. Always confirm final criteria on the official application portal.
        </p>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/discover"
          className="inline-flex items-center gap-2 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-3 text-sm font-bold min-h-[44px]"
        >
          <span>Explore opportunities</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/scam-alerts"
          className="inline-flex items-center gap-2 rounded-xl border border-[#E5E8E3] bg-white text-[#202824] px-5 py-3 text-sm font-bold min-h-[44px]"
        >
          <span>View Scam Alerts</span>
        </Link>
      </div>
    </div>
  );
};
