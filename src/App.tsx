import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { DeskProvider } from './context/DeskContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { SafetyCheckWidget } from './components/safety/SafetyCheckWidget';
import { HomePage } from './pages/HomePage';
import { DirectoryPage } from './pages/DirectoryPage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { ConversationsPage } from './pages/ConversationsPage';
import { ProgrammesPage } from './pages/ProgrammesPage';
import { AboutPage } from './pages/AboutPage';
import { SavedPage } from './pages/SavedPage';
import { ScamAlertsPage } from './pages/ScamAlertsPage';
import { SafetyCheckPage } from './pages/SafetyCheckPage';
import { EditorDashboardPage } from './pages/EditorDashboardPage';
import { SignInPage } from './pages/SignInPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export const App: React.FC = () => {
  return (
    <DeskProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#F7F6F0] text-[#202824]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/discover" element={<DirectoryPage />} />
              <Route path="/opportunity/:id" element={<OpportunityDetailPage />} />
              <Route path="/conversations" element={<ConversationsPage />} />
              <Route path="/programmes" element={<ProgrammesPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/saved" element={<SavedPage />} />
              <Route path="/scam-alerts" element={<ScamAlertsPage />} />
              <Route path="/safety-check" element={<SafetyCheckPage />} />
              <Route path="/editor" element={<EditorDashboardPage />} />
              <Route path="/sign-in" element={<SignInPage />} />
            </Routes>
          </main>
          <Footer />
          <SafetyCheckWidget />
        </div>
      </BrowserRouter>
    </DeskProvider>
  );
};

export default App;
