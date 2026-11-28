import React, { useState } from 'react';
import { useAuth, DEMO_PRESETS } from '../context/AuthContext';
import { Role } from '../types';
import { getActiveExecutionMode } from '../api/client';
import {
  Shield,
  Activity,
  Hospital,
  Heart,
  AlertCircle,
  Menu,
  X,
  Bell,
  LogOut,
  ChevronRight,
  Layers,
  Home,
  Database,
  FileText,
  User,
  Settings,
  RefreshCw,
  Droplet,
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: any;
  badge?: string | number;
}

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  navItems: NavItem[];
  children: React.ReactNode;
  onOpenDocs: () => void;
  onOpenNotifications: () => void;
  onBackToPublic: () => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  subtitle,
  activeTab,
  onTabChange,
  navItems,
  children,
  onOpenDocs,
  onOpenNotifications,
  onBackToPublic,
}) => {
  const { user, activeRole, switchRole, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const roleConfigs: Record<Role, { name: string; color: string; icon: any }> = {
    ADMIN: { name: 'System Admin', color: 'bg-slate-900 text-white', icon: Shield },
    BLOOD_BANK_STAFF: { name: 'Blood Bank Staff', color: 'bg-red-800 text-white', icon: Activity },
    HOSPITAL_STAFF: { name: 'Hospital Liaison', color: 'bg-blue-800 text-white', icon: Hospital },
    DONOR: { name: 'Donor Member', color: 'bg-emerald-800 text-white', icon: Heart },
    REQUESTER: { name: 'Patient Requester', color: 'bg-amber-800 text-white', icon: AlertCircle },
  };

  const currentRoleConfig = activeRole ? roleConfigs[activeRole] : roleConfigs.ADMIN;
  const RoleIcon = currentRoleConfig.icon;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
      {/* Top Academic Advisory Ribbon */}
      <div className="bg-slate-950 text-slate-300 text-[11px] px-4 py-1.5 flex items-center justify-between border-b border-slate-800 z-30">
        <div className="flex items-center gap-2 truncate">
          <span className="bg-red-700 text-white uppercase text-[9px] font-black px-1.5 py-0.5 rounded tracking-wider">
            Protected Portal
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
            LifeFlow B.Tech Final Year CSE Capstone • Role: {currentRoleConfig.name} • {user?.email}
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-slate-300 shrink-0">
          <button
            onClick={onOpenDocs}
            className="text-red-400 hover:text-white underline font-semibold transition-colors cursor-pointer"
          >
            Spring Boot &amp; PostgreSQL Docs
          </button>
          <button
            onClick={onBackToPublic}
            className="text-slate-300 hover:text-white underline transition-colors cursor-pointer"
          >
            Back to Public Website
          </button>
        </div>
      </div>

      <div className="flex flex-1 relative">
        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden backdrop-blur-xs"
          />
        )}

        {/* Collapsible Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Brand header */}
          <div className="h-16 px-6 border-b border-slate-800 flex items-center justify-between">
            <button
              onClick={onBackToPublic}
              className="flex items-center gap-2.5 text-left group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-red-700 flex items-center justify-center text-white shadow-md">
                <Droplet className="w-5 h-5 fill-white" />
              </div>
              <div>
                <span className="font-black text-base text-white tracking-tight group-hover:text-red-400 transition-colors block leading-tight">
                  LifeFlow
                </span>
                <span className="text-[10px] text-slate-400 font-mono block">PORTAL DASHBOARD</span>
              </div>
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active User Context Banner */}
          <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-xl border border-slate-700/60 space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-red-950 text-red-400 border border-red-800/50">
                <RoleIcon className="w-3.5 h-3.5" />
              </div>
              <span className="text-[11px] font-bold text-red-300 uppercase tracking-wider truncate">
                {currentRoleConfig.name}
              </span>
            </div>
            <div className="font-bold text-xs text-white truncate">{user?.fullName || 'Authorized User'}</div>
            <div className="text-[10px] text-slate-400 truncate">{user?.email}</div>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-red-700 text-white shadow-sm font-bold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        isActive ? 'bg-red-900 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Footer Controls */}
          <div className="p-3 border-t border-slate-800 space-y-1 text-xs">
            <button
              onClick={onOpenDocs}
              className="w-full flex items-center gap-2 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <Layers className="w-4 h-4 text-slate-400" />
              <span>B.Tech Specs &amp; Postman</span>
            </button>

            <button
              onClick={logout}
              className="w-full flex items-center gap-2 px-3 py-2 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out Session</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between z-20 shadow-xs">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Breadcrumb Path */}
              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={onBackToPublic}
                  className="text-slate-500 hover:text-slate-800 font-medium hidden sm:inline"
                >
                  Portal Home
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
                <span className="text-slate-500 font-medium">{currentRoleConfig.name}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-slate-900">{title}</span>
              </div>
            </div>

            {/* Right Topbar Controls */}
            <div className="flex items-center gap-3">
              {/* Evaluator Quick Role Switcher */}
              <div className="relative">
                <button
                  onClick={() => setRoleMenuOpen(!roleMenuOpen)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer"
                  title="Switch Persona for Evaluation"
                >
                  <RefreshCw className="w-3 h-3 text-slate-500" />
                  <span className="hidden md:inline">Role Switcher</span>
                </button>

                {roleMenuOpen && (
                  <div
                    onMouseLeave={() => setRoleMenuOpen(false)}
                    className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs divide-y divide-slate-100"
                  >
                    <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Examiner Persona Switch
                    </div>
                    {(['ADMIN', 'BLOOD_BANK_STAFF', 'HOSPITAL_STAFF', 'DONOR', 'REQUESTER'] as Role[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          switchRole(r);
                          setRoleMenuOpen(false);
                        }}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer ${
                          activeRole === r ? 'font-bold text-red-700 bg-red-50/50' : 'text-slate-700'
                        }`}
                      >
                        <span>{DEMO_PRESETS[r].roleName}</span>
                        {activeRole === r && <span className="text-[10px] text-red-600 font-bold">Active</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Notification Trigger */}
              <button
                onClick={onOpenNotifications}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
              </button>

              {/* User Dropdown */}
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-red-700 text-white font-bold text-xs flex items-center justify-center">
                  {user?.fullName?.charAt(0) || 'U'}
                </div>
                <div className="hidden sm:block text-left text-xs">
                  <div className="font-bold text-slate-900 leading-tight truncate max-w-[120px]">
                    {user?.fullName}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">{currentRoleConfig.name}</div>
                </div>
              </div>
            </div>
          </header>

          {/* Page Content Body */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};
