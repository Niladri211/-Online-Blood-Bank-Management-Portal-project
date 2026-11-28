/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { AdminDashboard } from './components/dashboards/AdminDashboard';
import { DonorDashboard } from './components/dashboards/DonorDashboard';
import { RequesterDashboard } from './components/dashboards/RequesterDashboard';
import { StaffDashboard } from './components/dashboards/StaffDashboard';
import { HospitalDashboard } from './components/dashboards/HospitalDashboard';
import { TechDocsModal } from './components/TechDocsModal';
import { NotificationModal } from './components/NotificationModal';
import { AuthModal } from './components/AuthModal';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { activeRole, toast } = useAuth();
  const [currentView, setCurrentView] = useState<'public' | 'dashboard'>('public');
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setShowAuthModal(true);
  };

  const renderDashboard = () => {
    const dashboardProps = {
      onOpenDocs: () => setShowDocsModal(true),
      onOpenNotifications: () => setShowNotifModal(true),
      onBackToPublic: () => setCurrentView('public'),
    };

    switch (activeRole) {
      case 'ADMIN':
        return <AdminDashboard {...dashboardProps} />;
      case 'DONOR':
        return <DonorDashboard {...dashboardProps} />;
      case 'REQUESTER':
        return <RequesterDashboard {...dashboardProps} />;
      case 'BLOOD_BANK_STAFF':
        return <StaffDashboard {...dashboardProps} />;
      case 'HOSPITAL_STAFF':
        return <HospitalDashboard {...dashboardProps} />;
      default:
        return <AdminDashboard {...dashboardProps} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-red-700 selection:text-white">
      {/* Toast Notification Container */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 animate-bounce duration-300">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold text-white ${
              toast.type === 'error'
                ? 'bg-red-700'
                : toast.type === 'info'
                ? 'bg-slate-900'
                : 'bg-emerald-700'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : toast.type === 'info' ? (
              <Info className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main View Area */}
      {currentView === 'public' ? (
        <>
          <Navbar
            currentView={currentView}
            onViewChange={(v) => setCurrentView(v)}
            onOpenDocs={() => setShowDocsModal(true)}
            onOpenNotifications={() => setShowNotifModal(true)}
            onOpenAuth={() => handleOpenAuth('login')}
          />
          <LandingPage
            onGoToDashboard={() => setCurrentView('dashboard')}
            onOpenAuth={(mode) => handleOpenAuth(mode || 'login')}
            onOpenDocs={() => setShowDocsModal(true)}
          />
        </>
      ) : (
        renderDashboard()
      )}

      {/* Modals */}
      <TechDocsModal isOpen={showDocsModal} onClose={() => setShowDocsModal(false)} />
      <NotificationModal isOpen={showNotifModal} onClose={() => setShowNotifModal(false)} />
      <AuthModal
        isOpen={showAuthModal}
        initialMode={authModalMode}
        onClose={() => setShowAuthModal(false)}
        onSuccessRedirect={() => {
          setShowAuthModal(false);
          setCurrentView('dashboard');
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
