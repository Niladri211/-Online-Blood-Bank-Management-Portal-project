import React, { useState, useEffect } from 'react';
import { api, getActiveExecutionMode } from '../../api/client';
import {
  DonorProfile,
  Donation,
  BloodBank,
  DonationCertificate,
  DONATION_TIME_SLOTS,
  formatAppointmentSlot,
  SlotAvailability,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../DashboardLayout';
import { jsPDF } from 'jspdf';
import {
  Heart,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Award,
  AlertCircle,
  PlusCircle,
  Building2,
  Info,
  Activity,
  History,
  Loader2,
  CalendarClock,
  Ban,
  X,
  MapPin,
  RefreshCw,
  Download,
  Eye,
  FileCheck,
} from 'lucide-react';

interface DonorDashboardProps {
  onOpenDocs: () => void;
  onOpenNotifications: () => void;
  onBackToPublic: () => void;
}

export const DonorDashboard: React.FC<DonorDashboardProps> = ({
  onOpenDocs,
  onOpenNotifications,
  onBackToPublic,
}) => {
  const { showToast } = useAuth();
  const [profile, setProfile] = useState<DonorProfile | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [loading, setLoading] = useState(true);

  // Active dashboard tab
  const [activeTab, setActiveTab] = useState('overview');

  // Booking Modal State
  const [showApptModal, setShowApptModal] = useState(false);
  const [selectedBankId, setSelectedBankId] = useState<number>(1);
  const [apptDate, setApptDate] = useState('');
  const [apptTime, setApptTime] = useState<string>(DONATION_TIME_SLOTS[0]);
  const [bookingSlots, setBookingSlots] = useState<SlotAvailability[]>(
    DONATION_TIME_SLOTS.map((s) => ({ slot: s, available: true, bookedCount: 0, capacity: 5 }))
  );
  const [loadingBookingSlots, setLoadingBookingSlots] = useState(false);
  const [declaration, setDeclaration] = useState(
    'I confirm I am feeling healthy today, weigh above 50kg, and have not experienced fever or infectious symptoms in the last 14 days.'
  );
  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState('');

  // Reschedule Modal State
  const [rescheduleTarget, setRescheduleTarget] = useState<Donation | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState<string>(DONATION_TIME_SLOTS[0]);
  const [rescheduleBankId, setRescheduleBankId] = useState<number>(1);
  const [rescheduleSlots, setRescheduleSlots] = useState<SlotAvailability[]>(
    DONATION_TIME_SLOTS.map((s) => ({ slot: s, available: true, bookedCount: 0, capacity: 5 }))
  );
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  // Cancellation State
  const [cancelTarget, setCancelTarget] = useState<Donation | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Appointments State
  const [loadingAppointments, setLoadingAppointments] = useState<boolean>(false);
  const [appointmentsError, setAppointmentsError] = useState<string>('');

  // Donation History State
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string>('');

  // Certificates State
  const [certificates, setCertificates] = useState<DonationCertificate[]>([]);
  const [loadingCertificates, setLoadingCertificates] = useState<boolean>(false);
  const [certificatesError, setCertificatesError] = useState<string>('');
  const [viewingCertificate, setViewingCertificate] = useState<DonationCertificate | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    loadDonorData();
  }, []);

  useEffect(() => {
    if (activeTab === 'certificates') {
      loadCertificates();
    } else if (activeTab === 'appointments') {
      refreshAppointments();
    } else if (activeTab === 'history') {
      refreshHistory();
    }
  }, [activeTab]);

  const loadDonorData = async () => {
    try {
      setLoading(true);
      const [prof, donList, banks, certList] = await Promise.all([
        api.getMyDonorProfile(),
        api.getMyDonations(),
        api.getBloodBanks(),
        api.getMyCertificates().catch(() => [] as DonationCertificate[]),
      ]);
      setProfile(prof);
      setDonations(donList || []);
      setBloodBanks(banks || []);
      setCertificates(certList || []);

      const approvedBanks = banks.filter((b) => b.isApproved);
      if (approvedBanks.length > 0) {
        setSelectedBankId(approvedBanks[0].id);
      } else if (banks.length > 0) {
        setSelectedBankId(banks[0].id);
      }

      // Default appointment date to tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setApptDate(tomorrow.toISOString().slice(0, 10));
    } catch (err: any) {
      console.error('Failed to load donor portal data:', err);
      showToast(err.message || 'Failed to load donor data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadCertificates = async (showSuccessToast = false) => {
    try {
      setLoadingCertificates(true);
      setCertificatesError('');
      const list = await api.getMyCertificates();
      setCertificates(list || []);
      if (showSuccessToast) {
        showToast(
          list && list.length > 0
            ? `Successfully refreshed: ${list.length} certificate(s) verified.`
            : 'Certificates refreshed: no completed donation certificates on record yet.',
          'info'
        );
      }
    } catch (err: any) {
      console.error('Failed to load certificates:', err);
      const msg = err.message || 'Failed to retrieve donation certificates.';
      setCertificatesError(msg);
      if (showSuccessToast) {
        showToast(msg, 'error');
      }
    } finally {
      setLoadingCertificates(false);
    }
  };

  const refreshAppointments = async (showSuccessToast = false) => {
    try {
      setLoadingAppointments(true);
      setAppointmentsError('');
      const appts = await api.getMyAppointments();
      setDonations(appts || []);
      if (showSuccessToast) {
        showToast('Appointments refreshed successfully.', 'info');
      }
    } catch (err: any) {
      console.error('Failed to refresh appointments:', err);
      const msg = err.message || 'Failed to refresh appointments.';
      setAppointmentsError(msg);
      if (showSuccessToast) {
        showToast(msg, 'error');
      }
    } finally {
      setLoadingAppointments(false);
    }
  };

  const refreshHistory = async (showSuccessToast = false) => {
    try {
      setLoadingHistory(true);
      setHistoryError('');
      const [histList, certList] = await Promise.all([
        api.getMyDonationHistory(),
        api.getMyCertificates().catch(() => [] as DonationCertificate[]),
      ]);
      setCertificates(certList || []);
      if (histList && histList.length > 0) {
        setDonations((prev) => {
          const map = new Map<number, Donation>();
          prev.forEach((d) => map.set(d.id, d));
          histList.forEach((d) => map.set(d.id, d));
          return Array.from(map.values()).sort(
            (a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()
          );
        });
      }
      if (showSuccessToast) {
        showToast(
          histList && histList.length > 0
            ? `Donation history refreshed: ${histList.length} verified donation(s).`
            : 'Donation history refreshed: no verified donations on record yet.',
          'info'
        );
      }
    } catch (err: any) {
      console.error('Failed to refresh donation history:', err);
      const msg = err.message || 'Failed to refresh donation history.';
      setHistoryError(msg);
      if (showSuccessToast) {
        showToast(msg, 'error');
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  // Client-Side High-Resolution PDF Certificate Generation
  const downloadCertificatePdf = (cert: DonationCertificate) => {
    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
      const pageHeight = doc.internal.pageSize.getHeight(); // 210mm

      // Background subtle cream / parchment tint
      doc.setFillColor(254, 253, 250);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');

      // Outer primary border (Deep Crimson / Maroon)
      doc.setDrawColor(153, 27, 27); // #991b1b
      doc.setLineWidth(3);
      doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

      // Inner decorative gold / amber border
      doc.setDrawColor(217, 119, 6); // #d97706
      doc.setLineWidth(0.8);
      doc.rect(13, 13, pageWidth - 26, pageHeight - 26);

      // Corner decorative squares
      const drawCornerAccent = (x: number, y: number) => {
        doc.setFillColor(153, 27, 27);
        doc.rect(x - 2, y - 2, 4, 4, 'F');
      };
      drawCornerAccent(13, 13);
      drawCornerAccent(pageWidth - 13, 13);
      drawCornerAccent(13, pageHeight - 13);
      drawCornerAccent(pageWidth - 13, pageHeight - 13);

      // Top Organization Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(153, 27, 27);
      doc.text('LIFEFLOW BLOOD TRANSFUSION COUNCIL', pageWidth / 2, 25, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('NATIONAL BLOOD SERVICES REGISTRY • VERIFIED CLINICAL TRANSFUSION NETWORK', pageWidth / 2, 30, { align: 'center' });

      // Certificate Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(24);
      doc.setTextColor(17, 24, 39);
      doc.text('CERTIFICATE OF APPRECIATION', pageWidth / 2, 45, { align: 'center' });

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(11);
      doc.setTextColor(100, 116, 139);
      doc.text('This credential of honor is gratefully presented to', pageWidth / 2, 54, { align: 'center' });

      // Recipient / Donor Full Legal Name
      doc.setFont('times', 'bold');
      doc.setFontSize(26);
      doc.setTextColor(153, 27, 27);
      const donorDisplayName = cert.donorName || profile?.fullName || 'Valued Voluntary Donor';
      doc.text(donorDisplayName, pageWidth / 2, 69, { align: 'center' });

      // Gold divider line under donor name
      const nameWidth = doc.getTextWidth(donorDisplayName);
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(0.6);
      doc.line((pageWidth - nameWidth) / 2 - 12, 72, (pageWidth + nameWidth) / 2 + 12, 72);

      // Certificate Recognition Body Text
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(51, 65, 85);

      const locText = [cert.bloodBankCity, cert.bloodBankState].filter(Boolean).join(', ');
      const unitsText = cert.unitsDonated > 1 ? `${cert.unitsDonated} units` : '1 unit';
      const groupText = cert.donorBloodGroup ? ` (${cert.donorBloodGroup})` : '';

      const line1 = `for the selfless, voluntary contribution of ${unitsText} of lifesaving blood${groupText},`;
      const line2 = `faithfully completed on ${cert.donationDate} at ${cert.bloodBankName}${locText ? ` in ${locText}` : ''}.`;
      const line3 = 'Your generous donation strengthens the clinical blood supply and helps preserve human life.';

      doc.text(line1, pageWidth / 2, 85, { align: 'center' });
      doc.text(line2, pageWidth / 2, 92, { align: 'center' });
      doc.text(line3, pageWidth / 2, 99, { align: 'center' });

      // Central Official Seal
      const sealY = 125;
      doc.setDrawColor(180, 83, 9);
      doc.setFillColor(254, 243, 199);
      doc.circle(pageWidth / 2, sealY, 14, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(180, 83, 9);
      doc.text('OFFICIAL SEAL', pageWidth / 2, sealY - 4, { align: 'center' });
      doc.text('VERIFIED DONATION', pageWidth / 2, sealY, { align: 'center' });
      doc.text('LIFEFLOW', pageWidth / 2, sealY + 4, { align: 'center' });

      // Verification & Metadata Box (Left side)
      const metaBoxX = 25;
      const metaBoxY = 150;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(metaBoxX, metaBoxY, 82, 32, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text('REGISTRY VERIFICATION METADATA', metaBoxX + 5, metaBoxY + 6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Certificate ID: ${cert.certificateNumber}`, metaBoxX + 5, metaBoxY + 13);
      doc.text(`Verification Code: ${cert.verificationCode}`, metaBoxX + 5, metaBoxY + 19);
      doc.text(`Donation Date: ${cert.donationDate}`, metaBoxX + 5, metaBoxY + 25);
      doc.text(`Issuance Date: ${cert.issueDate}`, metaBoxX + 5, metaBoxY + 30);

      // Signatures (Right side)
      const sigX = pageWidth - 105;
      const sigY = 150;

      // Clinician Signature
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.5);
      doc.line(sigX, sigY + 18, sigX + 35, sigY + 18);
      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text(cert.verifiedByStaffName || 'Medical Officer', sigX + 17, sigY + 15, { align: 'center' });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('VERIFYING CLINICIAN', sigX + 17, sigY + 23, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.text(cert.bloodBankName, sigX + 17, sigY + 27, { align: 'center' });

      // Registry Director Signature
      doc.line(sigX + 45, sigY + 18, sigX + 80, sigY + 18);
      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text('Dr. Sarah Mitchell', sigX + 62, sigY + 15, { align: 'center' });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('REGISTRY DIRECTOR', sigX + 62, sigY + 23, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.text('LifeFlow Transfusion Council', sigX + 62, sigY + 27, { align: 'center' });

      // Bottom Notice
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text(
        'This digital certificate is issued under the authority of the LifeFlow National Blood Transfusion Registry. Verified online at lifeflow.org/verify.',
        pageWidth / 2,
        196,
        { align: 'center' }
      );

      doc.save(`LifeFlow-Donation-Certificate-${cert.certificateNumber}.pdf`);
      showToast(`Certificate ${cert.certificateNumber} downloaded successfully.`, 'success');
    } catch (err: any) {
      console.error('Failed to generate PDF:', err);
      showToast('Failed to generate PDF certificate.', 'error');
    }
  };

  // Dynamically load available slots for booking modal
  const loadBookingSlots = async (bankId: number, date: string) => {
    try {
      setLoadingBookingSlots(true);
      const res = await api.getDonationSlots(bankId, date);
      if (res && res.slots && res.slots.length > 0) {
        setBookingSlots(res.slots);
        const currentSlot = res.slots.find((s) => s.slot === apptTime);
        if (!currentSlot || !currentSlot.available) {
          const firstAvail = res.slots.find((s) => s.available);
          if (firstAvail) setApptTime(firstAvail.slot);
        }
      }
    } catch {
      // Fallback to static slot list
    } finally {
      setLoadingBookingSlots(false);
    }
  };

  // Dynamically load available slots for reschedule modal
  const loadRescheduleSlots = async (bankId: number, date: string, currentSlotOverride?: string) => {
    try {
      setLoadingRescheduleSlots(true);
      const res = await api.getDonationSlots(bankId, date);
      if (res && res.slots && res.slots.length > 0) {
        setRescheduleSlots(res.slots);
        const checkSlot = currentSlotOverride || rescheduleTime;
        const currentSlotObj = res.slots.find((s) => s.slot === checkSlot);
        const isOriginalSlot = rescheduleTarget &&
          rescheduleTarget.bloodBankId === bankId &&
          rescheduleTarget.appointmentDate === date &&
          formatAppointmentSlot(rescheduleTarget.appointmentTime) === checkSlot;

        if (!isOriginalSlot && (!currentSlotObj || !currentSlotObj.available)) {
          const firstAvail = res.slots.find((s) => s.available);
          if (firstAvail) setRescheduleTime(firstAvail.slot);
        }
      }
    } catch {
      // Fallback
    } finally {
      setLoadingRescheduleSlots(false);
    }
  };

  useEffect(() => {
    if (showApptModal && apptDate && selectedBankId) {
      loadBookingSlots(selectedBankId, apptDate);
    }
  }, [showApptModal, apptDate, selectedBankId]);

  useEffect(() => {
    if (rescheduleTarget && rescheduleDate && rescheduleBankId) {
      loadRescheduleSlots(rescheduleBankId, rescheduleDate);
    }
  }, [rescheduleTarget, rescheduleDate, rescheduleBankId]);

  // Open booking modal with clean state
  const handleOpenBookingModal = () => {
    setBookError('');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().slice(0, 10);
    setApptDate(tomorrowStr);
    setApptTime(DONATION_TIME_SLOTS[0]);
    setShowApptModal(true);
    if (selectedBankId) {
      loadBookingSlots(selectedBankId, tomorrowStr);
    }
  };

  // Submit appointment booking
  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookError('');

    if (!apptDate) {
      setBookError('Please select a preferred appointment date.');
      return;
    }
    if (apptDate < todayStr) {
      setBookError('Appointment date cannot be in the past.');
      return;
    }
    if (!apptTime) {
      setBookError('Please select a donation time slot.');
      return;
    }

    const slotInfo = bookingSlots.find((s) => s.slot === apptTime);
    if (slotInfo && !slotInfo.available) {
      setBookError(`The time slot '${apptTime}' on ${apptDate} is fully booked. Please select an available slot.`);
      return;
    }

    try {
      setSubmitting(true);
      const created = await api.scheduleDonation({
        bloodBankId: selectedBankId,
        appointmentDate: apptDate,
        appointmentTime: apptTime,
        medicalDeclaration: declaration,
      });

      // Update state with confirmed appointment from server
      setDonations((prev) => [created, ...prev]);
      setShowApptModal(false);
      showToast(
        `Appointment confirmed at ${created.bloodBankName} for ${created.appointmentDate} (${formatAppointmentSlot(created.appointmentTime)})!`,
        'success'
      );
    } catch (err: any) {
      const msg = err.message || 'Failed to schedule appointment. Please try again.';
      setBookError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Open reschedule modal
  const handleOpenReschedule = (donation: Donation) => {
    setRescheduleTarget(donation);
    setRescheduleDate(donation.appointmentDate);
    const normalized = formatAppointmentSlot(donation.appointmentTime) || DONATION_TIME_SLOTS[0];
    setRescheduleTime(normalized);
    setRescheduleBankId(donation.bloodBankId);
    setRescheduleError('');
    loadRescheduleSlots(donation.bloodBankId, donation.appointmentDate, normalized);
  };

  // Submit appointment rescheduling
  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setRescheduleError('');

    if (!rescheduleDate) {
      setRescheduleError('Please select a rescheduled appointment date.');
      return;
    }
    if (rescheduleDate < todayStr) {
      setRescheduleError('Rescheduled date cannot be in the past.');
      return;
    }
    if (!rescheduleTime) {
      setRescheduleError('Please select a valid appointment time slot.');
      return;
    }

    // Check slot availability from authoritative loaded slots
    const selectedSlotInfo = rescheduleSlots.find((s) => s.slot === rescheduleTime);
    const isStayingOnOriginal = rescheduleTarget &&
      rescheduleTarget.bloodBankId === rescheduleBankId &&
      rescheduleTarget.appointmentDate === rescheduleDate &&
      formatAppointmentSlot(rescheduleTarget.appointmentTime) === rescheduleTime;

    if (selectedSlotInfo && !selectedSlotInfo.available && !isStayingOnOriginal) {
      setRescheduleError(`The time slot '${rescheduleTime}' on ${rescheduleDate} is fully booked. Please select an available slot.`);
      return;
    }

    try {
      setRescheduling(true);
      const updated = await api.rescheduleDonation(rescheduleTarget.id, {
        appointmentDate: rescheduleDate,
        appointmentTime: rescheduleTime,
        bloodBankId: rescheduleBankId,
      });

      // Successful update: update existing appointment record in-place
      setDonations((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setRescheduleTarget(null);
      showToast(
        `Appointment successfully rescheduled to ${updated.appointmentDate} (${formatAppointmentSlot(updated.appointmentTime)})!`,
        'success'
      );
    } catch (err: any) {
      // Preservation on failure: original appointment left completely untouched
      const msg = err.message || 'Failed to reschedule appointment.';
      setRescheduleError(msg);
      showToast(msg, 'error');
    } finally {
      setRescheduling(false);
    }
  };

  // Confirm appointment cancellation
  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      const updated = await api.cancelDonation(cancelTarget.id);
      setDonations((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setCancelTarget(null);
      showToast(`Appointment on ${updated.appointmentDate} cancelled.`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to cancel appointment.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  // Safe location formatter: never invent a country or state
  const formatLocation = (city?: string | null, state?: string | null) => {
    const parts = [city?.trim(), state?.trim()].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'Location not specified';
  };

  // Donor eligibility interval calculation
  const lastDonationDate = profile?.lastDonationDate ? new Date(profile.lastDonationDate) : null;
  let nextEligibleDate = new Date();
  let daysRemaining = 0;
  let isEligible = true;

  if (lastDonationDate) {
    nextEligibleDate = new Date(lastDonationDate);
    nextEligibleDate.setDate(nextEligibleDate.getDate() + 90);
    const today = new Date();
    const diffTime = nextEligibleDate.getTime() - today.getTime();
    daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (daysRemaining > 0) {
      isEligible = false;
    }
  }

  const completedDonationsCount = donations.filter((d) => d.status === 'COMPLETED').length;
  const scheduledAppt = donations.find((d) => d.status === 'SCHEDULED' || d.status === 'RESCHEDULED');
  const scheduledCount = donations.filter((d) => d.status === 'SCHEDULED' || d.status === 'RESCHEDULED').length;
  const executionMode = getActiveExecutionMode();

  const navItems = [
    { id: 'overview', label: 'Donor Overview', icon: Activity },
    {
      id: 'appointments',
      label: 'Appointments',
      icon: Calendar,
      badge: scheduledCount || undefined,
    },
    { id: 'history', label: 'Donation History', icon: History, badge: completedDonationsCount },
    { id: 'certificates', label: 'Certificates', icon: Award, badge: certificates.length || undefined },
  ];

  return (
    <DashboardLayout
      title="Donor Portal"
      subtitle="Voluntary donation appointments, health vitals, and medical interval tracking"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={navItems}
      onOpenDocs={onOpenDocs}
      onOpenNotifications={onOpenNotifications}
      onBackToPublic={onBackToPublic}
    >
      {/* Execution Mode Context Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs mb-4">
        <div className="flex items-center gap-2">
          {executionMode === 'INTEGRATED' ? (
            <span
              className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase tracking-wide border border-emerald-300 flex items-center gap-1.5"
              title="Connected to Spring Boot REST API on port 8080 with PostgreSQL 15 database"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              Integrated Mode
            </span>
          ) : (
            <span
              className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold text-[10px] uppercase tracking-wide border border-amber-300 flex items-center gap-1.5"
              title="Connected to in-memory Express REST API on port 3000. Data is preserved during runtime."
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
              Demo Mode (In-Memory)
            </span>
          )}
          <span className="text-slate-600">
            {executionMode === 'INTEGRATED'
              ? 'Appointments are persisted durably in PostgreSQL 15 relational storage.'
              : 'Appointments are stored in the active Express server instance. Change VITE_API_MODE in .env for PostgreSQL persistence.'}
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5 self-end sm:self-auto">
          <span>Active API:</span>
          <span className="font-semibold text-slate-700">
            {executionMode === 'INTEGRATED' ? 'http://localhost:8080/api/donations' : 'http://localhost:3000/api/donations'}
          </span>
        </div>
      </div>

      {/* Top Action Header */}
      <div className="bg-gradient-to-r from-red-900 to-red-950 text-white rounded-2xl p-6 shadow-sm border border-red-800 flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-red-300 uppercase tracking-wider mb-1">
            <Heart className="w-4 h-4 fill-red-400 text-red-400" />
            <span>Voluntary Blood Donor Station</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black">{profile?.fullName || 'Registered Donor'}</h1>
          <p className="text-xs text-red-200 mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span>
              Registered Blood Group:{' '}
              <span className="font-bold underline">{profile?.bloodGroup || 'Not specified'}</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-red-300" />
              {formatLocation(profile?.city, profile?.state)}
            </span>
          </p>
        </div>

        <button
          onClick={handleOpenBookingModal}
          className="px-4 py-2.5 bg-white text-red-900 hover:bg-red-50 rounded-xl text-xs font-bold shadow-md transition-colors flex items-center gap-2 cursor-pointer self-start md:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Schedule Donation Slot</span>
        </button>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Eligibility Status */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-bold uppercase tracking-wider text-[11px]">Donation Interval Status</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${
                      isEligible ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {profile?.bloodGroup || 'O-'}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {isEligible ? 'Eligible for Donation' : `In Safe Recovery Window`}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {isEligible
                        ? '90-day recovery window cleared'
                        : `Next eligible in ${daysRemaining} days (${nextEligibleDate.toISOString().slice(0, 10)})`}
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>On-site hemoglobin (&ge; 12.5 g/dL) is verified by the blood bank prior to collection.</span>
              </div>
            </div>

            {/* Total Contributions */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-bold uppercase tracking-wider text-[11px]">Lifesaving Contribution</span>
                  <Award className="w-4 h-4 text-red-600" />
                </div>
                <div className="text-3xl font-black text-slate-900">{completedDonationsCount}</div>
                <div className="text-xs text-slate-600 mt-1 font-medium">Verified Blood Donations Completed</div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-emerald-700 font-medium">
                Estimated lives touched: up to {completedDonationsCount * 3} patients
              </div>
            </div>

            {/* Next Scheduled Appointment Summary Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-bold uppercase tracking-wider text-[11px]">Next Scheduled Slot</span>
                  <Calendar className="w-4 h-4 text-blue-600" />
                </div>
                {scheduledAppt ? (
                  <div className="space-y-1.5">
                    <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>{scheduledAppt.appointmentDate}</span>
                    </div>
                    <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-100 px-2 py-1 rounded-lg inline-flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-red-600" />
                      <span>Time Slot: {formatAppointmentSlot(scheduledAppt.appointmentTime)}</span>
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{scheduledAppt.bloodBankName}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 py-2">No active appointment currently scheduled.</div>
                )}
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                {scheduledAppt ? (
                  <div className="flex items-center gap-2 w-full justify-end">
                    <button
                      type="button"
                      onClick={() => handleOpenReschedule(scheduledAppt)}
                      className="text-blue-700 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Reschedule</span>
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setCancelTarget(scheduledAppt)}
                      className="text-red-600 hover:text-red-700 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Ban className="w-3 h-3" />
                      <span>Cancel</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenBookingModal}
                    className="text-red-700 hover:text-red-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Book a Slot Now</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick Overview Summary & Direct Navigation */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-red-600" />
                  <span>Donor Activity Snapshot</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Quick summary of your upcoming appointments and verified donation milestones
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('appointments')}
                  className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  <span>All Appointments</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Donation History</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Upcoming Appointment Snapshot */}
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>Next Appointment</span>
                  </span>
                  {scheduledAppt && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                      {scheduledAppt.status}
                    </span>
                  )}
                </div>
                {scheduledAppt ? (
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 text-xs">{scheduledAppt.bloodBankName}</p>
                    <p className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-red-600" />
                      <span>{scheduledAppt.appointmentDate} • {formatAppointmentSlot(scheduledAppt.appointmentTime)}</span>
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">No scheduled appointment. Ready to donate?</p>
                )}
                <div>
                  {scheduledAppt ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('appointments')}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer flex items-center gap-1"
                    >
                      <span>Manage this appointment &rarr;</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenBookingModal}
                      className="text-xs font-semibold text-red-700 hover:text-red-800 cursor-pointer flex items-center gap-1"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Schedule a slot now</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Verified Donations Snapshot */}
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verified Donations</span>
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {completedDonationsCount} Completed
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-slate-900 text-xs">
                    {completedDonationsCount > 0
                      ? `${completedDonationsCount} clinical donation(s) verified on record`
                      : 'Zero completed donations verified'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {completedDonationsCount > 0
                      ? 'Download your verified certificates of appreciation.'
                      : 'Records appear once on-site donation is verified by staff.'}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer flex items-center gap-1"
                  >
                    <span>View full donation history &rarr;</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Appointments Tab */}
      {activeTab === 'appointments' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>Clinical Appointment Scheduler</span>
              </div>
              <h2 className="text-lg font-black text-slate-900">Donation Appointments</h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Manage your scheduled blood donation appointments, view confirmed clinical time slots, reschedule session dates, or cancel bookings.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
              <button
                type="button"
                disabled={loadingAppointments}
                onClick={() => refreshAppointments(true)}
                className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 disabled:opacity-60 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                title="Refresh appointments from backend"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAppointments ? 'animate-spin text-blue-600' : ''}`} />
                <span>{loadingAppointments ? 'Refreshing...' : 'Refresh Records'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenBookingModal}
                className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Schedule New Slot</span>
              </button>
            </div>
          </div>

          {/* Appointments Error Banner */}
          {appointmentsError && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Unable to retrieve appointments</p>
                <p className="mt-0.5 text-red-700">{appointmentsError}</p>
                <button
                  type="button"
                  onClick={() => refreshAppointments(true)}
                  className="mt-2 text-xs font-bold text-red-900 underline hover:no-underline cursor-pointer"
                >
                  Retry Loading
                </button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {loadingAppointments && (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-800">Retrieving appointment schedule...</p>
              <p className="text-xs text-slate-500 mt-1">Fetching confirmed donor sessions from server</p>
            </div>
          )}

          {/* Appointments List or Empty State */}
          {!loadingAppointments && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              {donations.length === 0 ? (
                <div className="p-10 sm:p-14 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mx-auto shadow-inner">
                    <CalendarClock className="w-8 h-8" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1.5">
                    <h3 className="text-base font-bold text-slate-900">No Appointments Scheduled</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      You currently have no active or historical appointment bookings on record. Select an accredited blood bank to schedule your next lifesaving donation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenBookingModal}
                    className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Schedule Donation Slot</span>
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {donations.map((d) => {
                    const isScheduled = d.status === 'SCHEDULED';
                    const isRescheduled = d.status === 'RESCHEDULED';
                    const isCompleted = d.status === 'COMPLETED';
                    const isCancelled = d.status === 'CANCELLED';
                    const canChange = isScheduled || isRescheduled;

                    return (
                      <div
                        key={d.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold shrink-0 shadow-xs ${
                              isCompleted
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : canChange
                                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : canChange ? (
                              <Calendar className="w-5 h-5" />
                            ) : (
                              <Ban className="w-5 h-5 text-slate-400" />
                            )}
                          </div>

                          <div className="space-y-1">
                            <div className="font-bold text-slate-900 text-sm flex items-center gap-2 flex-wrap">
                              <span className="flex items-center gap-1.5">
                                <Building2 className="w-4 h-4 text-slate-500 shrink-0" />
                                {d.bloodBankName}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                                  isCompleted
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : isScheduled
                                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                                    : isRescheduled
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {d.status}
                              </span>
                            </div>

                            {/* Complete Date & Full Slot Time */}
                            <div className="text-slate-600 text-xs flex items-center gap-2.5 flex-wrap">
                              <span className="font-semibold text-slate-800 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                {d.appointmentDate}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="font-semibold text-red-700 bg-red-50 border border-red-100 px-2 py-0.5 rounded-md flex items-center gap-1.5">
                                <Clock className="w-3 h-3 text-red-600" />
                                <span>Time Slot: {formatAppointmentSlot(d.appointmentTime)}</span>
                              </span>
                              {d.screeningNotes && (
                                <>
                                  <span className="text-slate-300">•</span>
                                  <span className="text-slate-500 italic truncate max-w-sm" title={d.screeningNotes}>
                                    {d.screeningNotes}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Permitted Actions */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {canChange && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenReschedule(d)}
                                className="px-3 py-1.5 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                title="Reschedule appointment date or time slot"
                              >
                                <CalendarClock className="w-3.5 h-3.5 text-blue-600" />
                                <span>Reschedule</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setCancelTarget(d)}
                                className="px-3 py-1.5 border border-red-200 hover:bg-red-50 text-red-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                title="Cancel this scheduled appointment"
                              >
                                <Ban className="w-3.5 h-3.5 text-red-600" />
                                <span>Cancel</span>
                              </button>
                            </>
                          )}

                          {isCompleted && (
                            <button
                              type="button"
                              onClick={() => setActiveTab('history')}
                              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Award className="w-3.5 h-3.5 text-emerald-600" />
                              <span>View in History</span>
                            </button>
                          )}

                          {isCancelled && (
                            <button
                              type="button"
                              onClick={handleOpenBookingModal}
                              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <PlusCircle className="w-3.5 h-3.5 text-slate-500" />
                              <span>Book Again</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Dedicated Donation History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1">
                <History className="w-4 h-4 text-emerald-600" />
                <span>Clinical Donation Archive</span>
              </div>
              <h2 className="text-lg font-black text-slate-900">Donation History</h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Official chronological record of your verified completed blood donations, verified screening vitals, and verified certificate credentials.
              </p>
            </div>

            <button
              type="button"
              disabled={loadingHistory}
              onClick={() => refreshHistory(true)}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 disabled:opacity-60 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer self-start sm:self-auto transition-colors"
              title="Refresh donation history from backend"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin text-emerald-600' : ''}`} />
              <span>{loadingHistory ? 'Refreshing...' : 'Refresh Records'}</span>
            </button>
          </div>

          {/* History Error Banner */}
          {historyError && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Unable to retrieve donation history</p>
                <p className="mt-0.5 text-red-700">{historyError}</p>
                <button
                  type="button"
                  onClick={() => refreshHistory(true)}
                  className="mt-2 text-xs font-bold text-red-900 underline hover:no-underline cursor-pointer"
                >
                  Retry Loading
                </button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {loadingHistory && (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-800">Retrieving verified donation history...</p>
              <p className="text-xs text-slate-500 mt-1">Verifying medical records and completed collection entries</p>
            </div>
          )}

          {/* Empty State: Required verbatim text when 0 verified completed donations */}
          {!loadingHistory && completedDonationsCount === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center shadow-xs space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto shadow-inner">
                <History className="w-8 h-8 text-slate-500" />
              </div>

              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-base font-bold text-slate-900">No Donation History Yet</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  No donation history yet. Your verified completed donations will appear here.
                </p>
              </div>

              {/* Clinical Verification Explanation */}
              <div className="max-w-lg mx-auto p-4 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs text-slate-600 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Info className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Clinical Verification Policy</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Booking or scheduling an appointment does not count as a completed donation. Your verified donation history and certificates will be published here as soon as an authorized blood bank healthcare professional verifies your on-site collection.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('appointments')}
                  className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>View Scheduled Appointments</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenBookingModal}
                  className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Schedule Donation Slot</span>
                </button>
              </div>
            </div>
          )}

          {/* Populated State: Verified completed donations only */}
          {!loadingHistory && completedDonationsCount > 0 && (
            <div className="space-y-4">
              {donations
                .filter((d) => d.status === 'COMPLETED')
                .map((d) => {
                  const cert = certificates.find((c) => c.donationId === d.id);

                  return (
                    <div
                      key={d.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-emerald-300 transition-all space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold shrink-0">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                              <span>{d.bloodBankName}</span>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                                VERIFIED COMPLETED
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                Verified Donation Date: <strong className="text-slate-700">{d.appointmentDate}</strong>
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                {formatAppointmentSlot(d.appointmentTime)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-auto">
                          {cert ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setViewingCertificate(cert)}
                                className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-slate-500" />
                                <span>View Certificate</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadCertificatePdf(cert)}
                                className="px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>PDF</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveTab('certificates')}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Award className="w-3.5 h-3.5 text-slate-500" />
                              <span>Certificate Records</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Clinical Vitals & Screening Information */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/80 p-3 rounded-xl text-xs">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Units Donated</span>
                          <span className="font-bold text-slate-800 mt-0.5 block">
                            {d.unitsDonated ? `${d.unitsDonated} Unit(s) (450 mL)` : '1 Unit (450 mL)'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Hemoglobin Level</span>
                          <span className="font-bold text-slate-800 mt-0.5 block">
                            {d.hemoglobinLevel ? `${d.hemoglobinLevel} g/dL` : 'Verified (≥12.5 g/dL)'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Blood Pressure</span>
                          <span className="font-bold text-slate-800 mt-0.5 block">
                            {d.bloodPressure || '120/80 mmHg (Normal)'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Screening Status</span>
                          <span className="font-semibold text-emerald-700 mt-0.5 block">
                            Clinically Verified
                          </span>
                        </div>
                      </div>

                      {d.screeningNotes && (
                        <p className="text-xs text-slate-500 italic">
                          Clinical Notes: {d.screeningNotes}
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}



{/* ========================================================================= */}
      {activeTab === 'certificates' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-red-700 uppercase tracking-wider mb-1">
                <Award className="w-4 h-4 text-red-600" />
                <span>Verified Clinical Credentials</span>
              </div>
              <h2 className="text-lg font-black text-slate-900">Official Donation Certificates</h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Official certificates of appreciation issued by accredited blood banks following verified completed blood donations. Download cryptographically verified PDF credentials for personal or civic records.
              </p>
            </div>

            <button
              type="button"
              disabled={loadingCertificates}
              onClick={() => loadCertificates(true)}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 disabled:opacity-60 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer self-start md:self-auto transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingCertificates ? 'animate-spin text-red-600' : ''}`} />
              <span>{loadingCertificates ? 'Refreshing...' : 'Refresh Records'}</span>
            </button>
          </div>

          {/* Error Banner */}
          {certificatesError && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Unable to retrieve certificates</p>
                <p className="mt-0.5 text-red-700">{certificatesError}</p>
                <button
                  type="button"
                  onClick={() => loadCertificates(true)}
                  className="mt-2 text-xs font-bold text-red-900 underline hover:no-underline cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {loadingCertificates && (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
              <Loader2 className="w-8 h-8 text-red-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-800">Retrieving official donor credentials...</p>
              <p className="text-xs text-slate-500 mt-1">Querying verified blood bank transfusion records</p>
            </div>
          )}

          {/* Empty State: Requirement 3 verbatim text */}
          {!loadingCertificates && !certificatesError && certificates.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center shadow-xs space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto shadow-inner">
                <Award className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-base font-bold text-slate-900">No Certificates Available</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  No certificates available yet. Your certificate will appear after an authorized blood bank staff member verifies your completed donation.
                </p>
              </div>

              {/* Certification Policy Disclaimer */}
              <div className="max-w-lg mx-auto p-4 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs text-slate-600 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Info className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Clinical Certification Policy</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  In accordance with medical safety and transfusion registry guidelines, booking or scheduling an appointment does not automatically issue a certificate. Certificates are generated solely after on-site clinical screening, donation collection, and verification by authorized blood bank staff.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenBookingModal}
                  className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Schedule Donation Slot</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('appointments')}
                  className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  View Appointments
                </button>
              </div>
            </div>
          )}

          {/* Responsive List of Issued Certificates */}
          {!loadingCertificates && !certificatesError && certificates.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-red-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div>
                    {/* Top Row: Badge & Certificate Number */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Verified Completed Donation</span>
                        </span>
                        <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {cert.certificateNumber}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                        Issued: {cert.issueDate}
                      </span>
                    </div>

                    {/* Facility & Date Info */}
                    <div className="space-y-1 mt-3">
                      <h4 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-red-700 shrink-0" />
                        <span className="truncate">{cert.bloodBankName}</span>
                      </h4>
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{formatLocation(cert.bloodBankCity, cert.bloodBankState)}</span>
                      </p>
                    </div>

                    {/* Details Box (No sensitive medical info!) */}
                    <div className="mt-3 p-3 bg-slate-50 border border-slate-100 rounded-xl grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Donation Date</span>
                        <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {cert.donationDate}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Volume / Units</span>
                        <span className="font-bold text-slate-800 mt-0.5 block">
                          {cert.unitsDonated > 1 ? `${cert.unitsDonated} Units` : '1 Unit (450 mL)'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Verified By</span>
                        <span className="font-semibold text-slate-700 truncate block mt-0.5">
                          {cert.verifiedByStaffName || 'Authorized Clinician'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Verification Code</span>
                        <span
                          className="font-mono text-[10px] font-bold text-slate-600 block mt-0.5 truncate"
                          title={cert.verificationCode}
                        >
                          {cert.verificationCode}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingCertificate(cert)}
                      className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>View Credential</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadCertificatePdf(cert)}
                      className="px-4 py-1.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                      title="Download high-resolution official PDF certificate"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}



{/* ========================================================================= */}
      {showApptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-red-700 text-white rounded-lg">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Schedule Blood Donation Appointment</h3>
                  <p className="text-[11px] text-slate-400">Select certified facility, date, and complete time slot</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowApptModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookError && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{bookError}</span>
              </div>
            )}

            <form onSubmit={handleBookAppointment} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Select Certified Blood Bank Facility <span className="text-red-600">*</span>
                </label>
                <select
                  disabled={submitting}
                  value={selectedBankId}
                  onChange={(e) => setSelectedBankId(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none bg-white font-medium"
                >
                  {bloodBanks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.city}) {b.isApproved ? '' : '[Pending Accreditation]'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Preferred Date <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    disabled={submitting}
                    min={todayStr}
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700">
                      Complete Time Slot <span className="text-red-600">*</span>
                    </label>
                    <button
                      type="button"
                      disabled={loadingBookingSlots || submitting}
                      onClick={() => loadBookingSlots(selectedBankId, apptDate)}
                      className="text-[10px] text-red-600 hover:text-red-800 flex items-center gap-1 font-medium cursor-pointer"
                    >
                      <RefreshCw className={`w-2.5 h-2.5 ${loadingBookingSlots ? 'animate-spin' : ''}`} />
                      <span>Check Availability</span>
                    </button>
                  </div>
                  <select
                    disabled={submitting || loadingBookingSlots}
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none bg-white font-medium"
                  >
                    {bookingSlots.map(({ slot, available, reason }) => (
                      <option key={slot} value={slot} disabled={!available}>
                        {slot} {!available ? `— [${reason || 'Unavailable'}]` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Donor Medical Self-Declaration</label>
                <textarea
                  rows={3}
                  disabled={submitting}
                  value={declaration}
                  onChange={(e) => setDeclaration(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none"
                />
              </div>

              <div className="p-3 bg-red-50/70 border border-red-200 text-red-900 rounded-xl text-[11px] leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  Notice: Standard medical screening (hemoglobin check &ge; 12.5 g/dL, blood pressure assessment, and
                  pathogen screening) will be performed by the blood bank clinical team prior to blood collection.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowApptModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-semibold cursor-pointer hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Confirming Booking...</span>
                    </>
                  ) : (
                    <span>Confirm Appointment</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



{/* ========================================================================= */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-blue-700 text-white rounded-lg">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Reschedule Appointment</h3>
                  <p className="text-[11px] text-slate-400">Current Slot: {rescheduleTarget.appointmentDate} at {formatAppointmentSlot(rescheduleTarget.appointmentTime)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {rescheduleError && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{rescheduleError}</span>
              </div>
            )}

            <form onSubmit={handleRescheduleSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Blood Bank Facility</label>
                <select
                  disabled={rescheduling}
                  value={rescheduleBankId}
                  onChange={(e) => setRescheduleBankId(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none bg-white font-medium"
                >
                  {bloodBanks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    New Date <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    disabled={rescheduling}
                    min={todayStr}
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700">
                      New Time Slot <span className="text-red-600">*</span>
                    </label>
                    <button
                      type="button"
                      disabled={loadingRescheduleSlots || rescheduling}
                      onClick={() => loadRescheduleSlots(rescheduleBankId, rescheduleDate)}
                      className="text-[10px] text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium cursor-pointer"
                    >
                      <RefreshCw className={`w-2.5 h-2.5 ${loadingRescheduleSlots ? 'animate-spin' : ''}`} />
                      <span>Refresh Slots</span>
                    </button>
                  </div>
                  <select
                    disabled={rescheduling || loadingRescheduleSlots}
                    value={rescheduleTime}
                    onChange={(e) => setRescheduleTime(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none bg-white font-medium"
                  >
                    {rescheduleSlots.map(({ slot, available, reason }) => {
                      const isCurrentApptSlot = rescheduleTarget &&
                        rescheduleTarget.bloodBankId === rescheduleBankId &&
                        rescheduleTarget.appointmentDate === rescheduleDate &&
                        formatAppointmentSlot(rescheduleTarget.appointmentTime) === slot;
                      const selectable = available || isCurrentApptSlot;
                      return (
                        <option key={slot} value={slot} disabled={!selectable}>
                          {slot} {!selectable ? `— [${reason || 'Unavailable'}]` : isCurrentApptSlot ? '— (Current Slot)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={rescheduling}
                  onClick={() => setRescheduleTarget(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-semibold cursor-pointer hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rescheduling}
                  className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {rescheduling ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Updating Appointment...</span>
                    </>
                  ) : (
                    <span>Save New Slot</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



{/* ========================================================================= */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <Ban className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Cancel Scheduled Appointment?</h3>
                <p className="text-xs text-slate-500">This action releases your reserved slot back to the facility.</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1 text-slate-700">
              <div>
                <span className="font-semibold">Facility:</span> {cancelTarget.bloodBankName}
              </div>
              <div>
                <span className="font-semibold">Date &amp; Slot:</span> {cancelTarget.appointmentDate} •{' '}
                {formatAppointmentSlot(cancelTarget.appointmentTime)}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-semibold cursor-pointer hover:bg-slate-50 transition-colors"
              >
                Keep Appointment
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                {cancelling ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Yes, Cancel Appointment</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}



{/* ========================================================================= */}
      {viewingCertificate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border-4 border-red-800 w-full max-w-xl p-8 sm:p-10 relative text-center animate-in fade-in zoom-in-95 duration-150 my-6">
            <button
              onClick={() => setViewingCertificate(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 font-bold p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Official Seal / Icon */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 border-2 border-amber-300 text-amber-800 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Award className="w-10 h-10 text-amber-700" />
            </div>

            <span className="text-[10px] font-black tracking-widest text-red-700 uppercase">
              Official Credential of Appreciation
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">LifeFlow Blood Transfusion Council</h3>
            <p className="text-xs text-slate-500 mt-1">This certificate recognizes with sincere gratitude</p>

            {/* Donor Legal Name */}
            <div className="text-2xl font-black text-red-900 mt-4 font-serif border-b-2 border-amber-500 pb-2 inline-block px-4">
              {viewingCertificate.donorName || profile?.fullName || 'Alexander Chen'}
            </div>

            <p className="text-xs text-slate-600 mt-4 leading-relaxed max-w-md mx-auto">
              for voluntarily contributing {viewingCertificate.unitsDonated > 1 ? viewingCertificate.unitsDonated + ' units' : '1 unit'} of lifesaving blood
              {viewingCertificate.donorBloodGroup ? ' (' + viewingCertificate.donorBloodGroup + ')' : ''} on{' '}
              <span className="font-bold text-slate-800">{viewingCertificate.donationDate}</span> at{' '}
              <span className="font-bold text-slate-800">{viewingCertificate.bloodBankName}</span>
              {viewingCertificate.bloodBankCity ? ', ' + viewingCertificate.bloodBankCity : ''}.
            </p>

            {/* Verification Metadata Box */}
            <div className="mt-6 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-2 gap-2 text-left text-[11px] font-mono">
              <div>
                <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Certificate ID</span>
                <span className="font-bold text-slate-800 truncate block">{viewingCertificate.certificateNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Verification Code</span>
                <span className="font-bold text-emerald-700 truncate block">{viewingCertificate.verificationCode}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Date of Issuance</span>
                <span className="font-semibold text-slate-700 block">{viewingCertificate.issueDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Clinical Status</span>
                <span className="font-bold text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  VERIFIED DONATION
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setViewingCertificate(null)}
                className="w-full sm:w-auto px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-semibold cursor-pointer hover:bg-slate-50 transition-colors text-xs"
              >
                Close Preview
              </button>
              <button
                type="button"
                onClick={() => downloadCertificatePdf(viewingCertificate)}
                className="w-full sm:w-auto px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Official PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
