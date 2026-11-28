export type Role = 'ADMIN' | 'DONOR' | 'REQUESTER' | 'HOSPITAL_STAFF' | 'BLOOD_BANK_STAFF';

export type ComponentType = 'WHOLE_BLOOD' | 'PACKED_RBC' | 'PLATELETS' | 'FRESH_FROZEN_PLASMA' | 'CRYOPRECIPITATE';

export type UrgencyLevel = 'ROUTINE' | 'URGENT' | 'CRITICAL_EMERGENCY';

export type RequestStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'PARTIALLY_FULFILLED' | 'FULFILLED' | 'REJECTED' | 'CANCELLED';

export type UnitStatus = 'AVAILABLE' | 'RESERVED' | 'ISSUED' | 'EXPIRED' | 'QUARANTINED' | 'DISCARDED';

export interface User {
  id: number;
  email: string;
  fullName: string;
  phoneNumber: string;
  role: Role;
  isActive: boolean;
  token?: string;
}

export interface BloodBank {
  id: number;
  name: string;
  registrationNumber: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isApproved: boolean;
  operatingHours: string;
}

export interface Hospital {
  id: number;
  name: string;
  licenseNumber: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isApproved: boolean;
}

export interface BloodUnit {
  id: number;
  unitBarcode: string;
  bloodBankId: number;
  bloodBankName: string;
  donationId: number | null;
  bloodGroup: string;
  componentType: ComponentType;
  volumeMl: number;
  collectionDate: string;
  expiryDate: string;
  status: UnitStatus;
  hivTested: boolean;
  hbvTested: boolean;
  hcvTested: boolean;
  syphilisTested: boolean;
  malariaTested: boolean;
  screenedSafe?: boolean;
  quarantineReason?: string | null;
  isDemo?: boolean;
  storageLocation: string;
}

export interface BloodRequest {
  id: number;
  requestNumber: string;
  requesterId: number;
  requesterName: string;
  requesterEmail: string;
  hospitalId: number | null;
  hospitalName: string;
  bloodBankId: number | null;
  bloodBankName: string;
  patientName: string;
  patientMrn: string;
  bloodGroup: string;
  componentType: ComponentType;
  unitsRequested: number;
  unitsAllocated: number;
  unitsIssued: number;
  urgencyLevel: UrgencyLevel;
  status: RequestStatus;
  reason: string;
  doctorName: string;
  prescriptionNotes: string;
  reservedUnitIds: number[];
  issuedUnitIds: number[];
  createdAt: string;
  updatedAt: string;
}

export interface DonorProfile {
  id: number;
  userId: number;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  bloodGroup: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  lastDonationDate: string | null;
  isAvailable: boolean;
  medicalDeclaration: string;
}

export interface Donation {
  id: number;
  donorId: number;
  donorName: string;
  donorEmail?: string;
  donorPhone?: string;
  bloodGroup: string;
  bloodBankId: number;
  bloodBankName: string;
  appointmentDate: string;
  appointmentTime: string;
  status: 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'DEFERRED';
  unitsDonated: number;
  hemoglobinLevel: number | null;
  bloodPressure: string | null;
  screeningNotes: string;
  createdAt: string;
}

export interface ScreenAndCollectRequest {
  screeningOutcome: 'PASSED' | 'DEFERRED';
  hemoglobinLevel: number;
  bloodPressure: string;
  unitsDonated?: number;
  componentType?: ComponentType;
  storageLocation?: string;
  screeningNotes?: string;
  issueCertificate?: boolean;
}

export interface DonationCertificate {
  id: number;
  certificateNumber: string;
  donationId: number;
  donorId: number;
  donorName: string;
  donorBloodGroup: string;
  bloodBankId: number;
  bloodBankName: string;
  bloodBankCity: string;
  bloodBankState?: string;
  donationDate: string;
  issueDate: string;
  verificationCode: string;
  verifiedByStaffName?: string;
  notes?: string;
  unitsDonated: number;
  certificateUrl?: string;
  createdAt: string;
}

export const DONATION_TIME_SLOTS = [
  '09:00 AM – 10:00 AM',
  '10:30 AM – 11:30 AM',
  '02:00 PM – 03:00 PM',
  '04:30 PM – 05:30 PM',
] as const;

export type DonationTimeSlot = typeof DONATION_TIME_SLOTS[number];

export interface SlotAvailability {
  slot: string;
  available: boolean;
  bookedCount: number;
  capacity: number;
  reason?: string;
}

export interface FacilitySlotsResponse {
  bloodBankId?: number;
  bloodBankName?: string;
  date?: string;
  operatingHours?: string;
  slots: SlotAvailability[];
  supportedSlots: string[];
}

export function formatAppointmentSlot(time?: string | null): string {
  if (!time) return '';
  const trimmed = time.trim();
  const legacyMap: Record<string, string> = {
    '09:00 AM': '09:00 AM – 10:00 AM',
    '10:00 AM': '09:00 AM – 10:00 AM',
    '10:30 AM': '10:30 AM – 11:30 AM',
    '11:30 AM': '10:30 AM – 11:30 AM',
    '02:00 PM': '02:00 PM – 03:00 PM',
    '03:00 PM': '02:00 PM – 03:00 PM',
    '04:30 PM': '04:30 PM – 05:30 PM',
    '05:30 PM': '04:30 PM – 05:30 PM',
  };
  return legacyMap[trimmed] || trimmed;
}

export interface InventoryTransaction {
  id: number;
  bloodUnitId: number;
  unitBarcode: string;
  bloodBankId: number;
  bloodBankName: string;
  transactionType: 'INWARD_DONATION' | 'RESERVED' | 'UNRESERVED' | 'ISSUED' | 'EXPIRED_MARKED' | 'DISCARDED';
  quantity: number;
  previousStatus: string;
  newStatus: string;
  referenceType: string;
  referenceId: string;
  remarks: string;
  performedBy: string;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: 'REQUEST_UPDATE' | 'APPOINTMENT' | 'INVENTORY_ALERT' | 'SYSTEM' | 'APPROVAL';
  isRead: boolean;
  referenceUrl: string;
  createdAt: string;
}

export interface AuditLog {
  id: number;
  userId: number | null;
  userEmail: string;
  role: string;
  action: string;
  entityName: string;
  entityId: string;
  clientIp: string;
  details: string;
  createdAt: string;
}

export interface DashboardStats {
  totalDonors: number;
  registeredHospitals: number;
  registeredBloodBanks: number;
  totalBloodUnitsAvailable: number;
  totalActiveRequests: number;
  pendingRequests: number;
  fulfilledRequests: number;
  expiredOrQuarantinedStock: number;
  fulfillmentRatePercentage: number;
  bloodGroupDistribution: Record<string, number>;
  componentDistribution: Record<string, number>;
  recentAuditLogs: AuditLog[];
}
