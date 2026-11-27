import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#183D32] text-[#F7F6F0] border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F7F6F0] text-[#183D32] text-xs font-extrabold">
              OP
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-wider">OPENPATH</p>
              <p className="text-[10px] text-white/70 tracking-wide">
                YOUTH OPPORTUNITY DESK
              </p>
            </div>
          </div>
          <p className="text-sm text-white/80 leading-relaxed">
            A nonpartisan digital public service helping young people in Ghana discover verified opportunities, join conversations, and find practical pathways.
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C4934D]">
            Explore
          </h3>
          <ul className="space-y-2 text-sm text-white/85">
            <li>
              <Link to="/discover" className="hover:text-white hover:underline">
                Discover Opportunities
              </Link>
            </li>
            <li>
              <Link to="/conversations" className="hover:text-white hover:underline">
                Conversations
              </Link>
            </li>
            <li>
              <Link to="/programmes" className="hover:text-white hover:underline">
                Community Programmes
              </Link>
            </li>
            <li>
              <Link to="/scam-alerts" className="hover:text-white hover:underline">
                Scam Alerts
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C4934D]">
            Platform
          </h3>
          <ul className="space-y-2 text-sm text-white/85">
            <li>
              <Link to="/about" className="hover:text-white hover:underline">
                About OPENPATH
              </Link>
            </li>
            <li>
              <Link to="/about#guidelines" className="hover:text-white hover:underline">
                Community Guidelines
              </Link>
            </li>
            <li>
              <Link to="/about#privacy" className="hover:text-white hover:underline">
                Privacy &amp; Data Policy
              </Link>
            </li>
            <li>
              <Link to="/about#terms" className="hover:text-white hover:underline">
                Terms of Use
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C4934D]">
            Public Service Commitment
          </h3>
          <p className="text-xs text-white/75 leading-relaxed">
            OPENPATH never collects personal application documents, never charges applicants, and never collects voter or campaign data. Always verify details on official destination portals.
          </p>
          <p className="text-xs text-white/75">
            <Link to="/sign-in" className="underline hover:text-white">
              Account &amp; Role Access
            </Link>
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-white/65">
        OPENPATH — Discover Opportunities. Join Conversations. Find Your Pathway.
      </div>
    </footer>
  );
};
