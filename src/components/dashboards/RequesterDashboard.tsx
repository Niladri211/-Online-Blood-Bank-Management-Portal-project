import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { BloodRequest, BloodBank, Hospital, ComponentType, UrgencyLevel } from '../../types';
import { DashboardLayout } from '../DashboardLayout';
import {
  FileText,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  Hospital as HospIcon,
  Search,
  Check,
  XCircle,
  Barcode,
  History,
  Activity,
} from 'lucide-react';

interface RequesterDashboardProps {
  onOpenDocs: () => void;
  onOpenNotifications: () => void;
  onBackToPublic: () => void;
}

export const RequesterDashboard: React.FC<RequesterDashboardProps> = ({
  onOpenDocs,
  onOpenNotifications,
  onBackToPublic,
}) => {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);

  // Active dashboard tab
  const [activeTab, setActiveTab] = useState('active_requests');

  // New Request Modal state
  const [showModal, setShowModal] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [patientMrn, setPatientMrn] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O-');
  const [componentType, setComponentType] = useState<ComponentType>('PACKED_RBC');
  const [unitsRequested, setUnitsRequested] = useState(1);
  const [urgencyLevel, setUrgencyLevel] = useState<UrgencyLevel>('URGENT');
  const [reason, setReason] = useState('');
  const [hospitalId, setHospitalId] = useState<number>(1);
  const [bloodBankId, setBloodBankId] = useState<number>(1);
  const [doctorName, setDoctorName] = useState('');
  const [prescriptionNotes, setPrescriptionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Selected request for details modal
  const [selectedReq, setSelectedReq] = useState<BloodRequest | null>(null);

  // Confirmation Modal
  const [cancelModal, setCancelModal] = useState<{
    isOpen: boolean;
    requestId: number | null;
    requestNumber: string;
  }>({
    isOpen: false,
    requestId: null,
    requestNumber: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reqList, banks, hosps] = await Promise.all([
        api.getMyRequests(),
        api.getBloodBanks(),
        api.getHospitals(),
      ]);
      setRequests(reqList);
      setBloodBanks(banks);
      setHospitals(hosps);
      if (hosps.length > 0) setHospitalId(hosps[0].id);
      if (banks.length > 0) setBloodBankId(banks[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      setSubmitting(true);
      const created = await api.createRequest({
        patientName,
        patientMrn,
        bloodGroup,
        componentType,
        unitsRequested,
        urgencyLevel,
        reason,
        hospitalId,
        bloodBankId,
        doctorName,
        prescriptionNotes,
      });
      setRequests((prev) => [created, ...prev]);
      setShowModal(false);
      resetForm();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmCancelRequest = async () => {
    if (!cancelModal.requestId) return;
    try {
      const updated = await api.updateRequestStatus(
        cancelModal.requestId,
        'CANCELLED',
        'Cancelled by patient requester'
      );
      setRequests((prev) => prev.map((r) => (r.id === cancelModal.requestId ? updated : r)));
      setCancelModal({ isOpen: false, requestId: null, requestNumber: '' });
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setPatientName('');
    setPatientMrn('');
    setReason('');
    setDoctorName('');
    setPrescriptionNotes('');
    setUnitsRequested(1);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'FULFILLED':
        return <span className="px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">FULFILLED</span>;
      case 'PARTIALLY_FULFILLED':
        return <span className="px-2.5 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">PARTIAL FULFILLMENT</span>;
      case 'APPROVED':
        return <span className="px-2.5 py-0.5 rounded bg-purple-100 text-purple-800 font-bold text-[10px]">APPROVED &amp; ALLOCATING</span>;
      case 'UNDER_REVIEW':
        return <span className="px-2.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">UNDER CLINICAL REVIEW</span>;
      case 'REJECTED':
        return <span className="px-2.5 py-0.5 rounded bg-red-100 text-red-800 font-bold text-[10px]">REJECTED</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">CANCELLED</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-bold text-[10px]">PENDING REVIEW</span>;
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case 'CRITICAL_EMERGENCY':
        return <span className="px-2 py-0.5 rounded bg-red-700 text-white font-black text-[10px] animate-pulse">CRITICAL EMERGENCY</span>;
      case 'URGENT':
        return <span className="px-2 py-0.5 rounded bg-amber-600 text-white font-bold text-[10px]">URGENT (24H)</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-medium text-[10px]">ROUTINE</span>;
    }
  };

  const activeRequisitions = requests.filter(
    (r) => !['FULFILLED', 'CANCELLED', 'REJECTED'].includes(r.status)
  );

  const completedRequisitions = requests.filter(
    (r) => ['FULFILLED', 'CANCELLED', 'REJECTED'].includes(r.status)
  );

  const navItems = [
    { id: 'active_requests', label: 'Active Requisitions', icon: FileText, badge: activeRequisitions.length || undefined },
    { id: 'history', label: 'Request History', icon: History, badge: requests.length },
  ];

  return (
    <DashboardLayout
      title="Blood Requisition Station"
      subtitle="Track live status, unit allocation, and official blood bag dispatches"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={navItems}
      onOpenDocs={onOpenDocs}
      onOpenNotifications={onOpenNotifications}
      onBackToPublic={onBackToPublic}
    >
      {/* Top Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
            <FileText className="w-4 h-4" />
            <span>Patient &amp; Hospital Requester Portal</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black">Blood Requisition &amp; Live Tracking</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Submit clinical blood requests with urgency ratings, track allocation, and verify unit traceability.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center gap-2 cursor-pointer self-start md:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Blood Requisition</span>
        </button>
      </div>

      {/* Requests History List */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {activeTab === 'active_requests' ? 'Active Requisitions' : 'All Requisition Records'}
            </h2>
            <p className="text-xs text-slate-500">Live progress tracking through clinical approval, reservation, and issuance</p>
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
          {requests.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              No blood requests found. Click "New Blood Requisition" to submit a request.
            </div>
          ) : (
            (activeTab === 'active_requests' ? activeRequisitions : requests).map((r) => (
              <div key={r.id} className="p-4 hover:bg-slate-50 transition-colors space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-100 text-red-800 font-black text-sm flex items-center justify-center shrink-0">
                      {r.bloodGroup}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <span>{r.patientName}</span>
                        <span className="font-mono text-slate-500 text-xs font-normal">[{r.requestNumber}]</span>
                        {getUrgencyBadge(r.urgencyLevel)}
                        {getStatusBadge(r.status)}
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        {r.componentType.replace(/_/g, ' ')} • {r.unitsRequested} unit(s) requested •{' '}
                        {r.unitsIssued} issued • Hospital: {r.hospitalName}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      onClick={() => setSelectedReq(r)}
                      className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                    >
                      View Details
                    </button>
                    {r.status === 'PENDING' && (
                      <button
                        onClick={() =>
                          setCancelModal({
                            isOpen: true,
                            requestId: r.id,
                            requestNumber: r.requestNumber,
                          })
                        }
                        className="px-3 py-1.5 border border-red-200 text-red-700 hover:bg-red-50 font-medium rounded-lg text-xs transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                {/* Visual State Tracker Bar */}
                <div className="pt-2">
                  <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1 font-semibold">
                    <span className={r.status !== 'CANCELLED' ? 'text-red-700' : ''}>1. PENDING</span>
                    <span className={['UNDER_REVIEW', 'APPROVED', 'PARTIALLY_FULFILLED', 'FULFILLED'].includes(r.status) ? 'text-red-700' : ''}>
                      2. UNDER REVIEW
                    </span>
                    <span className={['APPROVED', 'PARTIALLY_FULFILLED', 'FULFILLED'].includes(r.status) ? 'text-red-700' : ''}>
                      3. APPROVED &amp; LOCKED
                    </span>
                    <span className={['PARTIALLY_FULFILLED', 'FULFILLED'].includes(r.status) ? 'text-red-700' : ''}>
                      4. ISSUED &amp; DISPATCHED
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      className={`h-full transition-all duration-500 ${
                        r.status === 'CANCELLED'
                          ? 'bg-slate-400 w-full'
                          : r.status === 'REJECTED'
                          ? 'bg-red-500 w-full'
                          : r.status === 'FULFILLED'
                          ? 'bg-emerald-600 w-full'
                          : r.status === 'PARTIALLY_FULFILLED'
                          ? 'bg-blue-600 w-3/4'
                          : r.status === 'APPROVED'
                          ? 'bg-purple-600 w-1/2'
                          : r.status === 'UNDER_REVIEW'
                          ? 'bg-amber-500 w-1/4'
                          : 'bg-red-600 w-1/6'
                      }`}
                    ></div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* New Request Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-red-100 text-red-700 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Submit Clinical Blood Requisition</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="p-6 space-y-4 text-xs">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">{errorMsg}</div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Maria Gonzalez"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient MRN / Hospital ID</label>
                  <input
                    type="text"
                    value={patientMrn}
                    onChange={(e) => setPatientMrn(e.target.value)}
                    placeholder="MRN-88219"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Group *</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Component *</label>
                  <select
                    value={componentType}
                    onChange={(e) => setComponentType(e.target.value as ComponentType)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                  >
                    <option value="PACKED_RBC">Packed RBC (PRBC)</option>
                    <option value="WHOLE_BLOOD">Whole Blood</option>
                    <option value="PLATELETS">Platelets (RDP)</option>
                    <option value="FRESH_FROZEN_PLASMA">Fresh Frozen Plasma (FFP)</option>
                    <option value="CRYOPRECIPITATE">Cryoprecipitate</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Units (Quantity) *</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={unitsRequested}
                    onChange={(e) => setUnitsRequested(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Urgency Classification *</label>
                  <select
                    value={urgencyLevel}
                    onChange={(e) => setUrgencyLevel(e.target.value as UrgencyLevel)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                  >
                    <option value="CRITICAL_EMERGENCY">CRITICAL EMERGENCY (Immediate)</option>
                    <option value="URGENT">URGENT (Within 24 Hours)</option>
                    <option value="ROUTINE">ROUTINE (Elective / Scheduled)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hospital Destination *</label>
                  <select
                    value={hospitalId}
                    onChange={(e) => setHospitalId(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                  >
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Attending Physician / Doctor Name *</label>
                <input
                  type="text"
                  required
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  placeholder="e.g. Dr. Janet Grey, MD"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Indication / Diagnosis *</label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Severe acute hemorrhage, post-surgical blood loss, hemoglobin 6.2 g/dL."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Requisition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Requisition Details Modal */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4 text-xs animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Requisition Details &amp; Traceability</h3>
                <span className="font-mono text-slate-500">{selectedReq.requestNumber}</span>
              </div>
              <button onClick={() => setSelectedReq(null)} className="text-slate-400 hover:text-slate-600 font-bold">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl">
              <div>
                <span className="text-slate-500 block">Patient Name:</span>
                <span className="font-bold text-slate-900">{selectedReq.patientName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">MRN / ID:</span>
                <span className="font-mono text-slate-800">{selectedReq.patientMrn}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Blood Group:</span>
                <span className="font-bold text-red-700">{selectedReq.bloodGroup}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Component:</span>
                <span className="font-semibold text-slate-800">{selectedReq.componentType}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Units Requested:</span>
                <span className="font-bold text-slate-900">{selectedReq.unitsRequested} unit(s)</span>
              </div>
              <div>
                <span className="text-slate-500 block">Units Issued:</span>
                <span className="font-bold text-emerald-700">{selectedReq.unitsIssued} unit(s)</span>
              </div>
            </div>

            <div>
              <span className="font-semibold text-slate-700 block mb-1">Clinical Diagnosis &amp; Notes:</span>
              <p className="text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200 leading-relaxed">
                {selectedReq.reason}
              </p>
            </div>

            {selectedReq.issuedUnitIds && selectedReq.issuedUnitIds.length > 0 && (
              <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                  <Barcode className="w-4 h-4" />
                  <span>Issued Blood Bag Traceability Barcodes:</span>
                </div>
                <div className="font-mono text-[11px] text-emerald-900">
                  {selectedReq.issuedUnitIds.map((uId) => `BU-2026-UNIT-#${uId}`).join(', ')}
                </div>
              </div>
            )}

            <div className="pt-2 text-right">
              <button
                onClick={() => setSelectedReq(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Confirmation Dialog */}
      {cancelModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 text-red-600">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h3 className="font-bold text-slate-900 text-sm">Cancel Blood Requisition</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to cancel blood request{' '}
              <strong className="font-mono text-slate-900">{cancelModal.requestNumber}</strong>? Any pending review will
              be halted and any pre-reserved units will be released back into stock.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCancelModal({ isOpen: false, requestId: null, requestNumber: '' })}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Keep Requisition
              </button>
              <button
                onClick={confirmCancelRequest}
                className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
