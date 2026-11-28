import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  BloodUnit,
  BloodRequest,
  InventoryTransaction,
  ComponentType,
  UnitStatus,
  Donation,
  formatAppointmentSlot,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../DashboardLayout';
import {
  Activity,
  PlusCircle,
  AlertTriangle,
  Clock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Layers,
  Lock,
  FileCheck,
  RefreshCw,
  Barcode,
  History,
  FileText,
  Stethoscope,
  Heart,
  Calendar,
  Users,
  Award,
  Ban,
  AlertCircle,
  X,
  Droplets,
  CheckCircle,
  Loader2,
  FlaskConical,
  Beaker,
  Sparkles,
} from 'lucide-react';

interface StaffDashboardProps {
  onOpenDocs: () => void;
  onOpenNotifications: () => void;
  onBackToPublic: () => void;
}

export const StaffDashboard: React.FC<StaffDashboardProps> = ({
  onOpenDocs,
  onOpenNotifications,
  onBackToPublic,
}) => {
  const { showToast } = useAuth();
  const [units, setUnits] = useState<BloodUnit[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [appointments, setAppointments] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(false);

  // Active tab
  const [tab, setTab] = useState('inventory');

  // Appointments Filter & Search State
  const [apptFilterStatus, setApptFilterStatus] = useState<string>('ALL');
  const [apptSearchQuery, setApptSearchQuery] = useState<string>('');

  // Clinical Screening & Collection Modal State
  const [screeningModal, setScreeningModal] = useState<{
    isOpen: boolean;
    appointment: Donation | null;
  }>({
    isOpen: false,
    appointment: null,
  });
  const [screeningOutcome, setScreeningOutcome] = useState<'PASSED' | 'DEFERRED'>('PASSED');
  const [hemoglobinLevel, setHemoglobinLevel] = useState<string>('13.5');
  const [bloodPressure, setBloodPressure] = useState<string>('120/80');
  const [screeningNotes, setScreeningNotes] = useState<string>('Pre-donation clinical vitals verified normal.');
  const [collectionComponent, setCollectionComponent] = useState<ComponentType>('WHOLE_BLOOD');
  const [collectionUnits, setCollectionUnits] = useState<number>(1);
  const [collectionLocation, setCollectionLocation] = useState<string>('Cold Storage Vault A-01');
  const [issueCertImmediate, setIssueCertImmediate] = useState<boolean>(true);
  const [submittingScreening, setSubmittingScreening] = useState<boolean>(false);
  const [screeningError, setScreeningError] = useState<string>('');

  // New Blood Unit Inward Modal
  const [showInwardModal, setShowInwardModal] = useState(false);
  const [inwardBarcode, setInwardBarcode] = useState('');
  const [inwardBloodGroup, setInwardBloodGroup] = useState('O-');
  const [inwardComponent, setInwardComponent] = useState<ComponentType>('PACKED_RBC');
  const [inwardVolume, setInwardVolume] = useState(450);
  const [inwardLocation, setInwardLocation] = useState('Cold Storage Vault A-14');
  const [inwardHiv, setInwardHiv] = useState(false);
  const [inwardHbv, setInwardHbv] = useState(false);
  const [inwardHcv, setInwardHcv] = useState(false);
  const [inwardSyphilis, setInwardSyphilis] = useState(false);
  const [inwardMalaria, setInwardMalaria] = useState(false);
  const [inwardError, setInwardError] = useState('');
  const [submittingInward, setSubmittingInward] = useState(false);
  const [refreshingStock, setRefreshingStock] = useState(false);
  const [inwardDemoMode, setInwardDemoMode] = useState(false);

  // Quarantine Screening Clearance & Release Modal
  const [releaseModal, setReleaseModal] = useState<{
    isOpen: boolean;
    unit: BloodUnit | null;
    hiv: boolean;
    hbv: boolean;
    hcv: boolean;
    syphilis: boolean;
    malaria: boolean;
    remarks: string;
    loading: boolean;
    error: string;
  }>({
    isOpen: false,
    unit: null,
    hiv: false,
    hbv: false,
    hcv: false,
    syphilis: false,
    malaria: false,
    remarks: '5-point pathogen assays verified non-reactive by laboratory staff.',
    loading: false,
    error: '',
  });

  // Allocate / Issue Modal
  const [allocatingRequest, setAllocatingRequest] = useState<BloodRequest | null>(null);
  const [selectedUnitIdsForAlloc, setSelectedUnitIdsForAlloc] = useState<number[]>([]);
  const [crossMatchNotes, setCrossMatchNotes] = useState('Major & minor cross-match verified compatible.');
  const [actionLoading, setActionLoading] = useState(false);
  const [allocFeedback, setAllocFeedback] = useState('');

  // Quarantine Reason Modal
  const [quarantineModal, setQuarantineModal] = useState<{
    isOpen: boolean;
    unit: BloodUnit | null;
    reasonCategory: string;
    customReason: string;
    loading: boolean;
    error: string;
  }>({
    isOpen: false,
    unit: null,
    reasonCategory: 'Safety Hold: Cold-chain storage temperature anomaly',
    customReason: '',
    loading: false,
    error: '',
  });

  // Discard Confirmation Modal
  const [discardModal, setDiscardModal] = useState<{
    isOpen: boolean;
    unitId: number | null;
    barcode: string;
    reason: string;
    loading: boolean;
    error: string;
  }>({
    isOpen: false,
    unitId: null,
    barcode: '',
    reason: 'Biohazard: Pathogen screening reactive / positive',
    loading: false,
    error: '',
  });

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [uList, rList, tList, aList] = await Promise.all([
        api.getInventory(),
        api.getRequests(),
        api.getInventoryTransactions(),
        api.getFacilityDonations().catch(() => [] as Donation[]),
      ]);
      setUnits(uList);
      setRequests(rList);
      setTransactions(tList);
      setAppointments(aList || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadAppointmentsOnly = async () => {
    try {
      setLoadingAppointments(true);
      const list = await api.getFacilityDonations();
      setAppointments(list || []);
      showToast('Appointment sessions refreshed.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to refresh appointments.', 'error');
    } finally {
      setLoadingAppointments(false);
    }
  };

  const handleOpenScreening = (appt: Donation) => {
    setScreeningModal({ isOpen: true, appointment: appt });
    setScreeningOutcome('PASSED');
    setHemoglobinLevel('13.5');
    setBloodPressure('120/80');
    setScreeningNotes('Pre-donation clinical vitals verified normal.');
    setCollectionComponent('WHOLE_BLOOD');
    setCollectionUnits(1);
    setCollectionLocation('Cold Storage Vault A-01');
    setIssueCertImmediate(true);
    setScreeningError('');
  };

  const handleScreenAndCollectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!screeningModal.appointment) return;
    const hb = parseFloat(hemoglobinLevel);
    if (isNaN(hb) || hb <= 0) {
      setScreeningError('Valid hemoglobin level reading (g/dL) is mandatory.');
      return;
    }
    if (!bloodPressure.trim()) {
      setScreeningError('Blood pressure reading (e.g. 120/80) is required.');
      return;
    }
    if (screeningOutcome === 'PASSED' && hb < 12.5) {
      setScreeningError('Clinical safety standard violation: Hemoglobin level must be at least 12.5 g/dL for collection. Please select "Clinically Deferred".');
      return;
    }

    try {
      setSubmittingScreening(true);
      setScreeningError('');
      const updated = await api.screenAndCollectDonation(screeningModal.appointment.id, {
        screeningOutcome,
        hemoglobinLevel: hb,
        bloodPressure: bloodPressure.trim(),
        unitsDonated: screeningOutcome === 'PASSED' ? collectionUnits : 0,
        componentType: collectionComponent,
        storageLocation: collectionLocation,
        screeningNotes,
        issueCertificate: issueCertImmediate,
      });

      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setScreeningModal({ isOpen: false, appointment: null });
      await loadAll();
      showToast(
        screeningOutcome === 'PASSED'
          ? `Clinical screening verified! Collected ${collectionUnits} unit(s) into stock.`
          : `Clinical deferral recorded for donor ${screeningModal.appointment.donorName}.`,
        screeningOutcome === 'PASSED' ? 'success' : 'info'
      );
    } catch (err: any) {
      setScreeningError(err.message || 'Failed to record screening outcome.');
    } finally {
      setSubmittingScreening(false);
    }
  };

  const handleRefreshStock = async () => {
    try {
      setRefreshingStock(true);
      const [uList, tList] = await Promise.all([
        api.getInventory(),
        api.getInventoryTransactions(),
      ]);
      setUnits(uList);
      setTransactions(tList);
      showToast('Inventory stock and movement log refreshed.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to refresh inventory stock.', 'error');
    } finally {
      setRefreshingStock(false);
    }
  };

  const handleInwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInwardError('');
    const loc = inwardLocation.trim();
    if (!loc) {
      setInwardError('Storage location vault is mandatory.');
      return;
    }
    if (inwardVolume <= 0 || inwardVolume > 1000) {
      setInwardError('Volume must be a positive quantity (50 - 1000 mL).');
      return;
    }

    try {
      setSubmittingInward(true);
      const created = await api.registerBloodUnit({
        unitBarcode: inwardBarcode.trim() || undefined,
        bloodBankId: 1,
        bloodGroup: inwardBloodGroup,
        componentType: inwardComponent,
        volumeMl: inwardVolume,
        collectionDate: new Date().toISOString().slice(0, 10),
        storageLocation: loc,
        isDemo: inwardDemoMode,
        quarantineReason: inwardDemoMode
          ? 'Academic Demonstration: Synthetic test unit pending pathogen laboratory assays'
          : undefined,
        hivTested: inwardDemoMode ? false : inwardHiv,
        hbvTested: inwardDemoMode ? false : inwardHbv,
        hcvTested: inwardDemoMode ? false : inwardHcv,
        syphilisTested: inwardDemoMode ? false : inwardSyphilis,
        malariaTested: inwardDemoMode ? false : inwardMalaria,
      });

      setUnits((prev) => [created, ...prev]);
      setShowInwardModal(false);
      resetInwardForm();
      showToast(
        inwardDemoMode
          ? `Synthetic demo unit ${created.unitBarcode} registered into QUARANTINE for academic evaluation!`
          : created.status === 'AVAILABLE'
          ? `Unit ${created.unitBarcode} inwarded & cleared for available release!`
          : `Unit ${created.unitBarcode} inwarded into QUARANTINE (Pending Pathogen Screening).`,
        inwardDemoMode ? 'info' : created.status === 'AVAILABLE' ? 'success' : 'info'
      );
      loadAll();
    } catch (err: any) {
      setInwardError(err.message || 'Failed to record inward unit. Check barcode uniqueness and inputs.');
    } finally {
      setSubmittingInward(false);
    }
  };

  const handleOpenReleaseModal = (u: BloodUnit) => {
    const isAlreadySafe = Boolean(u.hivTested && u.hbvTested && u.hcvTested && u.syphilisTested && u.malariaTested);
    setReleaseModal({
      isOpen: true,
      unit: u,
      hiv: !!u.hivTested,
      hbv: !!u.hbvTested,
      hcv: !!u.hcvTested,
      syphilis: !!u.syphilisTested,
      malaria: !!u.malariaTested,
      remarks: isAlreadySafe
        ? 'Safety hold cleared following laboratory quality review.'
        : '5-point pathogen assays verified non-reactive by laboratory staff.',
      loading: false,
      error: '',
    });
  };

  const handleConfirmRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseModal.unit) return;

    const allChecked =
      releaseModal.hiv &&
      releaseModal.hbv &&
      releaseModal.hcv &&
      releaseModal.syphilis &&
      releaseModal.malaria;

    if (!allChecked) {
      setReleaseModal((prev) => ({
        ...prev,
        error: 'Regulatory violation: All 5 pathogen assays must be confirmed non-reactive before releasing this unit to available stock.',
      }));
      return;
    }

    try {
      setReleaseModal((prev) => ({ ...prev, loading: true, error: '' }));
      const updated = await api.updateUnitStatus(
        releaseModal.unit.id,
        'AVAILABLE',
        releaseModal.remarks,
        {
          hivTested: releaseModal.hiv,
          hbvTested: releaseModal.hbv,
          hcvTested: releaseModal.hcv,
          syphilisTested: releaseModal.syphilis,
          malariaTested: releaseModal.malaria,
        }
      );

      setUnits((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setReleaseModal({
        isOpen: false,
        unit: null,
        hiv: false,
        hbv: false,
        hcv: false,
        syphilis: false,
        malaria: false,
        remarks: '',
        loading: false,
        error: '',
      });
      showToast(`Blood unit ${updated.unitBarcode} cleared and released to available inventory!`, 'success');
      loadAll();
    } catch (err: any) {
      setReleaseModal((prev) => ({
        ...prev,
        error: err.message || 'Failed to release unit to available stock.',
      }));
    } finally {
      setReleaseModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenQuarantineModal = (u: BloodUnit) => {
    setQuarantineModal({
      isOpen: true,
      unit: u,
      reasonCategory: 'Safety Hold: Cold-chain storage temperature anomaly',
      customReason: '',
      loading: false,
      error: '',
    });
  };

  const handleConfirmQuarantine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quarantineModal.unit) return;

    const effectiveReason =
      quarantineModal.reasonCategory === 'Other Hold: Custom reason'
        ? (quarantineModal.customReason.trim() || 'Laboratory safety hold')
        : quarantineModal.customReason.trim()
        ? `${quarantineModal.reasonCategory} - ${quarantineModal.customReason.trim()}`
        : quarantineModal.reasonCategory;

    try {
      setQuarantineModal((prev) => ({ ...prev, loading: true, error: '' }));
      const updated = await api.updateUnitStatus(
        quarantineModal.unit.id,
        'QUARANTINED',
        effectiveReason,
        undefined,
        effectiveReason
      );

      setUnits((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setQuarantineModal({
        isOpen: false,
        unit: null,
        reasonCategory: 'Safety Hold: Cold-chain storage temperature anomaly',
        customReason: '',
        loading: false,
        error: '',
      });
      showToast(`Unit ${updated.unitBarcode} moved to QUARANTINE (${effectiveReason}).`, 'info');
      loadAll();
    } catch (err: any) {
      setQuarantineModal((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Failed to quarantine unit.',
      }));
    }
  };

  const confirmDiscardUnit = async () => {
    if (!discardModal.unitId) return;
    try {
      setDiscardModal((prev) => ({ ...prev, loading: true, error: '' }));
      const updated = await api.updateUnitStatus(
        discardModal.unitId,
        'DISCARDED',
        discardModal.reason || 'Manually marked discarded by staff',
        undefined,
        discardModal.reason || 'Manually marked discarded by staff'
      );
      setUnits((prev) => prev.map((u) => (u.id === discardModal.unitId ? updated : u)));
      setDiscardModal({ isOpen: false, unitId: null, barcode: '', reason: 'Biohazard: Pathogen screening reactive / positive', loading: false, error: '' });
      showToast(`Unit ${discardModal.barcode} marked as DISCARDED.`, 'info');
      loadAll();
    } catch (err: any) {
      setDiscardModal((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Failed to discard unit.',
      }));
      showToast(err.message || 'Failed to discard unit.', 'error');
    }
  };

  const handleStatusChange = async (unitId: number, newStatus: UnitStatus, customRemarks?: string) => {
    try {
      const updated = await api.updateUnitStatus(unitId, newStatus, customRemarks || `Laboratory status changed to ${newStatus}`);
      setUnits((prev) => prev.map((u) => (u.id === unitId ? updated : u)));
      showToast(`Unit ${updated.unitBarcode} status updated to ${newStatus}.`, 'info');
      loadAll();
    } catch (err: any) {
      showToast(err.message || `Failed to update status to ${newStatus}.`, 'error');
    }
  };

  const resetInwardForm = () => {
    setInwardBarcode('');
    setInwardVolume(450);
    setInwardLocation('Cold Storage Vault A-14');
    setInwardHiv(false);
    setInwardHbv(false);
    setInwardHcv(false);
    setInwardSyphilis(false);
    setInwardMalaria(false);
    setInwardError('');
  };

  // Perform Atomic Reservation
  const handleReserveUnits = async () => {
    if (!allocatingRequest || selectedUnitIdsForAlloc.length === 0) return;
    try {
      setActionLoading(true);
      setAllocFeedback('');
      const res = await api.reserveUnitsForRequest(allocatingRequest.id, selectedUnitIdsForAlloc);
      setAllocFeedback(res.message);
      setRequests((prev) => prev.map((r) => (r.id === allocatingRequest.id ? res.request : r)));
      await loadAll();
    } catch (err: any) {
      setAllocFeedback(err.message || 'Reservation failed');
    } finally {
      setActionLoading(false);
    }
  };

  // Perform Official Issuance
  const handleIssueUnits = async () => {
    if (!allocatingRequest) return;
    try {
      setActionLoading(true);
      setAllocFeedback('');
      const res = await api.issueUnitsForRequest(allocatingRequest.id, selectedUnitIdsForAlloc, crossMatchNotes);
      setAllocFeedback(res.message);
      setRequests((prev) => prev.map((r) => (r.id === allocatingRequest.id ? res.request : r)));
      await loadAll();
      setTimeout(() => {
        setAllocatingRequest(null);
      }, 1500);
    } catch (err: any) {
      setAllocFeedback(err.message || 'Issuance failed');
    } finally {
      setActionLoading(false);
    }
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const expiringSoonUnits = units.filter((u) => {
    if (u.status !== 'AVAILABLE') return false;
    const diff = new Date(u.expiryDate).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days <= 7 && days >= 0;
  });

  const availableUnits = units.filter((u) => u.status === 'AVAILABLE' && u.expiryDate >= todayStr);
  const quarantinedUnits = units.filter((u) => u.status === 'QUARANTINED');
  const demoUnits = units.filter((u) => Boolean(u.isDemo || (u.unitBarcode && u.unitBarcode.startsWith('DEMO-'))));
  const quarantinedPendingScreening = quarantinedUnits.filter(
    (u) => !(u.hivTested && u.hbvTested && u.hcvTested && u.syphilisTested && u.malariaTested) && !(u.isDemo || (u.unitBarcode && u.unitBarcode.startsWith('DEMO-')))
  );
  const quarantinedSafetyHold = quarantinedUnits.filter(
    (u) => Boolean(u.hivTested && u.hbvTested && u.hcvTested && u.syphilisTested && u.malariaTested) && !(u.isDemo || (u.unitBarcode && u.unitBarcode.startsWith('DEMO-')))
  );
  const reservedUnits = units.filter((u) => u.status === 'RESERVED');
  const issuedUnits = units.filter((u) => u.status === 'ISSUED');
  const pendingRequests = requests.filter((r) => r.status === 'PENDING' || r.status === 'APPROVED');
  const pendingAppointments = appointments.filter((a) => a.status === 'SCHEDULED' || a.status === 'RESCHEDULED');

  const navItems = [
    { id: 'inventory', label: 'Stock Inventory', icon: Activity, badge: availableUnits.length },
    { id: 'screening', label: 'Donor Screening & Sessions', icon: Stethoscope, badge: pendingAppointments.length || undefined },
    { id: 'requests', label: 'Requisitions Queue', icon: FileText, badge: pendingRequests.length || undefined },
    { id: 'transactions', label: 'Movement Audit Log', icon: History, badge: transactions.length },
  ];

  return (
    <DashboardLayout
      title="Laboratory Transfusion Station"
      subtitle="Inward batch entry, shelf-life monitoring, atomic reservation, and unit issuance"
      activeTab={tab}
      onTabChange={setTab}
      navItems={navItems}
      onOpenDocs={onOpenDocs}
      onOpenNotifications={onOpenNotifications}
      onBackToPublic={onBackToPublic}
    >
      {/* Banner */}
      <div className="bg-red-950 text-white rounded-2xl p-6 shadow-sm border border-red-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-red-300 uppercase tracking-wider mb-1">
            <Activity className="w-4 h-4 text-red-400" />
            <span>Blood Bank Laboratory &amp; Transfusion Operations</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black">Central Metro Transfusion Center (Station #01)</h1>
          <p className="text-xs text-red-200 mt-0.5">
            Elena Rostova (Lab Technologist) • Batch Inward, Pathogen Screening &amp; Cross-Match Allocation
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          <button
            onClick={() => {
              resetInwardForm();
              setInwardDemoMode(false);
              setShowInwardModal(true);
            }}
            className="px-4 py-2.5 bg-red-700 hover:bg-red-600 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Inward Blood Unit Entry</span>
          </button>
          <button
            onClick={() => {
              resetInwardForm();
              setInwardDemoMode(true);
              setInwardLocation('Academic Simulation Vault DEMO-01');
              setShowInwardModal(true);
            }}
            className="px-3.5 py-2.5 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Demo / Synthetic Entry</span>
          </button>
        </div>
      </div>

      {/* Stock Health KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Available In Stock</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{availableUnits.length}</div>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">Cleared for release</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Quarantined Stock</span>
          <div className="text-2xl font-black text-amber-700 mt-1">{quarantinedUnits.length}</div>
          <div className="text-[10px] text-amber-600 font-medium mt-0.5">
            {quarantinedUnits.length === 0
              ? 'No units in quarantine custody'
              : `${quarantinedPendingScreening.length} pending • ${quarantinedSafetyHold.length} safety hold${demoUnits.length > 0 ? ` • ${demoUnits.length} academic demo` : ''}`}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Locked / Reserved</span>
          <div className="text-2xl font-black text-blue-700 mt-1">{reservedUnits.length}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Allocated to requisitions</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Expiring (&lt; 7 Days)</span>
          <div className="text-2xl font-black text-red-600 mt-1">{expiringSoonUnits.length}</div>
          <div className="text-[10px] text-red-600 font-medium mt-0.5">Priority dispatch</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs col-span-2 md:col-span-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Total Issued</span>
          <div className="text-2xl font-black text-slate-700 mt-1">{issuedUnits.length}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Transfused to patients</div>
        </div>
      </div>

      {/* Expiring Soon Alert Center */}
      {expiringSoonUnits.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-xs">
          <div className="flex items-center gap-2 font-bold text-red-900 mb-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>Priority Expiry Warning: {expiringSoonUnits.length} unit(s) expiring within 7 days</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {expiringSoonUnits.map((u) => (
              <span
                key={u.id}
                className="bg-white border border-red-200 text-red-900 px-2.5 py-1 rounded-md text-[11px] font-mono"
              >
                {u.bloodGroup} {u.componentType} [{u.unitBarcode}] — Expires: {u.expiryDate}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Tab 1: Blood Units Inventory */}
      {tab === 'inventory' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Traceable Blood Unit Storage Inventory</h2>
              <p className="text-xs text-slate-500">Live storage vaults, 5-point pathogen screening status, and custody chain</p>
            </div>
            <button
              onClick={handleRefreshStock}
              disabled={refreshingStock}
              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-xs text-slate-700 font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingStock ? 'animate-spin text-red-600' : ''}`} />
              <span>{refreshingStock ? 'Refreshing...' : 'Refresh Stock'}</span>
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
            {units.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Layers className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p className="font-semibold text-slate-600">No blood units in inventory</p>
                <p className="text-[11px] text-slate-400 mt-1">Use "Inward Blood Unit Entry" to register incoming units.</p>
              </div>
            ) : (
              units.map((u) => {
                const isDemo = Boolean(
                  u.isDemo ||
                  (u.unitBarcode && u.unitBarcode.startsWith('DEMO-')) ||
                  u.quarantineReason?.includes('Academic Demonstration')
                );

                const allAssaysPassed =
                  !isDemo &&
                  Boolean(u.hivTested) &&
                  Boolean(u.hbvTested) &&
                  Boolean(u.hcvTested) &&
                  Boolean(u.syphilisTested) &&
                  Boolean(u.malariaTested);

                const passedAssaysCount = [
                  u.hivTested,
                  u.hbvTested,
                  u.hcvTested,
                  u.syphilisTested,
                  u.malariaTested,
                ].filter(Boolean).length;

                return (
                  <div
                    key={u.id}
                    className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors ${
                      isDemo ? 'border-l-4 border-l-purple-600 bg-purple-50/15' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl font-black text-sm flex items-center justify-center shrink-0 shadow-xs ${
                          isDemo ? 'bg-purple-100 text-purple-900 border border-purple-200' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {u.bloodGroup}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                          <span>{u.componentType.replace(/_/g, ' ')}</span>
                          <span className="font-mono text-slate-500 text-[11px]">[{u.unitBarcode}]</span>

                          {/* Demo Synthetic Indicator Badge */}
                          {isDemo && (
                            <span className="text-[10px] bg-purple-100 text-purple-900 border border-purple-300 px-2 py-0.5 rounded font-bold flex items-center gap-1 shadow-2xs">
                              <FlaskConical className="w-3 h-3 text-purple-700" />
                              DEMO / SYNTHETIC DATA
                            </span>
                          )}

                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              isDemo
                                ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                : u.status === 'AVAILABLE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : u.status === 'QUARANTINED'
                                ? 'bg-amber-100 text-amber-800'
                                : u.status === 'RESERVED'
                                ? 'bg-blue-100 text-blue-800'
                                : u.status === 'ISSUED'
                                ? 'bg-purple-100 text-purple-800'
                                : u.status === 'EXPIRED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {isDemo
                              ? 'QUARANTINED (ACADEMIC DEMO)'
                              : u.status === 'AVAILABLE'
                              ? 'CLEARED FOR RELEASE'
                              : u.status === 'QUARANTINED'
                              ? allAssaysPassed
                                ? 'QUARANTINED (SAFETY HOLD)'
                                : 'QUARANTINED (PENDING SCREENING)'
                              : u.status}
                          </span>

                          {isDemo ? (
                            <span className="text-[10px] bg-purple-50 text-purple-800 border border-purple-200 px-1.5 py-0.5 rounded font-medium flex items-center gap-1">
                              <Beaker className="w-3 h-3 text-purple-600" />
                              Synthetic Assays Unverified • Held in Quarantine
                            </span>
                          ) : allAssaysPassed ? (
                            <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded font-medium flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-emerald-600" />
                              5-Point Screened Safe
                            </span>
                          ) : (
                            <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded font-medium flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              Screening Pending ({passedAssaysCount}/5 Assays Verified)
                            </span>
                          )}
                        </div>

                        <div className="text-slate-500 text-[11px] mt-0.5">
                          Collected: {u.collectionDate} • Expiry: <span className="font-semibold">{u.expiryDate}</span> • Location: {u.storageLocation}
                          {u.volumeMl && ` • ${u.volumeMl} mL`}
                        </div>

                        {isDemo ? (
                          <div className="text-[11px] text-purple-950 bg-purple-50/90 border border-purple-200/80 rounded px-2 py-1 mt-1 flex items-center gap-1.5 font-medium">
                            <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                            <span>
                              <strong className="font-semibold text-purple-950">Academic Evaluation Record:</strong>{' '}
                              {u.quarantineReason || 'Synthetic test unit for workflow simulation. Strictly NOT medically cleared for transfusion.'}
                            </span>
                          </div>
                        ) : u.status === 'QUARANTINED' ? (
                          <div className="text-[11px] text-amber-900 bg-amber-50/90 border border-amber-200/80 rounded px-2 py-0.5 mt-1 flex items-center gap-1.5 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>
                              <strong className="font-semibold text-amber-950">Quarantine Reason:</strong>{' '}
                              {u.quarantineReason || (allAssaysPassed ? 'Laboratory safety hold / quality review' : 'Pending 5-point pathogen laboratory screening')}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isDemo && u.status === 'AVAILABLE' && (
                        <button
                          onClick={() => handleOpenQuarantineModal(u)}
                          className="px-2.5 py-1 border border-amber-200 text-amber-700 hover:bg-amber-50 rounded text-xs cursor-pointer font-medium transition-colors"
                        >
                          Quarantine
                        </button>
                      )}
                      {!isDemo && u.status === 'QUARANTINED' && (
                        <button
                          onClick={() => handleOpenReleaseModal(u)}
                          className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-xs cursor-pointer font-semibold shadow-xs flex items-center gap-1 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verify &amp; Release</span>
                        </button>
                      )}
                      {isDemo && (
                        <span className="text-[11px] text-purple-700 font-semibold px-2 py-1 bg-purple-50 border border-purple-200 rounded flex items-center gap-1">
                          <Lock className="w-3 h-3 text-purple-600" />
                          Academic Hold
                        </span>
                      )}
                      {u.status !== 'DISCARDED' && u.status !== 'ISSUED' && (
                        <button
                          onClick={() => setDiscardModal({ isOpen: true, unitId: u.id, barcode: u.unitBarcode, reason: isDemo ? 'Academic Demonstration: Test unit discarded' : 'Biohazard: Pathogen screening reactive / positive', loading: false, error: '' })}
                          className="px-2.5 py-1 border border-red-200 text-red-700 hover:bg-red-50 rounded text-xs cursor-pointer font-medium transition-colors"
                        >
                          Discard
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Donor Clinical Screening & Collection Sessions */}
      {tab === 'screening' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-red-700 uppercase tracking-wider mb-1">
                <Stethoscope className="w-4 h-4 text-red-600" />
                <span>On-Site Phlebotomy &amp; Clinical Screening</span>
              </div>
              <h2 className="text-lg font-black text-slate-900">Donor Appointment Sessions &amp; Screening Desk</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Record on-site vital screening (Hemoglobin &ge; 12.5 g/dL, BP), verify eligibility, confirm donation collection, and auto-inward blood units.
              </p>
            </div>

            <button
              type="button"
              disabled={loadingAppointments}
              onClick={loadAppointmentsOnly}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 disabled:opacity-60 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer self-start sm:self-auto transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAppointments ? 'animate-spin text-red-600' : ''}`} />
              <span>{loadingAppointments ? 'Refreshing...' : 'Refresh Appointments'}</span>
            </button>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'ALL', label: 'All Records', count: appointments.length },
                { id: 'SCHEDULED', label: 'Pending Screening', count: appointments.filter((a) => a.status === 'SCHEDULED' || a.status === 'RESCHEDULED').length },
                { id: 'COMPLETED', label: 'Collected & Verified', count: appointments.filter((a) => a.status === 'COMPLETED').length },
                { id: 'DEFERRED', label: 'Deferred', count: appointments.filter((a) => a.status === 'DEFERRED').length },
                { id: 'CANCELLED', label: 'Cancelled', count: appointments.filter((a) => a.status === 'CANCELLED').length },
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setApptFilterStatus(btn.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    apptFilterStatus === btn.id
                      ? 'bg-red-700 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <span>{btn.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    apptFilterStatus === btn.id ? 'bg-red-800 text-red-100' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {btn.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={apptSearchQuery}
                onChange={(e) => setApptSearchQuery(e.target.value)}
                placeholder="Search donor name or group..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Appointments Table / List */}
          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
            {appointments
              .filter((a) => {
                if (apptFilterStatus === 'SCHEDULED') return a.status === 'SCHEDULED' || a.status === 'RESCHEDULED';
                if (apptFilterStatus !== 'ALL') return a.status === apptFilterStatus;
                return true;
              })
              .filter((a) => {
                if (!apptSearchQuery.trim()) return true;
                const q = apptSearchQuery.toLowerCase();
                return (
                  a.donorName.toLowerCase().includes(q) ||
                  a.bloodGroup.toLowerCase().includes(q) ||
                  (a.donorEmail && a.donorEmail.toLowerCase().includes(q))
                );
              })
              .length === 0 ? (
                <div className="p-12 text-center text-slate-400 space-y-2">
                  <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="font-semibold text-slate-600">No donor appointments match selected criteria.</p>
                  <p className="text-[11px] text-slate-400">Scheduled appointments from voluntary donors will appear here.</p>
                </div>
              ) : (
                appointments
                  .filter((a) => {
                    if (apptFilterStatus === 'SCHEDULED') return a.status === 'SCHEDULED' || a.status === 'RESCHEDULED';
                    if (apptFilterStatus !== 'ALL') return a.status === apptFilterStatus;
                    return true;
                  })
                  .filter((a) => {
                    if (!apptSearchQuery.trim()) return true;
                    const q = apptSearchQuery.toLowerCase();
                    return (
                      a.donorName.toLowerCase().includes(q) ||
                      a.bloodGroup.toLowerCase().includes(q) ||
                      (a.donorEmail && a.donorEmail.toLowerCase().includes(q))
                    );
                  })
                  .map((a) => {
                    const isPending = a.status === 'SCHEDULED' || a.status === 'RESCHEDULED';
                    const isCompleted = a.status === 'COMPLETED';
                    const isDeferred = a.status === 'DEFERRED';
                    const isCancelled = a.status === 'CANCELLED';

                    return (
                      <div
                        key={a.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm shrink-0 border ${
                            isCompleted
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : isPending
                              ? 'bg-blue-100 text-blue-800 border-blue-200'
                              : isDeferred
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}>
                            {a.bloodGroup}
                          </div>

                          <div className="space-y-1">
                            <div className="font-bold text-slate-900 text-sm flex items-center gap-2 flex-wrap">
                              <span>{a.donorName}</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                                isCompleted
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : isPending
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : isDeferred
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-slate-50 text-slate-600 border-slate-200'
                              }`}>
                                {a.status}
                              </span>
                              {a.donorEmail && (
                                <span className="text-[11px] text-slate-400 font-normal">
                                  ({a.donorEmail})
                                </span>
                              )}
                            </div>

                            <div className="text-slate-600 text-xs flex items-center gap-2.5 flex-wrap">
                              <span className="flex items-center gap-1 font-semibold text-slate-800">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                {a.appointmentDate}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="flex items-center gap-1 font-semibold text-red-700 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded">
                                <Clock className="w-3 h-3 text-red-600" />
                                {formatAppointmentSlot(a.appointmentTime)}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-500">{a.bloodBankName}</span>
                            </div>

                            {/* Clinical Vitals Display if Screened */}
                            {(a.hemoglobinLevel || a.bloodPressure || a.screeningNotes) && (
                              <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg mt-1 border border-slate-100 flex items-center gap-3 flex-wrap">
                                {a.hemoglobinLevel && (
                                  <span>
                                    Hb: <strong className={a.hemoglobinLevel >= 12.5 ? 'text-emerald-700' : 'text-amber-700'}>
                                      {a.hemoglobinLevel} g/dL
                                    </strong>
                                  </span>
                                )}
                                {a.bloodPressure && (
                                  <span>
                                    BP: <strong>{a.bloodPressure}</strong>
                                  </span>
                                )}
                                {a.unitsDonated > 0 && (
                                  <span>
                                    Units Collected: <strong className="text-emerald-700">{a.unitsDonated} (450 mL)</strong>
                                  </span>
                                )}
                                {a.screeningNotes && (
                                  <span className="italic text-slate-500 truncate max-w-md">
                                    "{a.screeningNotes}"
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {isPending && (
                            <button
                              type="button"
                              onClick={() => handleOpenScreening(a)}
                              className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                            >
                              <Stethoscope className="w-4 h-4" />
                              <span>Clinical Screening &amp; Collection</span>
                            </button>
                          )}

                          {isCompleted && (
                            <span className="px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>Collection Verified &amp; Inwarded</span>
                            </span>
                          )}

                          {isDeferred && (
                            <span className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold flex items-center gap-1.5">
                              <AlertCircle className="w-4 h-4 text-amber-600" />
                              <span>Clinically Deferred</span>
                            </span>
                          )}

                          {isCancelled && (
                            <span className="px-3 py-1.5 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium">
                              Cancelled by Donor
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}
          </div>
        </div>
      )}

      {/* Tab 3: Incoming Requests & Reservation */}
      {tab === 'requests' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Hospital &amp; Patient Blood Requisitions</h2>
              <p className="text-xs text-slate-500">Atomic allocation and official issuance desk</p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
            {requests.map((r) => (
              <div key={r.id} className="p-4 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-100 text-red-800 font-black text-sm flex items-center justify-center shrink-0">
                    {r.bloodGroup}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-2">
                      <span>{r.patientName}</span>
                      <span className="font-mono text-slate-500 text-[11px]">[{r.requestNumber}]</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {r.urgencyLevel}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                        {r.status}
                      </span>
                    </div>
                    <div className="text-slate-500 text-[11px] mt-0.5">
                      {r.componentType} • {r.unitsRequested} requested • {r.unitsIssued} issued • Hospital: {r.hospitalName}
                    </div>
                    <div className="text-slate-600 text-xs mt-1 italic">"{r.reason}"</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {r.status !== 'FULFILLED' && r.status !== 'CANCELLED' && (
                    <button
                      onClick={() => {
                        setAllocatingRequest(r);
                        const matches = units
                          .filter(
                            (u) =>
                              (u.status === 'AVAILABLE' || u.status === 'RESERVED') &&
                              u.bloodGroup === r.bloodGroup &&
                              u.componentType === r.componentType
                          )
                          .slice(0, r.unitsRequested - r.unitsIssued)
                          .map((u) => u.id);
                        setSelectedUnitIdsForAlloc(matches);
                      }}
                      className="px-3.5 py-1.5 bg-red-700 hover:bg-red-800 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Review &amp; Allocate Stock</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Inventory Movement Audit Trail */}
      {tab === 'transactions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Stock Movement Audit Trail (PostgreSQL inventory_transactions)</h2>
            <p className="text-xs text-slate-500">Every inward, reservation, issuance, and discard is tracked for clinical compliance</p>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
            {transactions.map((tx) => (
              <div key={tx.id} className="p-3.5 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded ${
                        tx.transactionType === 'ISSUED'
                          ? 'bg-blue-100 text-blue-800'
                          : tx.transactionType === 'RESERVED'
                          ? 'bg-amber-100 text-amber-800'
                          : tx.transactionType === 'INWARD_DONATION'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {tx.transactionType}
                    </span>
                    <span className="font-semibold text-slate-900 font-mono">{tx.unitBarcode}</span>
                    <span className="text-slate-500 text-[11px]">
                      ({tx.previousStatus} -&gt; {tx.newStatus})
                    </span>
                  </div>
                  <div className="text-slate-600 text-xs mt-0.5">{tx.remarks}</div>
                </div>

                <div className="text-right text-[11px] text-slate-400 font-mono shrink-0">
                  <div>{new Date(tx.createdAt).toLocaleString()}</div>
                  <div className="text-slate-500">{tx.performedBy}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inward Unit Modal */}
      {showInwardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  {inwardDemoMode ? (
                    <>
                      <span className="text-purple-700 flex items-center gap-1.5">
                        <FlaskConical className="w-4 h-4" />
                        Inward Blood Unit Entry — Demo / Synthetic Mode
                      </span>
                      <span className="text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200 px-1.5 py-0.5 rounded">
                        ACADEMIC
                      </span>
                    </>
                  ) : (
                    <span>Inward Blood Unit Entry</span>
                  )}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {inwardDemoMode
                    ? 'Generate isolated synthetic test records for academic evaluation & quarantine enforcement'
                    : 'Log incoming clinical blood bag with mandatory 5-point pathogen screening'}
                </p>
              </div>
              <button
                onClick={() => setShowInwardModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInwardSubmit} className="p-6 space-y-4 text-xs">
              {/* Mode Switcher */}
              <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setInwardDemoMode(false);
                    setInwardLocation('Cold Storage Vault A-14');
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-lg font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    !inwardDemoMode
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Clinical Inventory Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInwardDemoMode(true);
                    setInwardLocation('Academic Simulation Vault DEMO-01');
                    setInwardHiv(false);
                    setInwardHbv(false);
                    setInwardHcv(false);
                    setInwardSyphilis(false);
                    setInwardMalaria(false);
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-lg font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    inwardDemoMode
                      ? 'bg-purple-700 text-white shadow-xs'
                      : 'text-purple-700 hover:text-purple-900'
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Demo / Synthetic Mode</span>
                </button>
              </div>

              {/* Academic Demo Mode Banner */}
              {inwardDemoMode && (
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-purple-950 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-xs text-purple-900">
                      <Sparkles className="w-4 h-4 text-purple-700 shrink-0" />
                      <span>ACADEMIC EVALUATION &amp; SYNTHETIC DATA MODE ACTIVE</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setInwardBloodGroup('O-');
                        setInwardComponent('PACKED_RBC');
                        setInwardVolume(450);
                        setInwardLocation('Academic Simulation Vault DEMO-01');
                        setInwardBarcode('');
                        setInwardHiv(false);
                        setInwardHbv(false);
                        setInwardHcv(false);
                        setInwardSyphilis(false);
                        setInwardMalaria(false);
                      }}
                      className="px-2.5 py-1 bg-purple-700 hover:bg-purple-800 text-white font-semibold rounded text-[11px] flex items-center gap-1 shadow-2xs cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Populate Sample</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-purple-800 leading-relaxed">
                    Synthetic test units are isolated for viva and project evaluation. Barcodes are prefixed with <code className="font-mono font-bold">DEMO-</code>, pathogen assays remain unverified (false), and records are stored strictly in quarantine custody.
                  </p>
                </div>
              )}

              {inwardError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-semibold block">Entry Validation Error</span>
                    <span>{inwardError}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Unit Barcode{' '}
                    <span className="text-[10px] text-slate-400 font-normal">
                      {inwardDemoMode ? '(Auto-generated with DEMO-SYNTH prefix if blank)' : '(Auto-generated if blank)'}
                    </span>
                  </label>
                  <input
                    type="text"
                    value={inwardBarcode}
                    onChange={(e) => setInwardBarcode(e.target.value)}
                    placeholder={inwardDemoMode ? 'Auto: DEMO-SYNTH-2026-O-NEG-...' : 'e.g. BU-2026-O-NEG-99'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
                  <select
                    value={inwardBloodGroup}
                    onChange={(e) => setInwardBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Component Type</label>
                  <select
                    value={inwardComponent}
                    onChange={(e) => setInwardComponent(e.target.value as ComponentType)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-white"
                  >
                    <option value="PACKED_RBC">Packed Red Blood Cells (PRBC - 42d)</option>
                    <option value="WHOLE_BLOOD">Whole Blood (35d)</option>
                    <option value="PLATELETS">Random Donor Platelets (5d)</option>
                    <option value="FRESH_FROZEN_PLASMA">Fresh Frozen Plasma (FFP - 365d)</option>
                    <option value="CRYOPRECIPITATE">Cryoprecipitate (365d)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Volume (mL)</label>
                  <input
                    type="number"
                    min="50"
                    max="1000"
                    required
                    value={inwardVolume}
                    onChange={(e) => setInwardVolume(parseInt(e.target.value, 10) || 450)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Storage Location Vault</label>
                <input
                  type="text"
                  required
                  value={inwardLocation}
                  onChange={(e) => setInwardLocation(e.target.value)}
                  placeholder={inwardDemoMode ? 'e.g. Academic Simulation Vault DEMO-01' : 'e.g. Cold Storage Vault A-14'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              {/* Pathogen Screening Checklist - Initialized UNVERIFIED per clinical requirements */}
              <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                      Mandatory 5-Point Pathogen Laboratory Clearance
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {inwardDemoMode
                        ? 'Synthetic screening initialized UNVERIFIED (false) to demonstrate regulatory quarantine.'
                        : 'Unverified tests will place unit into QUARANTINE until confirmed.'}
                    </span>
                  </div>
                  {!inwardDemoMode ? (
                    <button
                      type="button"
                      onClick={() => {
                        const allChecked = inwardHiv && inwardHbv && inwardHcv && inwardSyphilis && inwardMalaria;
                        setInwardHiv(!allChecked);
                        setInwardHbv(!allChecked);
                        setInwardHcv(!allChecked);
                        setInwardSyphilis(!allChecked);
                        setInwardMalaria(!allChecked);
                      }}
                      className="text-[10px] text-red-700 hover:text-red-800 font-semibold underline cursor-pointer"
                    >
                      {inwardHiv && inwardHbv && inwardHcv && inwardSyphilis && inwardMalaria
                        ? 'Clear All'
                        : 'Select All Verified'}
                    </button>
                  ) : (
                    <span className="text-[10px] text-purple-700 bg-purple-100 border border-purple-200 font-bold px-2 py-0.5 rounded">
                      Locked Unverified
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-slate-700 text-xs">
                  <label className={`flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg ${inwardDemoMode ? 'opacity-60 cursor-not-allowed' : 'hover:border-slate-300 cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      checked={inwardDemoMode ? false : inwardHiv}
                      disabled={inwardDemoMode}
                      onChange={(e) => !inwardDemoMode && setInwardHiv(e.target.checked)}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>HIV 1/2 Ab Non-Reactive</span>
                  </label>
                  <label className={`flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg ${inwardDemoMode ? 'opacity-60 cursor-not-allowed' : 'hover:border-slate-300 cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      checked={inwardDemoMode ? false : inwardHbv}
                      disabled={inwardDemoMode}
                      onChange={(e) => !inwardDemoMode && setInwardHbv(e.target.checked)}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>HBsAg (Hep B) Negative</span>
                  </label>
                  <label className={`flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg ${inwardDemoMode ? 'opacity-60 cursor-not-allowed' : 'hover:border-slate-300 cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      checked={inwardDemoMode ? false : inwardHcv}
                      disabled={inwardDemoMode}
                      onChange={(e) => !inwardDemoMode && setInwardHcv(e.target.checked)}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>HCV Ab Non-Reactive</span>
                  </label>
                  <label className={`flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg ${inwardDemoMode ? 'opacity-60 cursor-not-allowed' : 'hover:border-slate-300 cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      checked={inwardDemoMode ? false : inwardSyphilis}
                      disabled={inwardDemoMode}
                      onChange={(e) => !inwardDemoMode && setInwardSyphilis(e.target.checked)}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>VDRL / Syphilis Negative</span>
                  </label>
                  <label className={`flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg col-span-2 ${inwardDemoMode ? 'opacity-60 cursor-not-allowed' : 'hover:border-slate-300 cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      checked={inwardDemoMode ? false : inwardMalaria}
                      disabled={inwardDemoMode}
                      onChange={(e) => !inwardDemoMode && setInwardMalaria(e.target.checked)}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>Malaria Parasite Smear Negative</span>
                  </label>
                </div>

                {/* Custody Target Status Banner */}
                {inwardDemoMode ? (
                  <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-xl text-purple-950 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-purple-700 shrink-0" />
                    <div>
                      <span className="font-bold text-[11px] block text-purple-950">QUARANTINED (Academic Demo - Pending Screening)</span>
                      <span className="text-[10px] text-purple-800">Synthetic unit locked in quarantine. Transfusion clearance prohibited.</span>
                    </div>
                  </div>
                ) : inwardHiv && inwardHbv && inwardHcv && inwardSyphilis && inwardMalaria ? (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-bold text-[11px] block">CLEARED FOR RELEASE (Available Stock)</span>
                      <span className="text-[10px] text-emerald-700">All 5 pathogen assays verified non-reactive. Unit will enter available stock.</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <span className="font-bold text-[11px] block">QUARANTINED (Pending Pathogen Lab Screening)</span>
                      <span className="text-[10px] text-amber-700">Screening unconfirmed. Unit will be held in quarantine until lab clearance.</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowInwardModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingInward}
                  className={`px-4 py-2 disabled:opacity-60 text-white font-bold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer ${
                    inwardDemoMode
                      ? 'bg-purple-700 hover:bg-purple-800'
                      : 'bg-red-700 hover:bg-red-800'
                  }`}
                >
                  {submittingInward && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {inwardDemoMode ? (
                    <>
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>{submittingInward ? 'Recording Synthetic Unit...' : 'Record Synthetic Demo Unit'}</span>
                    </>
                  ) : (
                    <span>{submittingInward ? 'Recording Inward Unit...' : 'Record Inward Unit'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quarantine Screening Clearance & Release Modal */}
      {releaseModal.isOpen && releaseModal.unit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Pathogen Screening Clearance &amp; Stock Release</h3>
                <span className="font-mono text-xs text-slate-500">Unit Barcode: {releaseModal.unit.unitBarcode}</span>
              </div>
              <button
                onClick={() => setReleaseModal((prev) => ({ ...prev, isOpen: false }))}
                className="text-slate-400 hover:text-slate-600 font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmRelease} className="p-6 space-y-4 text-xs">
              {releaseModal.error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-semibold block">Screening Release Error</span>
                    <span>{releaseModal.error}</span>
                  </div>
                </div>
              )}

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Blood Group &amp; Component</span>
                  <span className="font-bold text-slate-900">{releaseModal.unit.bloodGroup} • {releaseModal.unit.componentType.replace(/_/g, ' ')}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Collection / Expiry</span>
                  <span className="font-semibold text-slate-800">{releaseModal.unit.collectionDate} → {releaseModal.unit.expiryDate}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Current Storage</span>
                  <span className="font-medium text-slate-800">{releaseModal.unit.storageLocation}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Current Status</span>
                  <span className="font-bold text-amber-700">QUARANTINED</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-200">
                  <span className="text-[10px] text-slate-400 block uppercase">Quarantine Hold Reason</span>
                  <span className="font-semibold text-amber-900">
                    {releaseModal.unit.quarantineReason || (
                      releaseModal.unit.hivTested && releaseModal.unit.hbvTested && releaseModal.unit.hcvTested && releaseModal.unit.syphilisTested && releaseModal.unit.malariaTested
                        ? 'Safety Hold / Quality Review'
                        : 'Pending Pathogen Laboratory Screening'
                    )}
                  </span>
                </div>
              </div>

              {/* 5-Point Pathogen Laboratory Clearance Checklist */}
              <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                    Confirm 5-Point Pathogen Assays Non-Reactive
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setReleaseModal((prev) => ({
                        ...prev,
                        hiv: true,
                        hbv: true,
                        hcv: true,
                        syphilis: true,
                        malaria: true,
                      }));
                    }}
                    className="text-[10px] text-red-700 hover:text-red-800 font-semibold underline cursor-pointer"
                  >
                    Select All Non-Reactive
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-slate-700 text-xs">
                  <label className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg hover:border-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={releaseModal.hiv}
                      onChange={(e) => setReleaseModal((prev) => ({ ...prev, hiv: e.target.checked }))}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>HIV 1/2 Ab Non-Reactive</span>
                  </label>
                  <label className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg hover:border-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={releaseModal.hbv}
                      onChange={(e) => setReleaseModal((prev) => ({ ...prev, hbv: e.target.checked }))}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>HBsAg (Hep B) Negative</span>
                  </label>
                  <label className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg hover:border-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={releaseModal.hcv}
                      onChange={(e) => setReleaseModal((prev) => ({ ...prev, hcv: e.target.checked }))}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>HCV Ab Non-Reactive</span>
                  </label>
                  <label className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg hover:border-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={releaseModal.syphilis}
                      onChange={(e) => setReleaseModal((prev) => ({ ...prev, syphilis: e.target.checked }))}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>VDRL / Syphilis Negative</span>
                  </label>
                  <label className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg hover:border-slate-300 cursor-pointer col-span-2">
                    <input
                      type="checkbox"
                      checked={releaseModal.malaria}
                      onChange={(e) => setReleaseModal((prev) => ({ ...prev, malaria: e.target.checked }))}
                      className="rounded text-red-600 focus:ring-red-500"
                    />
                    <span>Malaria Parasite Smear Negative</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Laboratory Release Remarks</label>
                <input
                  type="text"
                  value={releaseModal.remarks}
                  onChange={(e) => setReleaseModal((prev) => ({ ...prev, remarks: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReleaseModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    releaseModal.loading ||
                    !(
                      releaseModal.hiv &&
                      releaseModal.hbv &&
                      releaseModal.hcv &&
                      releaseModal.syphilis &&
                      releaseModal.malaria
                    )
                  }
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {releaseModal.loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{releaseModal.loading ? 'Releasing...' : 'Confirm 5-Point Clearance & Release to Stock'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Allocation & Issuance Modal */}
      {allocatingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Stock Allocation &amp; Issuance Desk</h3>
                <span className="font-mono text-xs text-slate-500">Requisition: {allocatingRequest.requestNumber}</span>
              </div>
              <button onClick={() => setAllocatingRequest(null)} className="text-slate-400 hover:text-slate-600 font-bold">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {allocFeedback && (
                <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-lg font-medium">
                  {allocFeedback}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl">
                <div>
                  <span className="text-slate-500 block">Patient Name:</span>
                  <span className="font-bold text-slate-900">{allocatingRequest.patientName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Hospital:</span>
                  <span className="font-semibold text-slate-800">{allocatingRequest.hospitalName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Blood Requested:</span>
                  <span className="font-bold text-red-700">
                    {allocatingRequest.bloodGroup} {allocatingRequest.componentType}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Quantity Needed:</span>
                  <span className="font-bold text-slate-900">
                    {allocatingRequest.unitsRequested - allocatingRequest.unitsIssued} unit(s) remaining
                  </span>
                </div>
              </div>

              {/* Available Units Selection for Locking */}
              <div className="space-y-2">
                <span className="font-bold text-slate-800 block">
                  Select Matching Available Blood Units for Allocation:
                </span>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {units
                    .filter(
                      (u) =>
                        (u.status === 'AVAILABLE' || u.status === 'RESERVED') &&
                        u.bloodGroup === allocatingRequest.bloodGroup &&
                        u.componentType === allocatingRequest.componentType
                    )
                    .map((unit) => {
                      const isSelected = selectedUnitIdsForAlloc.includes(unit.id);
                      return (
                        <label
                          key={unit.id}
                          className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected ? 'bg-red-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedUnitIdsForAlloc((prev) => [...prev, unit.id]);
                                } else {
                                  setSelectedUnitIdsForAlloc((prev) => prev.filter((id) => id !== unit.id));
                                }
                              }}
                            />
                            <div>
                              <div className="font-mono font-bold text-slate-900">{unit.unitBarcode}</div>
                              <div className="text-[11px] text-slate-500">
                                Expiry: {unit.expiryDate} • Status: <span className="font-semibold">{unit.status}</span>
                              </div>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pre-Transfusion Cross-Match Notes</label>
                <textarea
                  rows={2}
                  value={crossMatchNotes}
                  onChange={(e) => setCrossMatchNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row justify-between items-center gap-2">
                <button
                  type="button"
                  onClick={handleReserveUnits}
                  disabled={actionLoading || selectedUnitIdsForAlloc.length === 0}
                  className="w-full sm:w-auto px-4 py-2 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold rounded-lg cursor-pointer"
                >
                  Step 1: Reserve Units (Pessimistic Lock)
                </button>

                <button
                  type="button"
                  onClick={handleIssueUnits}
                  disabled={actionLoading || selectedUnitIdsForAlloc.length === 0}
                  className="w-full sm:w-auto px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  Step 2: Formally Issue &amp; Release
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* On-Site Clinical Screening & Phlebotomy Modal */}
      {screeningModal.isOpen && screeningModal.appointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-red-700 text-white rounded-lg">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Clinical Donor Screening &amp; Phlebotomy Protocol</h3>
                  <p className="text-[11px] text-slate-400">
                    Verify pre-donation medical fitness, record vitals, and inward collected unit
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScreeningModal({ isOpen: false, appointment: null })}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Donor Session Header Information */}
            <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 text-xs grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Donor Name</span>
                <span className="font-bold text-slate-900 block truncate">{screeningModal.appointment.donorName}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Blood Group</span>
                <span className="font-bold text-red-700 block">{screeningModal.appointment.bloodGroup}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Scheduled Date</span>
                <span className="font-bold text-slate-800 block">{screeningModal.appointment.appointmentDate}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Time Slot</span>
                <span className="font-semibold text-slate-700 block truncate">
                  {formatAppointmentSlot(screeningModal.appointment.appointmentTime)}
                </span>
              </div>
            </div>

            {screeningError && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{screeningError}</span>
              </div>
            )}

            <form onSubmit={handleScreenAndCollectSubmit} className="p-6 space-y-4 text-xs">
              {/* Screening Outcome Choice */}
              <div>
                <label className="block font-bold text-slate-800 mb-2">
                  Clinical Screening Evaluation Outcome <span className="text-red-600">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      screeningOutcome === 'PASSED'
                        ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="screeningOutcome"
                      value="PASSED"
                      checked={screeningOutcome === 'PASSED'}
                      onChange={() => setScreeningOutcome('PASSED')}
                      className="accent-emerald-600"
                    />
                    <div>
                      <div className="font-bold">Eligible (Passed Screening)</div>
                      <div className="text-[10px] text-emerald-700 font-normal">Proceed to blood collection</div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      screeningOutcome === 'DEFERRED'
                        ? 'border-amber-500 bg-amber-50/70 text-amber-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="screeningOutcome"
                      value="DEFERRED"
                      checked={screeningOutcome === 'DEFERRED'}
                      onChange={() => setScreeningOutcome('DEFERRED')}
                      className="accent-amber-600"
                    />
                    <div>
                      <div className="font-bold">Clinically Deferred</div>
                      <div className="text-[10px] text-amber-700 font-normal">Temporarily unfit for collection</div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Vitals: Hemoglobin & Blood Pressure */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Hemoglobin Level (g/dL) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="5.0"
                    max="22.0"
                    required
                    value={hemoglobinLevel}
                    onChange={(e) => setHemoglobinLevel(e.target.value)}
                    placeholder="e.g. 13.5"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-hidden font-bold"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Clinical Standard: Minimum &ge; 12.5 g/dL required for donation
                  </span>
                  {parseFloat(hemoglobinLevel) < 12.5 && screeningOutcome === 'PASSED' && (
                    <div className="mt-1 text-[11px] text-amber-700 bg-amber-50 p-1.5 rounded-lg border border-amber-200 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Hb &lt; 12.5 g/dL fails eligibility standards; donor should be deferred.</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Blood Pressure (mmHg) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bloodPressure}
                    onChange={(e) => setBloodPressure(e.target.value)}
                    placeholder="e.g. 120/80"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-hidden font-bold font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Standard range: 90–140 Systolic / 60–90 Diastolic
                  </span>
                </div>
              </div>

              {/* Phlebotomy / Collection Details if Passed */}
              {screeningOutcome === 'PASSED' && (
                <div className="p-3.5 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-3">
                  <div className="font-bold text-xs text-emerald-900 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Phlebotomy Collection &amp; Inventory Traceability</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Component Type</label>
                      <select
                        value={collectionComponent}
                        onChange={(e) => setCollectionComponent(e.target.value as ComponentType)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                      >
                        <option value="WHOLE_BLOOD">WHOLE BLOOD (450 mL)</option>
                        <option value="PACKED_RBC">PACKED RBC (450 mL)</option>
                        <option value="PLATELETS">PLATELETS (300 mL)</option>
                        <option value="FRESH_FROZEN_PLASMA">FRESH FROZEN PLASMA</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Units Collected</label>
                      <input
                        type="number"
                        min="1"
                        max="2"
                        value={collectionUnits}
                        onChange={(e) => setCollectionUnits(parseInt(e.target.value, 10) || 1)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Cold Storage Bin</label>
                      <input
                        type="text"
                        value={collectionLocation}
                        onChange={(e) => setCollectionLocation(e.target.value)}
                        placeholder="Vault A-01"
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={issueCertImmediate}
                      onChange={(e) => setIssueCertImmediate(e.target.checked)}
                      className="accent-red-600 rounded"
                    />
                    <span>Issue official Certificate of Appreciation to donor immediately upon collection</span>
                  </label>
                </div>
              )}

              {/* Screening Observations Notes */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Clinical Screening Remarks &amp; Observations
                </label>
                <textarea
                  rows={2}
                  value={screeningNotes}
                  onChange={(e) => setScreeningNotes(e.target.value)}
                  placeholder={
                    screeningOutcome === 'PASSED'
                      ? 'Pre-donation clinical vitals verified normal'
                      : 'Specify clinical reason for deferral (e.g. low hemoglobin, high BP, recent illness)...'
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submittingScreening}
                  onClick={() => setScreeningModal({ isOpen: false, appointment: null })}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submittingScreening}
                  className={`px-5 py-2 text-white font-bold rounded-xl shadow-xs flex items-center gap-2 cursor-pointer transition-colors ${
                    screeningOutcome === 'PASSED'
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-amber-700 hover:bg-amber-800'
                  }`}
                >
                  {submittingScreening ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Recording Clinical Decision...</span>
                    </>
                  ) : screeningOutcome === 'PASSED' ? (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      <span>Verify Screening &amp; Complete Collection</span>
                    </>
                  ) : (
                    <>
                      <Ban className="w-4 h-4" />
                      <span>Confirm Clinical Deferral</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quarantine Confirmation Modal */}
      {quarantineModal.isOpen && quarantineModal.unit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 text-amber-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-bold text-slate-900 text-sm">Quarantine Blood Unit</h3>
            </div>
            {quarantineModal.error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs">
                {quarantineModal.error}
              </div>
            )}
            <p className="text-xs text-slate-600 leading-relaxed">
              Place blood unit <strong className="font-mono text-slate-900">{quarantineModal.unit.unitBarcode}</strong> ({quarantineModal.unit.bloodGroup} {quarantineModal.unit.componentType.replace(/_/g, ' ')}) into <strong className="text-amber-700">QUARANTINE</strong> custody. This removes the unit from patient allocation until laboratory clearance is re-verified.
            </p>
            <form onSubmit={handleConfirmQuarantine} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quarantine Hold Category</label>
                <select
                  value={quarantineModal.reasonCategory}
                  onChange={(e) => setQuarantineModal((prev) => ({ ...prev, reasonCategory: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                >
                  <option value="Safety Hold: Cold-chain storage temperature anomaly">Safety Hold: Cold-chain storage temperature anomaly</option>
                  <option value="Quality Hold: Visual hemolysis / lipemic / clot detected">Quality Hold: Visual hemolysis / lipemic / clot detected</option>
                  <option value="Clinical Hold: Suspected adverse transfusion reaction investigation">Clinical Hold: Suspected adverse transfusion reaction investigation</option>
                  <option value="Laboratory Hold: Confirmatory pathogen re-testing required">Laboratory Hold: Confirmatory pathogen re-testing required</option>
                  <option value="Administrative Hold: Custody audit & labelling review">Administrative Hold: Custody audit & labelling review</option>
                  <option value="Other Hold: Custom reason">Other Hold: Custom reason</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Specific Clinical Remarks (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g., Vault B temperature spiked to 8°C for 20 mins; hold for QC check"
                  value={quarantineModal.customReason}
                  onChange={(e) => setQuarantineModal((prev) => ({ ...prev, customReason: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={quarantineModal.loading}
                  onClick={() => setQuarantineModal({ isOpen: false, unit: null, reasonCategory: 'Safety Hold: Cold-chain storage temperature anomaly', customReason: '', loading: false, error: '' })}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={quarantineModal.loading}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                >
                  {quarantineModal.loading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Quarantine</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discard Confirmation Dialog */}
      {discardModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 text-red-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-bold text-slate-900 text-sm">Discard Blood Unit Record</h3>
            </div>
            {discardModal.error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs">
                {discardModal.error}
              </div>
            )}
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to mark blood unit <strong className="font-mono text-slate-900">{discardModal.barcode}</strong> as{' '}
              <strong className="text-red-700">DISCARDED</strong>? This action will permanently remove the unit from
              available inventory and record a permanent audit entry in <code className="font-mono text-[10px] bg-slate-100 p-0.5">inventory_transactions</code>.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Discard Reason / Disposal Code</label>
                <select
                  value={discardModal.reason}
                  onChange={(e) => setDiscardModal((prev) => ({ ...prev, reason: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                >
                  <option value="Biohazard: Pathogen screening reactive / positive">Biohazard: Pathogen screening reactive / positive</option>
                  <option value="Quality Rejection: Visual hemolysis / severe lipemia / clots">Quality Rejection: Visual hemolysis / severe lipemia / clots</option>
                  <option value="Integrity Failure: Bag leak / compromised sterile seal">Integrity Failure: Bag leak / compromised sterile seal</option>
                  <option value="Expired Shelf-Life: Unit passed maximum viability date">Expired Shelf-Life: Unit passed maximum viability date</option>
                  <option value="Storage Excursion: Cold-chain storage temperature violation">Storage Excursion: Cold-chain storage temperature violation</option>
                  <option value="Clinical Adverse Reaction Hold: Replaced / Discarded">Clinical Adverse Reaction Hold: Replaced / Discarded</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={discardModal.loading}
                onClick={() => setDiscardModal({ isOpen: false, unitId: null, barcode: '', reason: 'Biohazard: Pathogen screening reactive / positive', loading: false, error: '' })}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={discardModal.loading}
                onClick={confirmDiscardUnit}
                className="px-4 py-2 bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                {discardModal.loading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Discard</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Site Clinical Screening & Phlebotomy Modal */}
      {screeningModal.isOpen && screeningModal.appointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-red-700 text-white rounded-lg">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Clinical Donor Screening &amp; Phlebotomy Protocol</h3>
                  <p className="text-[11px] text-slate-400">
                    Verify pre-donation medical fitness, record vitals, and inward collected unit
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScreeningModal({ isOpen: false, appointment: null })}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Donor Session Header Information */}
            <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 text-xs grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Donor Name</span>
                <span className="font-bold text-slate-900 block truncate">{screeningModal.appointment.donorName}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Blood Group</span>
                <span className="font-bold text-red-700 block">{screeningModal.appointment.bloodGroup}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Scheduled Date</span>
                <span className="font-bold text-slate-800 block">{screeningModal.appointment.appointmentDate}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Time Slot</span>
                <span className="font-semibold text-slate-700 block truncate">
                  {formatAppointmentSlot(screeningModal.appointment.appointmentTime)}
                </span>
              </div>
            </div>

            {screeningError && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{screeningError}</span>
              </div>
            )}

            <form onSubmit={handleScreenAndCollectSubmit} className="p-6 space-y-4 text-xs">
              {/* Screening Outcome Choice */}
              <div>
                <label className="block font-bold text-slate-800 mb-2">
                  Clinical Screening Evaluation Outcome <span className="text-red-600">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      screeningOutcome === 'PASSED'
                        ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="screeningOutcome"
                      value="PASSED"
                      checked={screeningOutcome === 'PASSED'}
                      onChange={() => setScreeningOutcome('PASSED')}
                      className="accent-emerald-600"
                    />
                    <div>
                      <div className="font-bold">Eligible (Passed Screening)</div>
                      <div className="text-[10px] text-emerald-700 font-normal">Proceed to blood collection</div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      screeningOutcome === 'DEFERRED'
                        ? 'border-amber-500 bg-amber-50/70 text-amber-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="screeningOutcome"
                      value="DEFERRED"
                      checked={screeningOutcome === 'DEFERRED'}
                      onChange={() => setScreeningOutcome('DEFERRED')}
                      className="accent-amber-600"
                    />
                    <div>
                      <div className="font-bold">Clinically Deferred</div>
                      <div className="text-[10px] text-amber-700 font-normal">Temporarily unfit for collection</div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Vitals: Hemoglobin & Blood Pressure */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Hemoglobin Level (g/dL) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="5.0"
                    max="22.0"
                    required
                    value={hemoglobinLevel}
                    onChange={(e) => setHemoglobinLevel(e.target.value)}
                    placeholder="e.g. 13.5"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-hidden font-bold"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Clinical Standard: Minimum &ge; 12.5 g/dL required for donation
                  </span>
                  {parseFloat(hemoglobinLevel) < 12.5 && screeningOutcome === 'PASSED' && (
                    <div className="mt-1 text-[11px] text-amber-700 bg-amber-50 p-1.5 rounded-lg border border-amber-200 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Hb &lt; 12.5 g/dL fails eligibility standards; donor should be deferred.</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Blood Pressure (mmHg) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bloodPressure}
                    onChange={(e) => setBloodPressure(e.target.value)}
                    placeholder="e.g. 120/80"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-hidden font-bold font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Standard range: 90–140 Systolic / 60–90 Diastolic
                  </span>
                </div>
              </div>

              {/* Phlebotomy / Collection Details if Passed */}
              {screeningOutcome === 'PASSED' && (
                <div className="p-3.5 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-3">
                  <div className="font-bold text-xs text-emerald-900 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Phlebotomy Collection &amp; Inventory Traceability</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Component Type</label>
                      <select
                        value={collectionComponent}
                        onChange={(e) => setCollectionComponent(e.target.value as ComponentType)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                      >
                        <option value="WHOLE_BLOOD">WHOLE BLOOD (450 mL)</option>
                        <option value="PACKED_RBC">PACKED RBC (450 mL)</option>
                        <option value="PLATELETS">PLATELETS (300 mL)</option>
                        <option value="FRESH_FROZEN_PLASMA">FRESH FROZEN PLASMA</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Units Collected</label>
                      <input
                        type="number"
                        min="1"
                        max="2"
                        value={collectionUnits}
                        onChange={(e) => setCollectionUnits(parseInt(e.target.value, 10) || 1)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Cold Storage Bin</label>
                      <input
                        type="text"
                        value={collectionLocation}
                        onChange={(e) => setCollectionLocation(e.target.value)}
                        placeholder="Vault A-01"
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={issueCertImmediate}
                      onChange={(e) => setIssueCertImmediate(e.target.checked)}
                      className="accent-red-600 rounded"
                    />
                    <span>Issue official Certificate of Appreciation to donor immediately upon collection</span>
                  </label>
                </div>
              )}

              {/* Screening Observations Notes */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Clinical Screening Remarks &amp; Observations
                </label>
                <textarea
                  rows={2}
                  value={screeningNotes}
                  onChange={(e) => setScreeningNotes(e.target.value)}
                  placeholder={
                    screeningOutcome === 'PASSED'
                      ? 'Pre-donation clinical vitals verified normal'
                      : 'Specify clinical reason for deferral (e.g. low hemoglobin, high BP, recent illness)...'
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submittingScreening}
                  onClick={() => setScreeningModal({ isOpen: false, appointment: null })}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submittingScreening}
                  className={`px-5 py-2 text-white font-bold rounded-xl shadow-xs flex items-center gap-2 cursor-pointer transition-colors ${
                    screeningOutcome === 'PASSED'
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-amber-700 hover:bg-amber-800'
                  }`}
                >
                  {submittingScreening ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Recording Clinical Decision...</span>
                    </>
                  ) : screeningOutcome === 'PASSED' ? (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      <span>Verify Screening &amp; Complete Collection</span>
                    </>
                  ) : (
                    <>
                      <Ban className="w-4 h-4" />
                      <span>Confirm Clinical Deferral</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
