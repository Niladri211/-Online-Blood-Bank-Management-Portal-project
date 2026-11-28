import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';
import { api, getActiveExecutionMode } from '../api/client';
import {
  Droplet,
  Bell,
  Layers,
  LogOut,
  LogIn,
  ChevronDown,
  Shield,
  Activity,
  Heart,
  Hospital,
  AlertCircle,
} from 'lucide-react';

interface NavbarProps {
  currentView: 'public' | 'dashboard';
  onViewChange: (view: 'public' | 'dashboard') => void;
  onOpenDocs: () => void;
  onOpenNotifications: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onViewChange,
  onOpenDocs,
  onOpenNotifications,
  onOpenAuth,
}) => {
  const { user, activeRole, switchRole, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  useEffect(() => {
    loadUnread();
    const interval = setInterval(loadUnread, 15000);
    return () => clearInterval(interval);
  }, [user]);

  const loadUnread = async () => {
    try {
      const notifs = await api.getNotifications();
      setUnreadCount(notifs.filter((n) => !n.isRead).length);
    } catch {
      // ignore
    }
  };

  const roleLabels: Record<Role, { name: string; color: string; icon: any }> = {
    ADMIN: { name: 'Admin', color: 'bg-slate-900 text-white', icon: Shield },
    BLOOD_BANK_STAFF: { name: 'Bank Staff', color: 'bg-red-800 text-white', icon: Activity },
    HOSPITAL_STAFF: { name: 'Hospital', color: 'bg-blue-800 text-white', icon: Hospital },
    DONOR: { name: 'Donor', color: 'bg-emerald-800 text-white', icon: Heart },
    REQUESTER: { name: 'Requester', color: 'bg-amber-800 text-white', icon: AlertCircle },
  };

  const effectiveRole: Role = activeRole || 'DONOR';
  const CurrentRoleIcon = roleLabels[effectiveRole].icon;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Top Academic Advisory Ribbon */}
      <div className="bg-red-950 text-red-100 text-[11px] px-4 py-1.5 flex items-center justify-between border-b border-red-900">
        <div className="flex items-center gap-2 truncate">
          <span className="bg-red-700 text-white uppercase text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider">
            Academic Project
          </span>
          {getActiveExecutionMode() === 'INTEGRATED' ? (
            <span
              className="bg-emerald-900 text-emerald-200 border border-emerald-700 uppercase text-[9px] font-bold px-2 py-0.5 rounded tracking-wider flex items-center gap-1.5"
              title="Active API: Spring Boot 3.x REST API on port 8080 with PostgreSQL 15 relational persistence"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              INTEGRATED MODE (SPRING BOOT 3.x + POSTGRESQL)
            </span>
          ) : (
            <span
              className="bg-amber-950 text-amber-200 border border-amber-700 uppercase text-[9px] font-bold px-2 py-0.5 rounded tracking-wider flex items-center gap-1.5"
              title="Active API: In-Memory Express REST API on port 3000. Data is session-persisted in memory. Switch VITE_API_MODE to INTEGRATED to run against Spring Boot + PostgreSQL."
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              DEMO MODE (EXPRESS IN-MEMORY • PORT 3000)
            </span>
          )}
          <span className="truncate">
            Online Blood Bank Management Portal • Final Year B.Tech CSE Project • Concurrency-safe inventory allocation
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-red-200 shrink-0 text-[11px]">
          <span>Non-clinical prototype</span>
          <button
            onClick={onOpenDocs}
            className="text-white underline font-semibold hover:text-red-300 transition-colors"
          >
            ER Diagram &amp; Architecture
          </button>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-6">
            <button
              onClick={() => onViewChange('public')}
              className="flex items-center gap-2.5 group text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-red-700 flex items-center justify-center text-white shadow-md shadow-red-700/20 group-hover:bg-red-800 transition-colors">
                <Droplet className="w-6 h-6 fill-white" />
              </div>
              <div>
                <span className="font-extrabold text-lg tracking-tight text-slate-900 group-hover:text-red-700 transition-colors block leading-tight">
                  LifeFlow
                </span>
                <span className="text-[10px] text-slate-500 font-medium block uppercase tracking-wider">
                  Blood Bank Portal
                </span>
              </div>
            </button>

            {/* Navigation links */}
            <nav className="hidden md:flex items-center gap-1 pl-4 border-l border-slate-200">
              <button
                onClick={() => onViewChange('public')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  currentView === 'public'
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                Public Portal
              </button>

              <button
                onClick={() => {
                  if (!user) {
                    onOpenAuth();
                  } else {
                    onViewChange('dashboard');
                  }
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                  currentView === 'dashboard'
                    ? 'bg-red-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span>Dashboard {activeRole ? `(${roleLabels[activeRole].name})` : ''}</span>
              </button>
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {/* Quick Role Switcher for Examination / Demo */}
            <div className="relative">
              <button
                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-all ${roleLabels[effectiveRole].color}`}
                title="Switch role view for project evaluation"
              >
                <CurrentRoleIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {activeRole ? `Role: ${roleLabels[activeRole].name}` : 'Role Preview'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {roleDropdownOpen && (
                <div
                  onMouseLeave={() => setRoleDropdownOpen(false)}
                  className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 divide-y divide-slate-100 text-xs"
                >
                  <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Switch Active Persona
                  </div>
                  {(['ADMIN', 'BLOOD_BANK_STAFF', 'HOSPITAL_STAFF', 'DONOR', 'REQUESTER'] as Role[]).map((r) => {
                    const RoleIcon = roleLabels[r].icon;
                    return (
                      <button
                        key={r}
                        onClick={() => {
                          switchRole(r);
                          setRoleDropdownOpen(false);
                          onViewChange('dashboard');
                        }}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 transition-colors ${
                          activeRole === r ? 'font-bold text-red-700 bg-red-50/50' : 'text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <RoleIcon className="w-4 h-4 text-slate-500" />
                          <span>{roleLabels[r].name}</span>
                        </div>
                        {activeRole === r && <span className="text-[10px] text-red-600 font-bold">Active</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tech Docs / Architecture modal trigger */}
            <button
              onClick={onOpenDocs}
              className="flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 rounded-lg text-xs font-medium transition-colors"
              title="Inspect ER Diagram, Layered Architecture, and Swagger API docs"
            >
              <Layers className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden md:inline">Tech Docs</span>
            </button>

            {/* Notification Bell */}
            <button
              onClick={onOpenNotifications}
              className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              title="System Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-600 rounded-full animate-pulse"></span>
              )}
            </button>

            {/* Auth / Account info */}
            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="hidden lg:block text-right">
                  <div className="text-xs font-semibold text-slate-900 leading-tight truncate max-w-[120px]">
                    {user.fullName}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">{user.email}</div>
                </div>
                <button
                  onClick={logout}
                  className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
