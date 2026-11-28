import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { DashboardStats, BloodBank, Hospital } from '../../types';
import { DashboardLayout } from '../DashboardLayout';
import {
  Users,
  Building2,
  Hospital as HospitalIcon,
  Droplet,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Search,
  Filter,
  Check,
  X,
  Download,
  Activity,
  BarChart3,
  Layers,
  Settings,
} from 'lucide-react';

interface AdminDashboardProps {
  onOpenDocs: () => void;
  onOpenNotifications: () => void;
  onBackToPublic: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onOpenDocs,
  onOpenNotifications,
  onBackToPublic,
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Tabs inside admin
  const [adminTab, setAdminTab] = useState<string>('overview');
  const [userSearch, setUserSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  // Confirmation Dialog
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [dashStats, userList, banks, hosps, logs] = await Promise.all([
        api.getAdminDashboard(),
        api.getUsers(),
        api.getBloodBanks(),
        api.getHospitals(),
        api.getAuditLogs(),
      ]);
      setStats(dashStats);
      setUsers(userList);
      setBloodBanks(banks);
      setHospitals(hosps);
      setAuditLogs(logs);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const promptToggleUser = (userId: number, currentStatus: boolean, fullName: string) => {
    setConfirmModal({
      isOpen: true,
      title: currentStatus ? 'Deactivate User Account' : 'Reactivate User Account',
      message: `Are you sure you want to ${currentStatus ? 'deactivate' : 'reactivate'} the account for ${fullName}? They will ${currentStatus ? 'lose' : 'regain'} access immediately.`,
      onConfirm: async () => {
        try {
          await api.toggleUserStatus(userId, !currentStatus);
          setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, isActive: !currentStatus } : u)));
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        } catch (err) {
          console.error(err);
        }
      },
    });
  };

  const promptVerifyBank = (bankId: number, currentApproved: boolean, bankName: string) => {
    setConfirmModal({
      isOpen: true,
      title: currentApproved ? 'Revoke Blood Bank Accreditation' : 'Grant Blood Bank Accreditation',
      message: `Are you sure you want to ${currentApproved ? 'revoke' : 'approve'} the certification for "${bankName}"?`,
      onConfirm: async () => {
        try {
          await api.verifyBloodBank(bankId, !currentApproved);
          setBloodBanks((prev) => prev.map((b) => (b.id === bankId ? { ...b, isApproved: !currentApproved } : b)));
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        } catch (err) {
          console.error(err);
        }
      },
    });
  };

  const promptVerifyHospital = (hospId: number, currentApproved: boolean, hospName: string) => {
    setConfirmModal({
      isOpen: true,
      title: currentApproved ? 'Suspend Hospital Network License' : 'Approve Hospital Network License',
      message: `Are you sure you want to ${currentApproved ? 'suspend' : 'authorize'} emergency blood orders for "${hospName}"?`,
      onConfirm: async () => {
        try {
          await api.verifyHospital(hospId, !currentApproved);
          setHospitals((prev) => prev.map((h) => (h.id === hospId ? { ...h, isApproved: !currentApproved } : h)));
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        } catch (err) {
          console.error(err);
        }
      },
    });
  };

  const exportReportCsv = () => {
    if (!stats) return;
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Metric,Value\n' +
      `Total Registered Donors,${stats.totalDonors}\n` +
      `Registered Hospitals,${stats.registeredHospitals}\n` +
      `Registered Blood Banks,${stats.registeredBloodBanks}\n` +
      `Available Blood Units,${stats.totalBloodUnitsAvailable}\n` +
      `Active Blood Requests,${stats.totalActiveRequests}\n` +
      `Pending Requests,${stats.pendingRequests}\n` +
      `Fulfilled Requests,${stats.fulfilledRequests}\n` +
      `Fulfillment Rate,${stats.fulfillmentRatePercentage}%\n` +
      `Expired/Quarantined Stock,${stats.expiredOrQuarantinedStock}\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `LifeFlow_Admin_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const navItems = [
    { id: 'overview', label: 'System Overview', icon: BarChart3 },
    { id: 'facilities', label: 'Facility Approvals', icon: Building2, badge: bloodBanks.filter((b) => !b.isApproved).length || undefined },
    { id: 'users', label: 'User Directory', icon: Users, badge: users.length },
    { id: 'audit_logs', label: 'Audit Trail & Compliance', icon: ShieldCheck },
  ];

  const filteredUsers = users.filter(
    (u) =>
      u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.role.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredAuditLogs = auditLogs.filter(
    (l) =>
      l.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
      l.userEmail.toLowerCase().includes(auditSearch.toLowerCase()) ||
      l.details.toLowerCase().includes(auditSearch.toLowerCase())
  );

  return (
    <DashboardLayout
      title="System Governance"
      subtitle="Executive oversight, RBAC enforcement, and PostgreSQL aggregated metrics"
      activeTab={adminTab}
      onTabChange={setAdminTab}
      navItems={navItems}
      onOpenDocs={onOpenDocs}
      onOpenNotifications={onOpenNotifications}
      onBackToPublic={onBackToPublic}
    >
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-lg font-black text-slate-900">Administrator Console</h1>
          <p className="text-xs text-slate-500">Live PostgreSQL analytics • Multi-role user access management</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportReportCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV Audit Report</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Donors</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{loading ? '...' : stats?.totalDonors}</div>
          <div className="text-[10px] text-emerald-600 font-medium mt-1">Registered &amp; Verified</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Blood Banks</span>
            <Building2 className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{loading ? '...' : stats?.registeredBloodBanks}</div>
          <div className="text-[10px] text-slate-500 mt-1">Accredited Centers</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Hospitals</span>
            <HospitalIcon className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{loading ? '...' : stats?.registeredHospitals}</div>
          <div className="text-[10px] text-slate-500 mt-1">Connected Network</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Available Stock</span>
            <Droplet className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-black text-red-700">{loading ? '...' : stats?.totalBloodUnitsAvailable}</div>
          <div className="text-[10px] text-slate-500 mt-1">Screened units</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Requests</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700">{loading ? '...' : stats?.totalActiveRequests}</div>
          <div className="text-[10px] text-amber-600 font-medium mt-1">{stats?.pendingRequests} pending</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Fulfillment %</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">{loading ? '...' : `${stats?.fulfillmentRatePercentage}%`}</div>
          <div className="text-[10px] text-slate-500 mt-1">Request release rate</div>
        </div>
      </div>

      {/* Tab 1: Overview & Inventory Breakdown */}
      {adminTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900">Blood Group Inventory Distribution</h2>
              <span className="text-xs text-slate-500 font-normal">Cold Storage Units Available</span>
            </div>
            <div className="space-y-3">
              {stats?.bloodGroupDistribution &&
                Object.entries(stats.bloodGroupDistribution).map(([bg, count]) => {
                  const maxUnits = 6;
                  const pct = Math.min(100, Math.round((count / maxUnits) * 100));
                  return (
                    <div key={bg} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-800">{bg}</span>
                        <span className="text-slate-600">
                          {count} {count === 1 ? 'unit' : 'units'}{' '}
                          {count <= 1 && <span className="text-red-600 font-bold ml-1.5">(Low Stock Alert)</span>}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            count <= 1 ? 'bg-red-500' : 'bg-red-700'
                          }`}
                          style={{ width: `${Math.max(8, pct)}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Component & Quarantine Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-4">Component Availability Breakdown</h2>
              <div className="space-y-2.5 text-xs">
                {stats?.componentDistribution &&
                  Object.entries(stats.componentDistribution).map(([comp, count]) => (
                    <div key={comp} className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                      <span className="text-slate-700 font-medium">{comp.replace(/_/g, ' ')}</span>
                      <span className="font-extrabold text-slate-900">{count} units</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 bg-amber-50/60 p-3.5 rounded-xl border border-amber-200/60 text-xs">
              <div className="flex items-center gap-2 text-amber-800 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Quarantined or Expired Units: {stats?.expiredOrQuarantinedStock}</span>
              </div>
              <p className="text-[11px] text-amber-700 mt-1 leading-relaxed">
                Units exceeding component shelf-life are automatically quarantined and strictly prohibited from allocation.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Facility Approvals */}
      {adminTab === 'facilities' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 mb-4">Blood Bank Verification &amp; Certification</h2>
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
              {bloodBanks.map((bank) => (
                <div key={bank.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{bank.name}</span>
                      {bank.isApproved ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          Approved
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                          Pending Certification
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500 mt-0.5 font-mono text-[11px]">
                      Reg: {bank.registrationNumber} • {bank.city}, {bank.state} • {bank.phone}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => promptVerifyBank(bank.id, bank.isApproved, bank.name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        bank.isApproved
                          ? 'border border-red-200 text-red-700 hover:bg-red-50'
                          : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      }`}
                    >
                      {bank.isApproved ? 'Revoke License' : 'Approve Blood Bank'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 mb-4">Hospital Network Authorization</h2>
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
              {hospitals.map((hosp) => (
                <div key={hosp.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{hosp.name}</span>
                      {hosp.isApproved ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          Verified Network Hospital
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                          Pending Review
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500 mt-0.5 font-mono text-[11px]">
                      License: {hosp.licenseNumber} • Liaison: {hosp.contactPerson} • {hosp.city}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => promptVerifyHospital(hosp.id, hosp.isApproved, hosp.name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        hosp.isApproved
                          ? 'border border-red-200 text-red-700 hover:bg-red-50'
                          : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      }`}
                    >
                      {hosp.isApproved ? 'Suspend Access' : 'Authorize Hospital'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: User Directory */}
      {adminTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">Registered User Accounts &amp; Access Controls</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user by name, email, or role..."
                className="pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden w-64"
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
            {filteredUsers.map((u) => (
              <div key={u.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{u.fullName}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                      {u.role}
                    </span>
                    {u.isActive ? (
                      <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                        Active
                      </span>
                    ) : (
                      <span className="text-[10px] text-red-700 font-semibold bg-red-50 px-1.5 py-0.5 rounded">
                        Disabled
                      </span>
                    )}
                  </div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    {u.email} • {u.phoneNumber}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => promptToggleUser(u.id, u.isActive, u.fullName)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      u.isActive
                        ? 'border border-red-200 text-red-700 hover:bg-red-50'
                        : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    }`}
                  >
                    {u.isActive ? 'Deactivate Account' : 'Activate Account'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Audit Logs */}
      {adminTab === 'audit_logs' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Immutable Audit Trail (PostgreSQL audit_logs)</h2>
              <p className="text-xs text-slate-500">Every sensitive inventory, reservation, and authentication event</p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter audit logs..."
                className="pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden w-64"
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
            {filteredAuditLogs.map((log) => (
              <div key={log.id} className="p-3.5 hover:bg-slate-50/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-red-800 bg-red-50 px-2 py-0.5 rounded text-[11px]">
                      {log.action}
                    </span>
                    <span className="font-semibold text-slate-900">{log.entityName}</span>
                    <span className="font-mono text-slate-500 text-[11px]">#{log.entityId}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(log.createdAt).toLocaleString()} • IP: {log.clientIp}
                  </span>
                </div>
                <div className="mt-1 text-slate-600 text-xs">
                  <span className="font-medium text-slate-700">{log.userEmail} ({log.role}):</span> {log.details}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 text-amber-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-bold text-slate-900 text-sm">{confirmModal.title}</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{confirmModal.message}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs"
              >
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
