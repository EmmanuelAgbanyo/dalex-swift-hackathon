import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { Shield, RotateCcw } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { auth, isFirebaseConfigured, useEmulators } from '../lib/firebase';
import { UserRole } from '../types/opportunity';

const ROLES: { role: UserRole; title: string; desc: string }[] = [
  { role: 'public', title: 'Public Visitor', desc: 'Browse, filter, check Proof Cards, run Fit Checker (no sign-up).' },
  { role: 'member', title: 'Youth Member', desc: 'Save deadlines, ask pre-moderated questions, report scams.' },
  { role: 'editor', title: 'Desk Editor', desc: 'Run AI Intake, verify Proof Cards, approve/reject listings, moderate Q&A.' },
  { role: 'admin', title: 'Desk Admin', desc: 'Full editor access plus expiry simulation and system oversight.' },
];

export const SignInPage: React.FC = () => {
  const { role, setDemoRole, logout, resetDemoData } = useDesk();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const liveAuth = Boolean(auth && (isFirebaseConfigured || useEmulators));

  const handleFirebaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 space-y-6">
      <div className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#0F6E4A]" />
          <h1 className="text-xl font-extrabold text-[#111814]">
            Account &amp; Role Access
          </h1>
        </div>

        <p className="text-sm text-[#4A5550]">
          Current role: <strong className="uppercase text-[#111814]">{role}</strong>
        </p>

        {liveAuth && (
          <form onSubmit={handleFirebaseLogin} className="space-y-3 border-b border-[#ECEAE2] pb-5">
            <h2 className="text-sm font-bold text-[#111814]">Firebase Sign-In</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="email"
                required
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] px-3 py-2 text-sm min-h-[44px]"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-lg border border-[#C7C4B8] bg-[#F5F4EE] px-3 py-2 text-sm min-h-[44px]"
              />
            </div>
            {error && <p className="text-xs font-semibold text-[#B91C1C]">{error}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-[#111814] text-[#F5F4EE] px-4 py-2 text-sm font-bold min-h-[44px]"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-[#C7C4B8] px-4 py-2 text-sm font-semibold min-h-[44px]"
              >
                Sign Out
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#111814]">
              Demo Role Switcher (For Live Prototype Walkthrough)
            </h2>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1 rounded-lg border border-[#C7C4B8] px-2.5 py-1.5 text-xs font-semibold text-[#4A5550] hover:bg-[#F5F4EE]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Seed Data</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ROLES.map((item) => {
              const active = role === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => {
                    setDemoRole(item.role);
                    navigate(item.role === 'editor' || item.role === 'admin' ? '/editor' : '/');
                  }}
                  className={`text-left rounded-xl border p-3.5 transition-colors min-h-[84px] ${
                    active
                      ? 'border-[#0F6E4A] bg-[#ECFDF5]'
                      : 'border-[#DCDAD0] bg-[#F5F4EE]/60 hover:bg-[#E7E5DC]'
                  }`}
                >
                  <p className="text-sm font-bold text-[#111814]">{item.title}</p>
                  <p className="text-xs text-[#4A5550] mt-1">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
