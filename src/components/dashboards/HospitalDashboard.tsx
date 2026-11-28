import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { BloodRequest, Hospital, BloodBank, ComponentType, UrgencyLevel } from '../../types';
import { DashboardLayout } from '../DashboardLayout';
import {
  Hospital as HospIcon,
  PlusCircle,
  FileText,
  Clock,
  CheckCircle2,
  Building2,
  AlertTriangle,
  Send,
  ShieldCheck,
  Check,
  Search,
  Filter,
  BarChart3,
  Phone,
  MapPin,
  Calendar,
  Layers,
  Activity,
  Droplet,
  Flame,
} from 'lucide-react';

interface HospitalDashboardProps {
  onOpenDocs: () => void;
  onOpenNotifications: () => void;
  onBackToPublic: () => void;
}

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({
  onOpenDocs,
  onOpenNotifications,
  onBackToPublic,
}) => {
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [loading, setLoading] = useState(true);

  // Tabs
  const [activeTab, setActiveTab] = useState('requisitions');
  const [searchTerm, setSearchTerm] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState<string>('ALL');

  // Requisition Modal / Form
  const [showModal, setShowModal] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [patientMrn, setPatientMrn] = useState('');
  const [wardNumber, setWardNumber] = useState('ICU Bed 4B / Trauma Bay 1');
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [componentType, setComponentType] = useState<ComponentType>('PACKED_RBC');
  const [unitsRequested, setUnitsRequested] = useState(2);
  const [urgencyLevel, setUrgencyLevel] = useState<UrgencyLevel>('CRITICAL_EMERGENCY');
  const [reason, setReason] = useState('Acute surgical hemorrhagic shock, intraoperative transfusion.');
  const [selectedBankId, setSelectedBankId] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadHospitalData();
  }, []);

  const loadHospitalData = async () => {
    try {
      setLoading(true);
      const [hosps, reqs, banks] = await Promise.all([
        api.getHospitals(),
        api.getRequests(),
        api.getBloodBanks(),
      ]);
      if (hosps.length > 0) setHospital(hosps[0]);
      setRequests(reqs);
      setBloodBanks(banks);
      if (banks.length > 0) setSelectedBankId(banks[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleHospitalRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const created = await api.createRequest({
        patientName,
        patientMrn: patientMrn || `MRN-${Math.floor(10000 + Math.random() * 90000)}`,
        bloodGroup,
        componentType,
        unitsRequested,
        urgencyLevel,
        reason: `[${wardNumber}] ${reason}`,
        hospitalId: hospital?.id || 1,
        bloodBankId: selectedBankId,
        doctorName: 'Dr. Marcus Vance, MD (Chief Trauma Surgeon)',
      });
      setRequests((prev) => [created, ...prev]);
      setShowModal(false);
      // Reset form
      setPatientName('');
      setPatientMrn('');
      setActiveTab('requisitions');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const activeRequisitions = requests.filter(
    (r) => r.status !== 'FULFILLED' && r.status !== 'CANCELLED' && r.status !== 'REJECTED'
  );
  const totalUnitsReceived = requests
    .filter((r) => r.status === 'FULFILLED')
    .reduce((acc, r) => acc + r.unitsIssued, 0);

  const filteredRequests = requests.filter((r) => {
    const matchesSearch =
      r.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.requestNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.bloodGroup.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.bloodBankName && r.bloodBankName.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesUrgency = urgencyFilter === 'ALL' || r.urgencyLevel === urgencyFilter;
    return matchesSearch && matchesUrgency;
  });

  const navItems = [
    {
      id: 'requisitions',
      label: 'Transfusion Requisitions',
      icon: FileText,
      badge: activeRequisitions.length || undefined,
    },
    {
      id: 'emergency_order',
      label: 'Trauma Requisition Order',
      icon: PlusCircle,
    },
    {
      id: 'consumption',
      label: 'Consumption Analytics',
      icon: BarChart3,
    },
    {
      id: 'facility_profile',
      label: 'Hospital Accreditation',
      icon: HospIcon,
    },
  ];

  return (
    <DashboardLayout
      title="Hospital Transfusion Liaison"
      subtitle={`${hospital?.name || 'St. Jude Memorial Hospital'} • Trauma & Emergency Center`}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={navItems}
      onOpenDocs={onOpenDocs}
      onOpenNotifications={onOpenNotifications}
      onBackToPublic={onBackToPublic}
    >
      {/* Top Welcome / Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
            <HospIcon className="w-4 h-4 text-blue-400" />
            <span>Accredited Clinical Transfusion Center</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black">{hospital?.name || 'St. Jude Memorial Hospital'}</h1>
          <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-3">
            <span>
              License: <span className="font-mono font-bold text-white">{hospital?.licenseNumber || 'HOSP-LIC-2024-884'}</span>
            </span>
            <span>•</span>
            <span>Liaison: {hospital?.contactPerson || 'Dr. Eleanor Vance, MD'}</span>
            <span>•</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Emergency Dispatch Authorized
            </span>
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center gap-2 cursor-pointer self-start md:self-auto shrink-0"
        >
          <Flame className="w-4 h-4 text-amber-300" />
          <span>Emergency Blood Requisition</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Active Requisitions In-Flight
          </span>
          <div className="text-2xl font-black text-amber-700 mt-1">{activeRequisitions.length}</div>
          <div className="text-xs text-slate-500 mt-0.5">Pending clinical review or dispatch</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Total Units Received &amp; Transfused
          </span>
          <div className="text-2xl font-black text-red-700 mt-1">{totalUnitsReceived} units</div>
          <div className="text-xs text-slate-500 mt-0.5">Verified cross-match releases</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Connected Blood Bank Hubs
          </span>
          <div className="text-2xl font-black text-blue-700 mt-1">{bloodBanks.length} Facilities</div>
          <div className="text-xs text-slate-500 mt-0.5">Metropolitan supply network</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Accreditation &amp; Audit Status
          </span>
          <div className="flex items-center gap-1.5 mt-2">
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> NABH Verified
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1.5">Valid through Dec 2026</div>
        </div>
      </div>

      {/* TAB 1: REQUISITIONS */}
      {activeTab === 'requisitions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 mt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Hospital Requisitions &amp; Dispatch Tracking</h2>
              <p className="text-xs text-slate-500">Live order status with certified blood bank centers</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter patient, MRN, blood..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              <select
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden"
              >
                <option value="ALL">All Urgencies</option>
                <option value="CRITICAL_EMERGENCY">Critical Emergency</option>
                <option value="URGENT">Urgent</option>
                <option value="STANDARD">Standard</option>
              </select>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
            {filteredRequests.length === 0 ? (
              <div className="p-8 text-center text-slate-400">No requisitions matching filters</div>
            ) : (
              filteredRequests.map((r) => (
                <div
                  key={r.id}
                  className="p-4 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-red-100 text-red-800 font-black text-sm flex items-center justify-center shrink-0 border border-red-200">
                      {r.bloodGroup}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 flex flex-wrap items-center gap-2">
                        <span>{r.patientName}</span>
                        <span className="font-mono text-slate-500 text-[11px]">[{r.requestNumber}]</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            r.urgencyLevel === 'CRITICAL_EMERGENCY'
                              ? 'bg-red-700 text-white animate-pulse'
                              : r.urgencyLevel === 'URGENT'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {r.urgencyLevel}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            r.status === 'FULFILLED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : r.status === 'APPROVED'
                              ? 'bg-blue-100 text-blue-800'
                              : r.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        <span className="font-semibold text-slate-700">{r.componentType.replace('_', ' ')}</span> •{' '}
                        {r.unitsRequested} units ordered • {r.unitsIssued} units released
                      </div>
                      <div className="text-slate-600 text-xs mt-1 italic bg-slate-50 p-1.5 rounded border border-slate-100">
                        "{r.reason}"
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[11px] text-slate-400 block font-mono">
                      {new Date(r.createdAt).toLocaleDateString()} {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="text-xs font-semibold text-slate-700 block mt-0.5">
                      {r.bloodBankName || 'Central Red Cross Blood Bank'}
                    </span>
                    {r.status === 'APPROVED' && (
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded mt-1 inline-block">
                        Dispatch In-Transit
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EMERGENCY ORDER INLINE FORM */}
      {activeTab === 'emergency_order' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-3xl mt-6">
          <div className="mb-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Flame className="w-5 h-5 text-red-600" />
              <span>Trauma Bay &amp; Admitted Patient Blood Requisition</span>
            </h2>
            <p className="text-xs text-slate-500">
              Submit clinical blood requisition to certified blood bank centers. Requests are audited and logged in PostgreSQL.
            </p>
          </div>

          <form onSubmit={handleHospitalRequest} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Patient Full Name</label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g. Samuel Bennett"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Hospital MRN (Medical Record Number)</label>
                <input
                  type="text"
                  value={patientMrn}
                  onChange={(e) => setPatientMrn(e.target.value)}
                  placeholder="e.g. MRN-77112"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ward / Bed Location</label>
                <input
                  type="text"
                  required
                  value={wardNumber}
                  onChange={(e) => setWardNumber(e.target.value)}
                  placeholder="e.g. ICU Bed 4B / Trauma Bay 1"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Blood Bank Facility</label>
                <select
                  value={selectedBankId}
                  onChange={(e) => setSelectedBankId(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                >
                  {bloodBanks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Blood Group Required</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white font-bold text-red-700"
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Component Type</label>
                <select
                  value={componentType}
                  onChange={(e) => setComponentType(e.target.value as ComponentType)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                >
                  <option value="PACKED_RBC">Packed Red Blood Cells (PRBC)</option>
                  <option value="WHOLE_BLOOD">Whole Blood</option>
                  <option value="PLATELETS">Platelets (RDP / SDP)</option>
                  <option value="FRESH_FROZEN_PLASMA">Fresh Frozen Plasma (FFP)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Units (Bags)</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={unitsRequested}
                  onChange={(e) => setUnitsRequested(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Urgency Classification</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'CRITICAL_EMERGENCY', label: 'Critical Emergency (<15 min)', color: 'border-red-600 bg-red-50 text-red-900' },
                  { id: 'URGENT', label: 'Urgent (<2 hours)', color: 'border-amber-600 bg-amber-50 text-amber-900' },
                  { id: 'STANDARD', label: 'Standard Elective (24h)', color: 'border-slate-300 bg-slate-50 text-slate-800' },
                ].map((u) => (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => setUrgencyLevel(u.id as UrgencyLevel)}
                    className={`p-2.5 rounded-lg border text-center transition-all cursor-pointer font-bold ${
                      urgencyLevel === u.id ? `${u.color} ring-2 ring-red-600` : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Clinical Diagnosis &amp; Transfusion Indication</label>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Specify clinical indication, Hb levels, or intraoperative status..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('requisitions')}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Transmitting Requisition...' : 'Transmit Emergency Requisition'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: CONSUMPTION ANALYTICS */}
      {activeTab === 'consumption' && (
        <div className="space-y-6 mt-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 mb-1">Transfusion Consumption &amp; Wastage Log</h2>
            <p className="text-xs text-slate-500 mb-4">
              Real-time records of cross-matched blood transfusions released to operating theatres and trauma wards.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <span className="text-[11px] font-bold uppercase text-red-900">Total Units Transfused</span>
                <div className="text-2xl font-black text-red-700 mt-1">{totalUnitsReceived} Bags</div>
                <div className="text-[11px] text-red-600 mt-0.5">Zero cross-match hemolytic reactions</div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <span className="text-[11px] font-bold uppercase text-blue-900">Average Transit Time</span>
                <div className="text-2xl font-black text-blue-700 mt-1">24.5 Mins</div>
                <div className="text-[11px] text-blue-600 mt-0.5">Cold-chain compliant logistics</div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <span className="text-[11px] font-bold uppercase text-emerald-900">Wastage Rate</span>
                <div className="text-2xl font-black text-emerald-700 mt-1">0.0%</div>
                <div className="text-[11px] text-emerald-600 mt-0.5">Pessimistic reservation zero-spill</div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
              <div className="bg-slate-50 px-4 py-2.5 font-bold text-slate-700 flex justify-between">
                <span>Transfusion Event</span>
                <span>Audit Stamp</span>
              </div>
              {requests
                .filter((r) => r.status === 'FULFILLED')
                .map((r) => (
                  <div key={r.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <div className="font-bold text-slate-900">
                        {r.patientName} • {r.bloodGroup} {r.componentType} ({r.unitsIssued} units)
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        Indication: {r.reason} • Doctor: {r.doctorName || 'Dr. Vance'}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">
                        Transfused &amp; Closed
                      </span>
                      <div className="text-[10px] text-slate-400 font-mono mt-1">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FACILITY PROFILE */}
      {activeTab === 'facility_profile' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-2xl mt-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Hospital Accreditation &amp; Network Profile</h2>
          <p className="text-xs text-slate-500">
            Official credentials registered in LifeFlow PostgreSQL directory.
          </p>

          <div className="space-y-3 text-xs pt-2">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Hospital Name</span>
              <span className="font-bold text-slate-900">{hospital?.name}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">State License Number</span>
              <span className="font-mono font-bold text-slate-900">{hospital?.licenseNumber}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Clinical Director / Liaison</span>
              <span className="font-semibold text-slate-900">{hospital?.contactPerson}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Emergency Transfusion Hotline</span>
              <span className="font-mono text-slate-900">{hospital?.phone}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Address &amp; Trauma Wing</span>
              <span className="text-slate-900">{hospital?.address}, {hospital?.city}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500 font-medium">System Role Authorization</span>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[11px]">
                ROLE_HOSPITAL_STAFF
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Requisition Modal (Triggered by Header CTA) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Flame className="w-4 h-4 text-red-600" />
                <span>Admitted Patient Emergency Requisition</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleHospitalRequest} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient Name</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Samuel Bennett"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hospital MRN</label>
                  <input
                    type="text"
                    value={patientMrn}
                    onChange={(e) => setPatientMrn(e.target.value)}
                    placeholder="MRN-77112"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ward / Bed Location</label>
                  <input
                    type="text"
                    required
                    value={wardNumber}
                    onChange={(e) => setWardNumber(e.target.value)}
                    placeholder="e.g. ICU Bed 4B"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Blood Bank</label>
                  <select
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                  >
                    {bloodBanks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white font-bold"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Component</label>
                  <select
                    value={componentType}
                    onChange={(e) => setComponentType(e.target.value as ComponentType)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                  >
                    <option value="PACKED_RBC">Packed RBC</option>
                    <option value="WHOLE_BLOOD">Whole Blood</option>
                    <option value="PLATELETS">Platelets</option>
                    <option value="FRESH_FROZEN_PLASMA">FFP</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Units (Qty)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={unitsRequested}
                    onChange={(e) => setUnitsRequested(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Diagnosis &amp; Rationale</label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Transmitting...' : 'Dispatch Requisition'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
