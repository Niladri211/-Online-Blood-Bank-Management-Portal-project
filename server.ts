import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// In-Memory Database State mirroring PostgreSQL schema
export interface UserRecord {
  id: number;
  email: string;
  passwordHash: string;
  fullName: string;
  phoneNumber: string;
  role: 'ADMIN' | 'DONOR' | 'REQUESTER' | 'HOSPITAL_STAFF' | 'BLOOD_BANK_STAFF';
  isActive: boolean;
  createdAt: string;
}

export interface DonorProfileRecord {
  id: number;
  userId: number;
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

export interface BloodBankRecord {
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

export interface HospitalRecord {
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

export interface BloodUnitRecord {
  id: number;
  unitBarcode: string;
  bloodBankId: number;
  bloodBankName: string;
  donationId: number | null;
  bloodGroup: string;
  componentType: 'WHOLE_BLOOD' | 'PACKED_RBC' | 'PLATELETS' | 'FRESH_FROZEN_PLASMA' | 'CRYOPRECIPITATE';
  volumeMl: number;
  collectionDate: string;
  expiryDate: string;
  status: 'AVAILABLE' | 'RESERVED' | 'ISSUED' | 'EXPIRED' | 'QUARANTINED' | 'DISCARDED';
  hivTested: boolean;
  hbvTested: boolean;
  hcvTested: boolean;
  syphilisTested: boolean;
  malariaTested: boolean;
  screenedSafe?: boolean;
  quarantineReason?: string | null;
  isDemo?: boolean;
  storageLocation: string;
  createdAt: string;
}

export interface BloodRequestRecord {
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
  componentType: 'WHOLE_BLOOD' | 'PACKED_RBC' | 'PLATELETS' | 'FRESH_FROZEN_PLASMA' | 'CRYOPRECIPITATE';
  unitsRequested: number;
  unitsAllocated: number;
  unitsIssued: number;
  urgencyLevel: 'ROUTINE' | 'URGENT' | 'CRITICAL_EMERGENCY';
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'PARTIALLY_FULFILLED' | 'FULFILLED' | 'REJECTED' | 'CANCELLED';
  reason: string;
  doctorName: string;
  prescriptionNotes: string;
  reservedUnitIds: number[];
  issuedUnitIds: number[];
  createdAt: string;
  updatedAt: string;
}

export interface DonationRecord {
  id: number;
  donorId: number;
  donorName: string;
  bloodGroup: string;
  bloodBankId: number;
  bloodBankName: string;
  appointmentDate: string;
  appointmentTime: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'DEFERRED';
  unitsDonated: number;
  hemoglobinLevel: number | null;
  bloodPressure: string | null;
  screeningNotes: string;
  createdAt: string;
}

export interface CertificateRecord {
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

export interface InventoryTxRecord {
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

export interface NotificationRecord {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: 'REQUEST_UPDATE' | 'APPOINTMENT' | 'INVENTORY_ALERT' | 'SYSTEM' | 'APPROVAL';
  isRead: boolean;
  referenceUrl: string;
  createdAt: string;
}

export interface AuditLogRecord {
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

// -----------------------------------------------------------------------------
// Seed Database with Realistic Healthcare Data
// -----------------------------------------------------------------------------
let users: UserRecord[] = [
  {
    id: 1,
    email: 'admin@lifeflow.org',
    passwordHash: 'hashed_password_demo',
    fullName: 'Dr. Sarah Mitchell',
    phoneNumber: '+1-800-555-0199',
    role: 'ADMIN',
    isActive: true,
    createdAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 2,
    email: 'staff.redcross@lifeflow.org',
    passwordHash: 'hashed_password_demo',
    fullName: 'Elena Rostova',
    phoneNumber: '+1-555-014-8822',
    role: 'BLOOD_BANK_STAFF',
    isActive: true,
    createdAt: '2026-01-15T09:30:00Z',
  },
  {
    id: 3,
    email: 'hospital.stjude@lifeflow.org',
    passwordHash: 'hashed_password_demo',
    fullName: 'Dr. Marcus Vance',
    phoneNumber: '+1-555-019-3341',
    role: 'HOSPITAL_STAFF',
    isActive: true,
    createdAt: '2026-02-01T11:00:00Z',
  },
  {
    id: 4,
    email: 'donor.alex@example.org',
    passwordHash: 'hashed_password_demo',
    fullName: 'Alexander Chen',
    phoneNumber: '+1-555-012-7711',
    role: 'DONOR',
    isActive: true,
    createdAt: '2026-03-05T14:15:00Z',
  },
  {
    id: 5,
    email: 'requester.david@example.org',
    passwordHash: 'hashed_password_demo',
    fullName: 'David Miller',
    phoneNumber: '+1-555-017-9933',
    role: 'REQUESTER',
    isActive: true,
    createdAt: '2026-04-12T16:45:00Z',
  },
];

let bloodBanks: BloodBankRecord[] = [
  {
    id: 1,
    name: 'Central Metro Blood Bank & Transfusion Center',
    registrationNumber: 'BB-METRO-2024-001',
    email: 'central.metro@lifeflow.org',
    phone: '+1-555-223-4411',
    address: '742 Healthcare Boulevard',
    city: 'Metro City',
    state: 'CA',
    pincode: '94103',
    isApproved: true,
    operatingHours: '24/7 Transfusion Care',
  },
  {
    id: 2,
    name: 'Red Cross Regional Blood Transfusion Hub',
    registrationNumber: 'BB-RC-2023-088',
    email: 'redcross.regional@lifeflow.org',
    phone: '+1-555-442-8899',
    address: '120 Hope Avenue, Suite 4B',
    city: 'Metro City',
    state: 'CA',
    pincode: '94107',
    isApproved: true,
    operatingHours: 'Mon-Sat 08:00 - 20:00',
  },
  {
    id: 3,
    name: 'Northside Community Blood Repository',
    registrationNumber: 'BB-NCBR-2024-102',
    email: 'northside@lifeflow.org',
    phone: '+1-555-771-3322',
    address: '89 Valley Road',
    city: 'Oakland',
    state: 'CA',
    pincode: '94601',
    isApproved: true,
    operatingHours: '24/7 Emergency Wing',
  },
  {
    id: 4,
    name: 'Bay Area Trauma Blood Foundation',
    registrationNumber: 'BB-BATBF-2025-015',
    email: 'intake@bayareatrauma.org',
    phone: '+1-555-882-9900',
    address: '400 Mission Street',
    city: 'San Francisco',
    state: 'CA',
    pincode: '94105',
    isApproved: false, // Pending verification
    operatingHours: 'Mon-Fri 08:00 - 18:00',
  },
];

let hospitals: HospitalRecord[] = [
  {
    id: 1,
    name: 'St. Jude Memorial Hospital & Trauma Center',
    licenseNumber: 'HOSP-SJM-9921',
    contactPerson: 'Dr. Marcus Vance',
    email: 'trauma@stjude-health.org',
    phone: '+1-555-300-1100',
    address: '500 St. Jude Parkway',
    city: 'Metro City',
    state: 'CA',
    pincode: '94103',
    isApproved: true,
  },
  {
    id: 2,
    name: 'Bayview University Medical Center',
    licenseNumber: 'HOSP-BUMC-8812',
    contactPerson: 'Nurse Supervisor Janet Grey',
    email: 'bloodbank.liaison@bayview.edu',
    phone: '+1-555-400-2200',
    address: '100 Medical Center Drive',
    city: 'Metro City',
    state: 'CA',
    pincode: '94110',
    isApproved: true,
  },
  {
    id: 3,
    name: 'Highland General Childrens Hospital',
    licenseNumber: 'HOSP-HGCH-7744',
    contactPerson: 'Dr. Thomas Wayne',
    email: 'pediatrics.transfusion@highland.org',
    phone: '+1-555-500-3300',
    address: '250 Pediatric Way',
    city: 'Oakland',
    state: 'CA',
    pincode: '94602',
    isApproved: true,
  },
  {
    id: 4,
    name: 'Mercy Heart & Vascular Clinic',
    licenseNumber: 'HOSP-MHVC-2026',
    contactPerson: 'Dr. Evelyn Reed',
    email: 'surgery@mercyheart.org',
    phone: '+1-555-900-4400',
    address: '150 Cardiology Lane',
    city: 'San Francisco',
    state: 'CA',
    pincode: '94118',
    isApproved: false, // Pending
  },
];

let donorProfiles: DonorProfileRecord[] = [
  {
    id: 1,
    userId: 4,
    bloodGroup: 'O-',
    dateOfBirth: '1995-04-12',
    gender: 'MALE',
    address: '34 Pine Needle Lane',
    city: 'Metro City',
    state: 'CA',
    pincode: '94103',
    lastDonationDate: '2026-07-15',
    isAvailable: true,
    medicalDeclaration: 'Verified negative for infectious disease markers. Regular whole blood & platelet donor.',
  },
  {
    id: 2,
    userId: 102,
    bloodGroup: 'A+',
    dateOfBirth: '1992-08-22',
    gender: 'FEMALE',
    address: '88 Cedar Crest Court',
    city: 'Metro City',
    state: 'CA',
    pincode: '94107',
    lastDonationDate: '2026-08-01',
    isAvailable: true,
    medicalDeclaration: 'Healthy, non-smoker, hemoglobin 13.5 g/dL.',
  },
  {
    id: 3,
    userId: 103,
    bloodGroup: 'B+',
    dateOfBirth: '1998-11-04',
    gender: 'MALE',
    address: '12 Sunset Drive',
    city: 'Oakland',
    state: 'CA',
    pincode: '94601',
    lastDonationDate: '2026-09-10',
    isAvailable: true,
    medicalDeclaration: 'Eligible for donation.',
  },
];

let bloodUnits: BloodUnitRecord[] = [
  {
    id: 1,
    unitBarcode: 'BU-2026-O-NEG-001',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    donationId: 1,
    bloodGroup: 'O-',
    componentType: 'PACKED_RBC',
    volumeMl: 450,
    collectionDate: '2026-10-10',
    expiryDate: '2026-11-21',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Cold Storage Vault A-12',
    createdAt: '2026-10-10T10:00:00Z',
  },
  {
    id: 2,
    unitBarcode: 'BU-2026-O-NEG-002',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    donationId: null,
    bloodGroup: 'O-',
    componentType: 'WHOLE_BLOOD',
    volumeMl: 450,
    collectionDate: '2026-10-15',
    expiryDate: '2026-11-19',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Cold Storage Vault A-13',
    createdAt: '2026-10-15T11:00:00Z',
  },
  {
    id: 3,
    unitBarcode: 'BU-2026-A-POS-003',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    donationId: null,
    bloodGroup: 'A+',
    componentType: 'PACKED_RBC',
    volumeMl: 450,
    collectionDate: '2026-10-05',
    expiryDate: '2026-11-16',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Cold Storage Vault B-04',
    createdAt: '2026-10-05T09:00:00Z',
  },
  {
    id: 4,
    unitBarcode: 'BU-2026-A-POS-004',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    donationId: null,
    bloodGroup: 'A+',
    componentType: 'PLATELETS',
    volumeMl: 300,
    collectionDate: '2026-10-26',
    expiryDate: '2026-10-31',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Platelet Agitator 2',
    createdAt: '2026-10-26T12:00:00Z',
  },
  {
    id: 5,
    unitBarcode: 'BU-2026-B-POS-005',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    donationId: null,
    bloodGroup: 'B+',
    componentType: 'FRESH_FROZEN_PLASMA',
    volumeMl: 250,
    collectionDate: '2026-09-01',
    expiryDate: '2027-08-31',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Deep Freezer D-01 (-30C)',
    createdAt: '2026-09-01T14:00:00Z',
  },
  {
    id: 6,
    unitBarcode: 'BU-2026-AB-POS-006',
    bloodBankId: 2,
    bloodBankName: 'Red Cross Regional Blood Transfusion Hub',
    donationId: null,
    bloodGroup: 'AB+',
    componentType: 'WHOLE_BLOOD',
    volumeMl: 450,
    collectionDate: '2026-10-18',
    expiryDate: '2026-11-22',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Cold Storage Vault C-01',
    createdAt: '2026-10-18T10:00:00Z',
  },
  {
    id: 7,
    unitBarcode: 'BU-2026-O-POS-007',
    bloodBankId: 2,
    bloodBankName: 'Red Cross Regional Blood Transfusion Hub',
    donationId: null,
    bloodGroup: 'O+',
    componentType: 'PACKED_RBC',
    volumeMl: 450,
    collectionDate: '2026-10-12',
    expiryDate: '2026-11-23',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Cold Storage Vault C-02',
    createdAt: '2026-10-12T15:00:00Z',
  },
  {
    id: 8,
    unitBarcode: 'BU-2026-O-POS-008',
    bloodBankId: 2,
    bloodBankName: 'Red Cross Regional Blood Transfusion Hub',
    donationId: null,
    bloodGroup: 'O+',
    componentType: 'PLATELETS',
    volumeMl: 300,
    collectionDate: '2026-10-27',
    expiryDate: '2026-11-01',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Platelet Agitator 1',
    createdAt: '2026-10-27T08:00:00Z',
  },
  {
    id: 9,
    unitBarcode: 'BU-2026-B-NEG-009',
    bloodBankId: 3,
    bloodBankName: 'Northside Community Blood Repository',
    donationId: null,
    bloodGroup: 'B-',
    componentType: 'PACKED_RBC',
    volumeMl: 450,
    collectionDate: '2026-10-08',
    expiryDate: '2026-11-19',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Cold Storage Vault N-08',
    createdAt: '2026-10-08T11:00:00Z',
  },
  {
    id: 10,
    unitBarcode: 'BU-2026-A-NEG-010',
    bloodBankId: 3,
    bloodBankName: 'Northside Community Blood Repository',
    donationId: null,
    bloodGroup: 'A-',
    componentType: 'CRYOPRECIPITATE',
    volumeMl: 150,
    collectionDate: '2026-08-15',
    expiryDate: '2027-08-15',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Deep Freezer D-02 (-30C)',
    createdAt: '2026-08-15T13:00:00Z',
  },
  {
    id: 11,
    unitBarcode: 'BU-2026-AB-NEG-011',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    donationId: null,
    bloodGroup: 'AB-',
    componentType: 'PACKED_RBC',
    volumeMl: 450,
    collectionDate: '2026-10-20',
    expiryDate: '2026-12-01',
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    storageLocation: 'Cold Storage Vault A-05',
    createdAt: '2026-10-20T14:00:00Z',
  },
  {
    id: 12,
    unitBarcode: 'BU-2026-O-NEG-012',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    donationId: null,
    bloodGroup: 'O-',
    componentType: 'PACKED_RBC',
    volumeMl: 450,
    collectionDate: '2026-09-01',
    expiryDate: '2026-10-12', // Expired
    status: 'EXPIRED',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    quarantineReason: 'Shelf-life expired on 2026-10-12; moved to quarantine chamber.',
    storageLocation: 'Quarantine Chamber Q-01',
    createdAt: '2026-09-01T10:00:00Z',
  },
];

let bloodRequests: BloodRequestRecord[] = [
  {
    id: 1,
    requestNumber: 'REQ-2026-10291',
    requesterId: 5,
    requesterName: 'David Miller',
    requesterEmail: 'requester.david@example.org',
    hospitalId: 1,
    hospitalName: 'St. Jude Memorial Hospital & Trauma Center',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    patientName: 'Robert Miller',
    patientMrn: 'MRN-78229',
    bloodGroup: 'O-',
    componentType: 'PACKED_RBC',
    unitsRequested: 2,
    unitsAllocated: 0,
    unitsIssued: 0,
    urgencyLevel: 'CRITICAL_EMERGENCY',
    status: 'APPROVED',
    reason: 'Emergency aortic repair surgical protocol. Immediate cross-match matching requested.',
    doctorName: 'Dr. Marcus Vance',
    prescriptionNotes: 'Verified blood typing test attached. Priority 1 triage.',
    reservedUnitIds: [],
    issuedUnitIds: [],
    createdAt: '2026-10-28T04:15:00Z',
    updatedAt: '2026-10-28T05:00:00Z',
  },
  {
    id: 2,
    requestNumber: 'REQ-2026-10292',
    requesterId: 3,
    requesterName: 'Dr. Marcus Vance',
    requesterEmail: 'hospital.stjude@lifeflow.org',
    hospitalId: 2,
    hospitalName: 'Bayview University Medical Center',
    bloodBankId: 2,
    bloodBankName: 'Red Cross Regional Blood Transfusion Hub',
    patientName: 'Emily Stone',
    patientMrn: 'MRN-99120',
    bloodGroup: 'A+',
    componentType: 'PLATELETS',
    unitsRequested: 1,
    unitsAllocated: 1,
    unitsIssued: 1,
    urgencyLevel: 'URGENT',
    status: 'FULFILLED',
    reason: 'Acute thrombocytopenia secondary to chemotherapy.',
    doctorName: 'Nurse Supervisor Janet Grey',
    prescriptionNotes: 'Platelet count < 15,000/uL. Infusion completed successfully.',
    reservedUnitIds: [],
    issuedUnitIds: [4],
    createdAt: '2026-10-27T10:00:00Z',
    updatedAt: '2026-10-27T14:30:00Z',
  },
  {
    id: 3,
    requestNumber: 'REQ-2026-10293',
    requesterId: 5,
    requesterName: 'David Miller',
    requesterEmail: 'requester.david@example.org',
    hospitalId: 3,
    hospitalName: 'Highland General Childrens Hospital',
    bloodBankId: 3,
    bloodBankName: 'Northside Community Blood Repository',
    patientName: 'Sophia Lin',
    patientMrn: 'MRN-44219',
    bloodGroup: 'B+',
    componentType: 'FRESH_FROZEN_PLASMA',
    unitsRequested: 1,
    unitsAllocated: 0,
    unitsIssued: 0,
    urgencyLevel: 'ROUTINE',
    status: 'PENDING',
    reason: 'Scheduled elective cardiac bypass surgery.',
    doctorName: 'Dr. Thomas Wayne',
    prescriptionNotes: 'Coagulation panel verified.',
    reservedUnitIds: [],
    issuedUnitIds: [],
    createdAt: '2026-10-28T06:00:00Z',
    updatedAt: '2026-10-28T06:00:00Z',
  },
];

let donations: DonationRecord[] = [
  {
    id: 1,
    donorId: 1,
    donorName: 'Alexander Chen',
    bloodGroup: 'O-',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    appointmentDate: '2026-07-15',
    appointmentTime: '10:30 AM',
    status: 'COMPLETED',
    unitsDonated: 1,
    hemoglobinLevel: 14.8,
    bloodPressure: '118/76',
    screeningNotes: 'Normal vitals. 450ml whole blood collected. Certified safe.',
    createdAt: '2026-07-15T11:00:00Z',
  },
  {
    id: 2,
    donorId: 1,
    donorName: 'Alexander Chen',
    bloodGroup: 'O-',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    appointmentDate: '2026-11-05',
    appointmentTime: '09:00 AM',
    status: 'SCHEDULED',
    unitsDonated: 0,
    hemoglobinLevel: null,
    bloodPressure: null,
    screeningNotes: 'Voluntary whole blood donation appointment.',
    createdAt: '2026-10-25T14:20:00Z',
  },
];

let certificates: CertificateRecord[] = [
  {
    id: 1,
    certificateNumber: 'CERT-2026-LF-001092',
    donationId: 1,
    donorId: 1,
    donorName: 'Alexander Chen',
    donorBloodGroup: 'O-',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    bloodBankCity: 'Metro City',
    bloodBankState: 'CA',
    donationDate: '2026-07-15',
    issueDate: '2026-07-15',
    verificationCode: 'VRF-LF-2026-78401A',
    verifiedByStaffName: 'Elena Rostova (Lab Technologist)',
    notes: 'Voluntary whole blood donation verified by clinical laboratory team',
    unitsDonated: 1,
    createdAt: '2026-07-15T11:30:00Z',
  },
];

let inventoryTransactions: InventoryTxRecord[] = [
  {
    id: 1,
    bloodUnitId: 1,
    unitBarcode: 'BU-2026-O-NEG-001',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    transactionType: 'INWARD_DONATION',
    quantity: 1,
    previousStatus: 'NEW',
    newStatus: 'AVAILABLE',
    referenceType: 'DONATION',
    referenceId: 'DON-001',
    remarks: 'Voluntary donation inward. 5-point pathogen screening cleared.',
    performedBy: 'Elena Rostova (Lab Tech)',
    createdAt: '2026-10-10T10:15:00Z',
  },
  {
    id: 2,
    bloodUnitId: 4,
    unitBarcode: 'BU-2026-A-POS-004',
    bloodBankId: 2,
    bloodBankName: 'Red Cross Regional Blood Transfusion Hub',
    transactionType: 'ISSUED',
    quantity: 1,
    previousStatus: 'RESERVED',
    newStatus: 'ISSUED',
    referenceType: 'BLOOD_REQUEST',
    referenceId: 'REQ-2026-10292',
    remarks: 'Crossmatch verified. Dispatched to Bayview University Medical Center.',
    performedBy: 'Elena Rostova (Lab Tech)',
    createdAt: '2026-10-27T14:30:00Z',
  },
  {
    id: 3,
    bloodUnitId: 12,
    unitBarcode: 'BU-2026-O-NEG-012',
    bloodBankId: 1,
    bloodBankName: 'Central Metro Blood Bank & Transfusion Center',
    transactionType: 'EXPIRED_MARKED',
    quantity: 1,
    previousStatus: 'AVAILABLE',
    newStatus: 'EXPIRED',
    referenceType: 'SYSTEM_AUDIT',
    referenceId: 'AUD-AUTO-99',
    remarks: 'Unit passed maximum 42-day shelf-life on Oct 12, 2026. Moved to quarantine chamber.',
    performedBy: 'System Cron',
    createdAt: '2026-10-13T00:01:00Z',
  },
];

let notifications: NotificationRecord[] = [
  {
    id: 1,
    userId: 5,
    title: 'Blood Request Approved',
    message: 'Your emergency blood request REQ-2026-10291 has been clinically reviewed and approved by Central Metro Blood Bank.',
    type: 'REQUEST_UPDATE',
    isRead: false,
    referenceUrl: '/requests/1',
    createdAt: '2026-10-28T05:00:00Z',
  },
  {
    id: 2,
    userId: 4,
    title: 'Upcoming Donation Appointment',
    message: 'Reminder: You have a scheduled donation at Central Metro Blood Bank on Nov 05, 2026 at 09:00 AM.',
    type: 'APPOINTMENT',
    isRead: false,
    referenceUrl: '/donor/appointments',
    createdAt: '2026-10-25T14:20:00Z',
  },
  {
    id: 3,
    userId: 2,
    title: 'Low Stock Alert: O- Negative',
    message: 'O- Negative inventory currently below minimum safety threshold (2 units available). Priority donor outreach recommended.',
    type: 'INVENTORY_ALERT',
    isRead: false,
    referenceUrl: '/staff/inventory',
    createdAt: '2026-10-28T04:00:00Z',
  },
];

let auditLogs: AuditLogRecord[] = [
  {
    id: 1,
    userId: 1,
    userEmail: 'admin@lifeflow.org',
    role: 'ADMIN',
    action: 'SYSTEM_BOOTSTRAP',
    entityName: 'SYSTEM',
    entityId: 'ROOT',
    clientIp: '127.0.0.1',
    details: 'Initial system bootstrap and facility certification verification.',
    createdAt: '2026-10-28T00:00:00Z',
  },
  {
    id: 2,
    userId: 2,
    userEmail: 'staff.redcross@lifeflow.org',
    role: 'BLOOD_BANK_STAFF',
    action: 'INVENTORY_SCREENING',
    entityName: 'BloodUnit',
    entityId: 'BU-2026-O-NEG-001',
    clientIp: '192.168.1.105',
    details: 'Validated negative lab panel: HIV 1/2, HBsAg, HCV, VDRL Syphilis, Malaria smear.',
    createdAt: '2026-10-28T01:15:00Z',
  },
  {
    id: 3,
    userId: 5,
    userEmail: 'requester.david@example.org',
    role: 'REQUESTER',
    action: 'REQUEST_SUBMISSION',
    entityName: 'BloodRequest',
    entityId: 'REQ-2026-10291',
    clientIp: '172.56.21.90',
    details: 'Emergency blood request created for patient Robert Miller (2 units O- PRBC).',
    createdAt: '2026-10-28T04:15:00Z',
  },
];

// Helper to log audit events
function logAudit(
  user: { id?: number; email?: string; role?: string } | null,
  action: string,
  entityName: string,
  entityId: string,
  details: string,
  ip = '127.0.0.1'
) {
  const newLog: AuditLogRecord = {
    id: auditLogs.length + 1,
    userId: user?.id || null,
    userEmail: user?.email || 'anonymous',
    role: user?.role || 'SYSTEM',
    action,
    entityName,
    entityId,
    clientIp: ip,
    details,
    createdAt: new Date().toISOString(),
  };
  auditLogs.unshift(newLog);
}

// -----------------------------------------------------------------------------
// Authentication Endpoints
// -----------------------------------------------------------------------------
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({
      timestamp: new Date().toISOString(),
      status: 400,
      error: 'Bad Request',
      message: 'Both email and password are required for login.',
    });
  }

  const user = users.find((u) => u.email.toLowerCase() === (email || '').toLowerCase().trim());

  if (!user || !user.isActive) {
    return res.status(401).json({
      timestamp: new Date().toISOString(),
      status: 401,
      error: 'Unauthorized',
      message: 'Invalid credentials or inactive user account.',
    });
  }

  // Password verification: accept demo passwords or hashed user password
  const isValidPassword = password === 'Password@123' ||
                          password === 'Admin@12345' ||
                          password === 'Staff@12345' ||
                          user.passwordHash === 'hashed_' + password;

  if (!isValidPassword) {
    return res.status(401).json({
      timestamp: new Date().toISOString(),
      status: 401,
      error: 'Unauthorized',
      message: 'Invalid email or password combination.',
    });
  }

  const token = `jwt_mock_${user.id}_${user.role}_${Date.now()}`;

  logAudit(user, 'USER_LOGIN', 'User', String(user.id), `Successful authentication as ${user.role}`);

  return res.json({
    token,
    type: 'Bearer',
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phoneNumber: user.phoneNumber,
    role: user.role,
  });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { email, password, fullName, phoneNumber, role, bloodGroup, city, state, pincode, address, dateOfBirth, gender } = req.body;

  if (!email || !fullName || !role || !password) {
    return res.status(400).json({ message: 'Missing required registration fields (email, password, fullName, role).' });
  }

  if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return res.status(400).json({ message: 'An account with this email already exists.' });
  }

  // Security rule: Only DONOR and REQUESTER can be created via public registration
  if (role === 'ADMIN' || role === 'HOSPITAL_STAFF' || role === 'BLOOD_BANK_STAFF') {
    return res.status(403).json({
      message: 'Registration for staff and administrator roles requires institutional approval.',
    });
  }

  const assignedRole = (role === 'DONOR' || role === 'REQUESTER') ? role : 'DONOR';

  const newUser: UserRecord = {
    id: users.length + 1,
    email: email.trim(),
    passwordHash: 'hashed_' + password,
    fullName: fullName.trim(),
    phoneNumber: phoneNumber ? phoneNumber.trim() : '+1-555-0100',
    role: assignedRole,
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);

  // If registering as donor, create donor profile
  if (assignedRole === 'DONOR') {
    const newProfile: DonorProfileRecord = {
      id: donorProfiles.length + 1,
      userId: newUser.id,
      bloodGroup: bloodGroup || 'O+',
      dateOfBirth: dateOfBirth || '2000-01-01',
      gender: gender || 'MALE',
      address: address ? address.trim() : '',
      city: city ? city.trim() : '',
      state: state ? state.trim() : '',
      pincode: pincode ? pincode.trim() : '',
      lastDonationDate: null,
      isAvailable: true,
      medicalDeclaration: 'Self-declared healthy at registration.',
    };
    donorProfiles.push(newProfile);
  }

  logAudit(newUser, 'USER_REGISTERED', 'User', String(newUser.id), `New account registered as ${assignedRole}`);

  const token = `jwt_mock_${newUser.id}_${newUser.role}_${Date.now()}`;
  return res.status(201).json({
    token,
    type: 'Bearer',
    id: newUser.id,
    email: newUser.email,
    fullName: newUser.fullName,
    phoneNumber: newUser.phoneNumber,
    role: newUser.role,
  });
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  // Extract user id from token
  const token = authHeader.replace('Bearer ', '');
  const parts = token.split('_');
  const userId = parseInt(parts[2], 10);
  const user = users.find((u) => u.id === userId);

  if (!user || !user.isActive) {
    return res.status(401).json({ message: 'Unauthorized or session expired' });
  }

  return res.json({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phoneNumber: user.phoneNumber,
    role: user.role,
    isActive: user.isActive,
  });
});

// -----------------------------------------------------------------------------
// Blood Bank & Hospital Catalog Endpoints
// -----------------------------------------------------------------------------
app.get('/api/blood-banks', (req: Request, res: Response) => {
  const { city, approvedOnly } = req.query;
  let result = [...bloodBanks];
  if (approvedOnly !== 'false') {
    result = result.filter((b) => b.isApproved);
  }
  if (city) {
    result = result.filter((b) => b.city.toLowerCase().includes(String(city).toLowerCase()));
  }
  return res.json(result);
});

app.post('/api/blood-banks', (req: Request, res: Response) => {
  const { name, registrationNumber, email, phone, address, city, state, pincode, operatingHours } = req.body;
  const newBank: BloodBankRecord = {
    id: bloodBanks.length + 1,
    name,
    registrationNumber,
    email,
    phone,
    address,
    city,
    state,
    pincode,
    isApproved: false, // Requires admin approval
    operatingHours: operatingHours || '24/7 Transfusion Care',
  };
  bloodBanks.push(newBank);
  logAudit(null, 'BLOOD_BANK_REGISTERED', 'BloodBank', String(newBank.id), `Pending verification: ${name}`);
  return res.status(201).json(newBank);
});

app.patch('/api/blood-banks/:id/verify', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const bank = bloodBanks.find((b) => b.id === id);
  if (!bank) return res.status(404).json({ message: 'Blood bank not found' });
  bank.isApproved = req.body.isApproved !== undefined ? req.body.isApproved : true;
  logAudit(null, 'BLOOD_BANK_VERIFIED', 'BloodBank', String(id), `Approval toggled to ${bank.isApproved}`);
  return res.json(bank);
});

app.get('/api/hospitals', (req: Request, res: Response) => {
  const { city, approvedOnly } = req.query;
  let result = [...hospitals];
  if (approvedOnly !== 'false') {
    result = result.filter((h) => h.isApproved);
  }
  if (city) {
    result = result.filter((h) => h.city.toLowerCase().includes(String(city).toLowerCase()));
  }
  return res.json(result);
});

app.post('/api/hospitals', (req: Request, res: Response) => {
  const { name, licenseNumber, contactPerson, email, phone, address, city, state, pincode } = req.body;
  const newHosp: HospitalRecord = {
    id: hospitals.length + 1,
    name,
    licenseNumber,
    contactPerson,
    email,
    phone,
    address,
    city,
    state,
    pincode,
    isApproved: false,
  };
  hospitals.push(newHosp);
  logAudit(null, 'HOSPITAL_REGISTERED', 'Hospital', String(newHosp.id), `Pending verification: ${name}`);
  return res.status(201).json(newHosp);
});

app.patch('/api/hospitals/:id/verify', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const hosp = hospitals.find((h) => h.id === id);
  if (!hosp) return res.status(404).json({ message: 'Hospital not found' });
  hosp.isApproved = req.body.isApproved !== undefined ? req.body.isApproved : true;
  logAudit(null, 'HOSPITAL_VERIFIED', 'Hospital', String(id), `Approval toggled to ${hosp.isApproved}`);
  return res.json(hosp);
});

// -----------------------------------------------------------------------------
// Live Inventory & Search Endpoints
// -----------------------------------------------------------------------------
app.get('/api/inventory/availability', (req: Request, res: Response) => {
  const { bloodGroup, componentType, city, bloodBankId } = req.query;
  const today = new Date().toISOString().slice(0, 10);

  // Return strictly AVAILABLE, screened safe, non-expired units
  let availableUnits = bloodUnits.filter((u) => {
    if (u.status !== 'AVAILABLE') return false;
    if (u.expiryDate < today) return false;
    if (!u.hivTested || !u.hbvTested || !u.hcvTested || !u.syphilisTested || !u.malariaTested) return false;
    if (bloodGroup && u.bloodGroup.toUpperCase() !== String(bloodGroup).toUpperCase()) return false;
    if (componentType && u.componentType !== componentType) return false;
    if (bloodBankId && u.bloodBankId !== parseInt(String(bloodBankId), 10)) return false;
    return true;
  });

  if (city) {
    const bankIdsInCity = bloodBanks
      .filter((b) => b.city.toLowerCase().includes(String(city).toLowerCase()))
      .map((b) => b.id);
    availableUnits = availableUnits.filter((u) => bankIdsInCity.includes(u.bloodBankId));
  }

  // Aggregate count by blood group & component for matrix display
  const matrix: Record<string, Record<string, number>> = {};
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const components = ['WHOLE_BLOOD', 'PACKED_RBC', 'PLATELETS', 'FRESH_FROZEN_PLASMA', 'CRYOPRECIPITATE'];

  for (const bg of bloodGroups) {
    matrix[bg] = {};
    for (const comp of components) {
      matrix[bg][comp] = 0;
    }
  }

  for (const unit of availableUnits) {
    if (matrix[unit.bloodGroup] && matrix[unit.bloodGroup][unit.componentType] !== undefined) {
      matrix[unit.bloodGroup][unit.componentType] += 1;
    }
  }

  return res.json({
    totalAvailable: availableUnits.length,
    lastUpdated: new Date().toISOString(),
    clinicalDisclaimer: 'All search availability is preliminary and must be clinically confirmed with the blood bank before transfusion release.',
    units: availableUnits,
    matrix,
  });
});

app.get('/api/inventory', (req: Request, res: Response) => {
  const { status, bloodGroup, bloodBankId } = req.query;
  let list = [...bloodUnits];
  if (status) {
    list = list.filter((u) => u.status === status);
  }
  if (bloodGroup) {
    list = list.filter((u) => u.bloodGroup.toUpperCase() === String(bloodGroup).toUpperCase());
  }
  if (bloodBankId) {
    list = list.filter((u) => u.bloodBankId === parseInt(String(bloodBankId), 10));
  }
  return res.json(
    list.map((u) => {
      const isDemo = Boolean(u.isDemo || (u.unitBarcode && u.unitBarcode.startsWith('DEMO-')));
      return {
        ...u,
        isDemo,
        screenedSafe: isDemo ? false : (u.screenedSafe ?? (u.hivTested && u.hbvTested && u.hcvTested && u.syphilisTested && u.malariaTested)),
      };
    })
  );
});

app.post('/api/inventory/units', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user || (user.role !== 'BLOOD_BANK_STAFF' && user.role !== 'ADMIN')) {
    return res.status(403).json({ message: 'Only authorized blood bank staff or administrators can inward blood units.' });
  }

  const {
    unitBarcode,
    bloodBankId,
    bloodGroup,
    componentType,
    volumeMl,
    collectionDate,
    storageLocation,
    quarantineReason,
    isDemo,
    hivTested,
    hbvTested,
    hcvTested,
    syphilisTested,
    malariaTested,
  } = req.body;

  const isDemoMode = Boolean(isDemo || (unitBarcode && String(unitBarcode).trim().toUpperCase().startsWith('DEMO-')));

  const validGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const bg = bloodGroup ? String(bloodGroup).trim().toUpperCase() : '';
  if (!validGroups.includes(bg)) {
    return res.status(400).json({
      message: `Invalid blood group '${bloodGroup}'. Supported groups: A+, A-, B+, B-, AB+, AB-, O+, O-`,
    });
  }

  if (!componentType) {
    return res.status(400).json({ message: 'Blood component type is mandatory.' });
  }

  const loc = storageLocation ? String(storageLocation).trim() : '';
  if (!loc) {
    return res.status(400).json({ message: 'Storage location vault is mandatory.' });
  }

  const bank = bloodBanks.find((b) => b.id === parseInt(bloodBankId, 10)) || bloodBanks[0];

  // Barcode handling: generate unique barcode on server if omitted, or validate uniqueness
  let barcode = unitBarcode ? String(unitBarcode).trim() : '';
  if (barcode) {
    if (isDemoMode && !barcode.toUpperCase().startsWith('DEMO-')) {
      barcode = 'DEMO-' + barcode;
    }
    if (bloodUnits.some((u) => u.unitBarcode.toUpperCase() === barcode.toUpperCase())) {
      return res.status(409).json({
        message: `A blood unit with barcode '${barcode}' already exists in inventory.`,
      });
    }
  } else {
    const cleanBg = bg.replace('+', 'POS').replace('-', 'NEG');
    const compCode =
      componentType === 'PACKED_RBC'
        ? 'PRBC'
        : componentType === 'WHOLE_BLOOD'
        ? 'WB'
        : componentType === 'PLATELETS'
        ? 'PLT'
        : componentType === 'FRESH_FROZEN_PLASMA'
        ? 'FFP'
        : 'CRYO';
    const prefix = isDemoMode ? 'DEMO-SYNTH' : 'BU';
    let generated = '';
    do {
      const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
      generated = `${prefix}-${new Date().getFullYear()}-${cleanBg}-${compCode}-${suffix}`;
    } while (bloodUnits.some((u) => u.unitBarcode === generated));
    barcode = generated;
  }

  // Calculate medical expiry based on component shelf-life
  const colDate = new Date(collectionDate || new Date());
  let daysToAdd = 35;
  if (componentType === 'PACKED_RBC') daysToAdd = 42;
  else if (componentType === 'PLATELETS') daysToAdd = 5;
  else if (componentType === 'FRESH_FROZEN_PLASMA') daysToAdd = 365;
  else if (componentType === 'CRYOPRECIPITATE') daysToAdd = 365;

  const expDate = new Date(colDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  let isHiv = hivTested === true;
  let isHbv = hbvTested === true;
  let isHcv = hcvTested === true;
  let isSyphilis = syphilisTested === true;
  let isMalaria = malariaTested === true;

  if (isDemoMode) {
    isHiv = false;
    isHbv = false;
    isHcv = false;
    isSyphilis = false;
    isMalaria = false;
  }

  const screenedSafe = !isDemoMode && (isHiv && isHbv && isHcv && isSyphilis && isMalaria);
  const initialStatus: BloodUnitRecord['status'] = screenedSafe ? 'AVAILABLE' : 'QUARANTINED';
  const initialQReason = initialStatus === 'QUARANTINED'
    ? (isDemoMode
        ? 'Academic Demonstration: Synthetic test unit pending pathogen laboratory assays'
        : (quarantineReason || 'Pending complete 5-point pathogen laboratory screening'))
    : null;

  const newUnit: BloodUnitRecord = {
    id: bloodUnits.length + 1,
    unitBarcode: barcode,
    bloodBankId: bank.id,
    bloodBankName: bank.name,
    donationId: null,
    bloodGroup: bg,
    componentType: componentType || 'PACKED_RBC',
    volumeMl: volumeMl ? parseInt(volumeMl, 10) : 450,
    collectionDate: colDate.toISOString().slice(0, 10),
    expiryDate: expDate,
    status: initialStatus,
    quarantineReason: initialQReason,
    isDemo: isDemoMode,
    hivTested: isHiv,
    hbvTested: isHbv,
    hcvTested: isHcv,
    syphilisTested: isSyphilis,
    malariaTested: isMalaria,
    screenedSafe: screenedSafe,
    storageLocation: loc,
    createdAt: new Date().toISOString(),
  };

  bloodUnits.push(newUnit);

  // Record immutable transaction
  const tx: InventoryTxRecord = {
    id: inventoryTransactions.length + 1,
    bloodUnitId: newUnit.id,
    unitBarcode: newUnit.unitBarcode,
    bloodBankId: bank.id,
    bloodBankName: bank.name,
    transactionType: 'INWARD_DONATION',
    quantity: 1,
    previousStatus: 'NEW',
    newStatus: initialStatus,
    referenceType: 'MANUAL_ENTRY',
    referenceId: barcode,
    remarks: `Inward registered blood unit. Screening: ${screenedSafe ? 'CLEARED_FOR_RELEASE' : 'QUARANTINED_PENDING_SCREENING'}. Shelf-life: ${daysToAdd}d.`,
    performedBy: user.fullName || 'Blood Bank Staff',
    createdAt: new Date().toISOString(),
  };
  inventoryTransactions.unshift(tx);

  logAudit(
    user,
    'INVENTORY_INWARD',
    'BloodUnit',
    barcode,
    `New blood unit registered for ${bank.name}. Initial Status: ${initialStatus}`
  );

  return res.status(201).json(newUnit);
});

app.patch('/api/inventory/units/:id/status', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user || (user.role !== 'BLOOD_BANK_STAFF' && user.role !== 'ADMIN')) {
    return res.status(403).json({ message: 'Only authorized blood bank staff or administrators can update unit status.' });
  }

  const id = parseInt(req.params.id, 10);
  const { status, remarks, quarantineReason, hivTested, hbvTested, hcvTested, syphilisTested, malariaTested } = req.body;
  const unit = bloodUnits.find((u) => u.id === id);
  if (!unit) return res.status(404).json({ message: 'Blood unit not found with id: ' + id });

  // Terminal state guards
  if (unit.status === 'DISCARDED') {
    return res.status(400).json({ message: `Cannot modify blood unit #${id}: Unit has already been permanently DISCARDED.` });
  }
  if (unit.status === 'ISSUED') {
    return res.status(400).json({ message: `Cannot modify blood unit #${id}: Unit has already been ISSUED and transfused.` });
  }

  // Apply updated assays if provided
  if (typeof hivTested === 'boolean') unit.hivTested = hivTested;
  if (typeof hbvTested === 'boolean') unit.hbvTested = hbvTested;
  if (typeof hcvTested === 'boolean') unit.hcvTested = hcvTested;
  if (typeof syphilisTested === 'boolean') unit.syphilisTested = syphilisTested;
  if (typeof malariaTested === 'boolean') unit.malariaTested = malariaTested;
  unit.screenedSafe = unit.hivTested && unit.hbvTested && unit.hcvTested && unit.syphilisTested && unit.malariaTested;

  if (status === 'AVAILABLE') {
    const isDemo = Boolean(unit.isDemo || (unit.unitBarcode && unit.unitBarcode.startsWith('DEMO-')));
    if (isDemo) {
      return res.status(400).json({
        message: `Regulatory & academic violation: Synthetic demo blood units are strictly isolated for demonstration and cannot be released into clinical transfusion inventory.`,
      });
    }
    const allScreenedSafe = unit.hivTested && unit.hbvTested && unit.hcvTested && unit.syphilisTested && unit.malariaTested;
    if (!allScreenedSafe) {
      return res.status(400).json({
        message: `Cannot release unit '${unit.unitBarcode}' to available stock: Full 5-point pathogen screening clearance is mandatory (HIV, HBV, HCV, Syphilis, and Malaria must all be verified negative).`,
      });
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(unit.expiryDate);
    expDate.setHours(0, 0, 0, 0);
    if (expDate < today) {
      return res.status(400).json({
        message: `Cannot release unit '${unit.unitBarcode}' to available stock: Blood unit has expired on ${unit.expiryDate}.`,
      });
    }
    unit.quarantineReason = null;
  } else if (status === 'QUARANTINED') {
    unit.quarantineReason = quarantineReason || remarks || 'Quarantined by laboratory staff for safety/quality hold';
  } else if (status === 'DISCARDED') {
    unit.quarantineReason = 'Permanently discarded: ' + (remarks || quarantineReason || 'Biohazard/Clinical discard');
  }

  const prev = unit.status;
  unit.status = status;

  const tx: InventoryTxRecord = {
    id: inventoryTransactions.length + 1,
    bloodUnitId: unit.id,
    unitBarcode: unit.unitBarcode,
    bloodBankId: unit.bloodBankId,
    bloodBankName: unit.bloodBankName,
    transactionType: status === 'DISCARDED' ? 'DISCARDED' : status === 'EXPIRED' ? 'EXPIRED_MARKED' : 'UNRESERVED',
    quantity: 1,
    previousStatus: prev,
    newStatus: status,
    referenceType: 'MANUAL_UPDATE',
    referenceId: unit.unitBarcode,
    remarks: remarks || `Status manually changed from ${prev} to ${status}`,
    performedBy: user.fullName || 'Authorized Staff',
    createdAt: new Date().toISOString(),
  };
  inventoryTransactions.unshift(tx);

  logAudit(user, 'UNIT_STATUS_TRANSITION', 'BloodUnit', unit.unitBarcode, `Status changed from ${prev} to ${status}`);

  return res.json(unit);
});

app.get('/api/inventory/transactions', (req: Request, res: Response) => {
  return res.json(inventoryTransactions);
});

// -----------------------------------------------------------------------------
// Blood Requests & Atomic Reservation / Issuance
// -----------------------------------------------------------------------------
app.get('/api/requests', (req: Request, res: Response) => {
  const { status, requesterId, hospitalId, bloodBankId } = req.query;
  let list = [...bloodRequests];
  if (status) list = list.filter((r) => r.status === status);
  if (requesterId) list = list.filter((r) => r.requesterId === parseInt(String(requesterId), 10));
  if (hospitalId) list = list.filter((r) => r.hospitalId === parseInt(String(hospitalId), 10));
  if (bloodBankId) list = list.filter((r) => r.bloodBankId === parseInt(String(bloodBankId), 10));
  return res.json(list);
});

app.get('/api/requests/my', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  let userId = 5; // Default demo requester
  if (authHeader) {
    const parts = authHeader.replace('Bearer ', '').split('_');
    userId = parseInt(parts[2], 10) || 5;
  }
  const myRequests = bloodRequests.filter((r) => r.requesterId === userId);
  return res.json(myRequests);
});

app.get('/api/requests/:id', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const reqItem = bloodRequests.find((r) => r.id === id);
  if (!reqItem) return res.status(404).json({ message: 'Blood request not found' });
  return res.json(reqItem);
});

app.post('/api/requests', (req: Request, res: Response) => {
  const { patientName, patientMrn, bloodGroup, componentType, unitsRequested, urgencyLevel, reason, hospitalId, bloodBankId, doctorName, prescriptionNotes } = req.body;

  if (!patientName || !bloodGroup || !componentType || !unitsRequested || !reason) {
    return res.status(400).json({ message: 'Missing mandatory blood requisition fields.' });
  }

  const hosp = hospitals.find((h) => h.id === parseInt(hospitalId, 10)) || hospitals[0];
  const bank = bloodBanks.find((b) => b.id === parseInt(bloodBankId, 10)) || bloodBanks[0];

  const authHeader = req.headers.authorization;
  let user = users.find((u) => u.id === 5) || users[0];
  if (authHeader) {
    const parts = authHeader.replace('Bearer ', '').split('_');
    const uId = parseInt(parts[2], 10);
    const found = users.find((u) => u.id === uId);
    if (found) user = found;
  }

  const reqNumber = `REQ-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

  const newRequest: BloodRequestRecord = {
    id: bloodRequests.length + 1,
    requestNumber: reqNumber,
    requesterId: user.id,
    requesterName: user.fullName,
    requesterEmail: user.email,
    hospitalId: hosp.id,
    hospitalName: hosp.name,
    bloodBankId: bank.id,
    bloodBankName: bank.name,
    patientName,
    patientMrn: patientMrn || `MRN-${Math.floor(10000 + Math.random() * 90000)}`,
    bloodGroup,
    componentType,
    unitsRequested: parseInt(unitsRequested, 10),
    unitsAllocated: 0,
    unitsIssued: 0,
    urgencyLevel: urgencyLevel || 'ROUTINE',
    status: 'PENDING',
    reason,
    doctorName: doctorName || 'Attending Physician',
    prescriptionNotes: prescriptionNotes || 'Clinical requisitions verified by treating doctor.',
    reservedUnitIds: [],
    issuedUnitIds: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  bloodRequests.unshift(newRequest);

  // Send in-app notification to requester
  const notif: NotificationRecord = {
    id: notifications.length + 1,
    userId: user.id,
    title: 'Blood Request Submitted',
    message: `Your request ${reqNumber} for ${unitsRequested} unit(s) of ${bloodGroup} ${componentType} is submitted and pending review.`,
    type: 'REQUEST_UPDATE',
    isRead: false,
    referenceUrl: `/requests/${newRequest.id}`,
    createdAt: new Date().toISOString(),
  };
  notifications.unshift(notif);

  logAudit(user, 'BLOOD_REQUEST_CREATED', 'BloodRequest', reqNumber, `Patient: ${patientName}, Urgency: ${urgencyLevel}`);

  return res.status(201).json(newRequest);
});

app.patch('/api/requests/:id/status', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const { status, notes } = req.body;
  const bloodReq = bloodRequests.find((r) => r.id === id);
  if (!bloodReq) return res.status(404).json({ message: 'Request not found' });

  // Strict state machine validation
  if (bloodReq.status === 'FULFILLED') {
    return res.status(400).json({ message: 'Cannot change status of an already fulfilled request.' });
  }
  if (bloodReq.status === 'REJECTED') {
    return res.status(400).json({ message: 'Cannot modify a rejected request.' });
  }
  if (bloodReq.status === 'CANCELLED') {
    return res.status(400).json({ message: 'Cannot modify a cancelled request.' });
  }

  // FULFILLED and PARTIALLY_FULFILLED can only occur via the issue workflow
  if (status === 'FULFILLED' || status === 'PARTIALLY_FULFILLED') {
    return res.status(400).json({
      message: 'Requests can only be marked ' + status + ' by formally issuing reserved blood units.',
    });
  }

  // If cancelling, release any active reservations back to AVAILABLE
  if (status === 'CANCELLED') {
    for (const uId of bloodReq.reservedUnitIds) {
      const u = bloodUnits.find((unit) => unit.id === uId);
      if (u && u.status === 'RESERVED') {
        u.status = 'AVAILABLE';
        inventoryTransactions.unshift({
          id: inventoryTransactions.length + 1,
          bloodUnitId: u.id,
          unitBarcode: u.unitBarcode,
          bloodBankId: u.bloodBankId,
          bloodBankName: u.bloodBankName,
          transactionType: 'INWARD_DONATION',
          quantity: 1,
          previousStatus: 'RESERVED',
          newStatus: 'AVAILABLE',
          referenceType: 'RESERVATION_CANCELLED',
          referenceId: bloodReq.requestNumber,
          remarks: 'Released reserved unit back to available stock due to request cancellation.',
          performedBy: 'System',
          createdAt: new Date().toISOString(),
        });
      }
    }
    bloodReq.reservedUnitIds = [];
    bloodReq.unitsAllocated = bloodReq.unitsIssued;
  }

  const prev = bloodReq.status;
  bloodReq.status = status;
  bloodReq.updatedAt = new Date().toISOString();

  // Notify requester
  notifications.unshift({
    id: notifications.length + 1,
    userId: bloodReq.requesterId,
    title: `Request Status: ${status}`,
    message: `Request ${bloodReq.requestNumber} status has transitioned from ${prev} to ${status}. ${notes || ''}`,
    type: 'REQUEST_UPDATE',
    isRead: false,
    referenceUrl: `/requests/${bloodReq.id}`,
    createdAt: new Date().toISOString(),
  });

  logAudit(null, 'REQUEST_STATUS_UPDATED', 'BloodRequest', bloodReq.requestNumber, `Status: ${prev} -> ${status}`);

  return res.json(bloodReq);
});

// Atomic Stock Reservation Endpoint
app.post('/api/requests/:id/reservations', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const { bloodUnitIds } = req.body;
  const bloodReq = bloodRequests.find((r) => r.id === id);
  if (!bloodReq) return res.status(404).json({ message: 'Request not found' });

  if (!Array.isArray(bloodUnitIds) || bloodUnitIds.length === 0) {
    return res.status(400).json({ message: 'At least one blood unit ID is required for reservation.' });
  }

  // Atomic check: ensure every requested unit is AVAILABLE and not expired
  const unitsToReserve: BloodUnitRecord[] = [];
  const today = new Date().toISOString().slice(0, 10);

  for (const uId of bloodUnitIds) {
    const unit = bloodUnits.find((u) => u.id === uId);
    if (!unit) {
      return res.status(404).json({ message: `Blood unit ID ${uId} not found` });
    }
    if (unit.status !== 'AVAILABLE') {
      return res.status(409).json({ message: `Unit ${unit.unitBarcode} is already ${unit.status} and cannot be reserved.` });
    }
    if (unit.expiryDate < today) {
      return res.status(409).json({ message: `Unit ${unit.unitBarcode} has expired on ${unit.expiryDate}.` });
    }
    unitsToReserve.push(unit);
  }

  // Lock and reserve units
  for (const unit of unitsToReserve) {
    unit.status = 'RESERVED';
    if (!bloodReq.reservedUnitIds.includes(unit.id)) {
      bloodReq.reservedUnitIds.push(unit.id);
    }

    // Transaction audit
    inventoryTransactions.unshift({
      id: inventoryTransactions.length + 1,
      bloodUnitId: unit.id,
      unitBarcode: unit.unitBarcode,
      bloodBankId: unit.bloodBankId,
      bloodBankName: unit.bloodBankName,
      transactionType: 'RESERVED',
      quantity: 1,
      previousStatus: 'AVAILABLE',
      newStatus: 'RESERVED',
      referenceType: 'BLOOD_REQUEST',
      referenceId: bloodReq.requestNumber,
      remarks: `Reserved for Request #${bloodReq.requestNumber}`,
      performedBy: 'Blood Bank Technologist',
      createdAt: new Date().toISOString(),
    });
  }

  bloodReq.unitsAllocated = bloodReq.reservedUnitIds.length;
  if (bloodReq.status === 'PENDING') {
    bloodReq.status = 'APPROVED';
  }
  bloodReq.updatedAt = new Date().toISOString();

  logAudit(null, 'UNITS_RESERVED', 'BloodRequest', bloodReq.requestNumber, `Reserved ${unitsToReserve.length} unit(s)`);

  return res.json({
    message: `Successfully reserved ${unitsToReserve.length} unit(s).`,
    request: bloodReq,
    reservedUnits: unitsToReserve,
  });
});

// Formal Blood Unit Issuance Endpoint
app.post('/api/requests/:id/issue', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const { bloodUnitIds, crossMatchNotes } = req.body;
  const bloodReq = bloodRequests.find((r) => r.id === id);
  if (!bloodReq) return res.status(404).json({ message: 'Request not found' });

  const targetIds = Array.isArray(bloodUnitIds) && bloodUnitIds.length > 0 ? bloodUnitIds : bloodReq.reservedUnitIds;

  if (!targetIds || targetIds.length === 0) {
    return res.status(400).json({ message: 'No units specified or reserved for issuance.' });
  }

  // Enforce reservation check: units must have been reserved for this request
  for (const uId of targetIds) {
    if (!bloodReq.reservedUnitIds.includes(uId)) {
      return res.status(400).json({
        message: `Unit ID ${uId} is not reserved for request ${bloodReq.requestNumber}. Direct issuance without prior reservation is prohibited.`,
      });
    }
  }
  const issuedUnits: BloodUnitRecord[] = [];
  for (const uId of targetIds) {
    const unit = bloodUnits.find((u) => u.id === uId);
    if (!unit) continue;
    const oldStatus = unit.status;
    unit.status = 'ISSUED';
    issuedUnits.push(unit);

    if (!bloodReq.issuedUnitIds.includes(unit.id)) {
      bloodReq.issuedUnitIds.push(unit.id);
    }
    // Remove from reserved
    bloodReq.reservedUnitIds = bloodReq.reservedUnitIds.filter((rid) => rid !== unit.id);

    // Immutable transaction
    inventoryTransactions.unshift({
      id: inventoryTransactions.length + 1,
      bloodUnitId: unit.id,
      unitBarcode: unit.unitBarcode,
      bloodBankId: unit.bloodBankId,
      bloodBankName: unit.bloodBankName,
      transactionType: 'ISSUED',
      quantity: 1,
      previousStatus: oldStatus,
      newStatus: 'ISSUED',
      referenceType: 'BLOOD_REQUEST',
      referenceId: bloodReq.requestNumber,
      remarks: `Officially released & issued to patient ${bloodReq.patientName}. Crossmatch: ${crossMatchNotes || 'Verified'}`,
      performedBy: 'Blood Bank Technologist',
      createdAt: new Date().toISOString(),
    });
  }

  bloodReq.unitsIssued = bloodReq.issuedUnitIds.length;
  bloodReq.unitsAllocated = bloodReq.unitsIssued + bloodReq.reservedUnitIds.length;

  // State machine transition rule: FULFILLED only when required units have actually been issued
  if (bloodReq.unitsIssued >= bloodReq.unitsRequested) {
    bloodReq.status = 'FULFILLED';
  } else {
    bloodReq.status = 'PARTIALLY_FULFILLED';
  }
  bloodReq.updatedAt = new Date().toISOString();

  // Notify requester
  notifications.unshift({
    id: notifications.length + 1,
    userId: bloodReq.requesterId,
    title: 'Blood Units Formally Issued',
    message: `${issuedUnits.length} unit(s) of ${bloodReq.bloodGroup} ${bloodReq.componentType} have been issued and released for patient ${bloodReq.patientName}.`,
    type: 'REQUEST_UPDATE',
    isRead: false,
    referenceUrl: `/requests/${bloodReq.id}`,
    createdAt: new Date().toISOString(),
  });

  logAudit(null, 'BLOOD_UNITS_ISSUED', 'BloodRequest', bloodReq.requestNumber, `Issued ${issuedUnits.length} units to ${bloodReq.patientName}`);

  return res.json({
    message: `Successfully issued ${issuedUnits.length} blood unit(s).`,
    request: bloodReq,
    issuedUnits,
  });
});

// -----------------------------------------------------------------------------
// Donor Operations & Appointments
// -----------------------------------------------------------------------------
app.get('/api/donors', (req: Request, res: Response) => {
  const { bloodGroup, city } = req.query;
  let list = donorProfiles.map((p) => {
    const user = users.find((u) => u.id === p.userId);
    return {
      ...p,
      fullName: user?.fullName || 'Anonymous Donor',
      email: user?.email || '',
      phone: user?.phoneNumber || '',
    };
  });

  if (bloodGroup) list = list.filter((d) => d.bloodGroup.toUpperCase() === String(bloodGroup).toUpperCase());
  if (city) list = list.filter((d) => d.city.toLowerCase().includes(String(city).toLowerCase()));

  return res.json(list);
});

function getAuthenticatedUser(req: Request): UserRecord | null {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const token = authHeader.replace('Bearer ', '').trim();
  if (token.startsWith('jwt_mock_')) {
    const parts = token.split('_');
    const uId = parseInt(parts[2], 10);
    return users.find((u) => u.id === uId) || null;
  }
  const match = token.match(/\d+/);
  if (match) {
    const uId = parseInt(match[0], 10);
    const found = users.find((u) => u.id === uId);
    if (found) return found;
  }
  return null;
}

const AUTHORITATIVE_DONATION_SLOTS = [
  '09:00 AM – 10:00 AM',
  '10:30 AM – 11:30 AM',
  '02:00 PM – 03:00 PM',
  '04:30 PM – 05:30 PM',
];

function normalizeSlot(time?: string | null): string {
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
  const normalized = (legacyMap[trimmed] || trimmed).replace(' - ', ' – ');
  return normalized;
}

app.get('/api/donations/slots', (req: Request, res: Response) => {
  const bloodBankId = req.query.bloodBankId ? parseInt(req.query.bloodBankId as string, 10) : 1;
  const dateStr = (req.query.date as string) || '';
  const bank = bloodBanks.find((b) => b.id === bloodBankId) || bloodBanks[0];

  const DEFAULT_CAPACITY = 5;

  const slots = AUTHORITATIVE_DONATION_SLOTS.map((slot) => {
    let bookedCount = 0;
    if (dateStr) {
      bookedCount = donations.filter(
        (d) => d.bloodBankId === bank.id && d.status === 'SCHEDULED' && d.appointmentDate === dateStr && d.appointmentTime === slot
      ).length;
    }
    const isFull = bookedCount >= DEFAULT_CAPACITY;
    return {
      slot,
      available: !isFull,
      bookedCount,
      capacity: DEFAULT_CAPACITY,
      reason: isFull ? 'Fully booked' : undefined,
    };
  });

  return res.json({
    bloodBankId: bank.id,
    bloodBankName: bank.name,
    date: dateStr,
    operatingHours: bank.operatingHours,
    slots,
    supportedSlots: AUTHORITATIVE_DONATION_SLOTS,
  });
});

app.get('/api/donors/me', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  let profile = donorProfiles.find((p) => p.userId === user.id);
  if (!profile) {
    profile = {
      id: donorProfiles.length + 1,
      userId: user.id,
      bloodGroup: 'O+',
      dateOfBirth: '1995-01-01',
      gender: 'MALE',
      address: '',
      city: '',
      state: '',
      pincode: '',
      lastDonationDate: null,
      isAvailable: true,
      medicalDeclaration: 'Healthy voluntary donor',
    };
    donorProfiles.push(profile);
  }

  return res.json({
    ...profile,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
  });
});

app.post('/api/donations', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  const donorProf = donorProfiles.find((p) => p.userId === user.id);
  if (!donorProf) {
    return res.status(404).json({ message: 'Donor profile not found for authenticated user.' });
  }

  const { bloodBankId, appointmentDate, appointmentTime, medicalDeclaration } = req.body;

  if (!bloodBankId || !appointmentDate || !appointmentTime) {
    return res.status(400).json({
      message: 'Blood bank facility, appointment date, and time slot are required.',
    });
  }

  const bankId = parseInt(bloodBankId, 10);
  const bank = bloodBanks.find((b) => b.id === bankId);
  if (!bank) {
    return res.status(404).json({ message: 'Selected blood bank facility not found.' });
  }
  if (!bank.isApproved) {
    return res.status(400).json({
      message: `${bank.name} is currently pending regulatory accreditation and cannot accept appointments.`,
    });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const apptDateObj = new Date(appointmentDate);
  apptDateObj.setHours(0, 0, 0, 0);
  if (isNaN(apptDateObj.getTime())) {
    return res.status(400).json({ message: 'Invalid appointment date format.' });
  }
  if (apptDateObj < today) {
    return res.status(400).json({ message: 'Appointment date cannot be in the past.' });
  }

  const slot = normalizeSlot(appointmentTime);
  if (!AUTHORITATIVE_DONATION_SLOTS.includes(slot)) {
    return res.status(400).json({
      message: `Unsupported appointment time slot: '${appointmentTime}'. Please select a valid clinical operating slot.`,
    });
  }

  const activeSlotBookings = donations.filter(
    (d) => d.bloodBankId === bank.id && d.status === 'SCHEDULED' && d.appointmentDate === appointmentDate && d.appointmentTime === slot
  ).length;
  if (activeSlotBookings >= 5) {
    return res.status(400).json({
      message: `The time slot '${slot}' on ${appointmentDate} at ${bank.name} is fully booked. Please select another time slot or date.`,
    });
  }

  // Check for duplicate active booking on the same date for this donor
  const duplicate = donations.find(
    (d) => d.donorId === donorProf.id && d.status === 'SCHEDULED' && d.appointmentDate === appointmentDate
  );
  if (duplicate) {
    return res.status(409).json({
      message: `You already have an active appointment scheduled on ${appointmentDate} at ${duplicate.bloodBankName} (${duplicate.appointmentTime}). Please choose another date or reschedule/cancel your existing booking.`,
    });
  }

  // 90-day recovery interval check
  if (donorProf.lastDonationDate) {
    const lastDate = new Date(donorProf.lastDonationDate);
    lastDate.setHours(0, 0, 0, 0);
    const diffDays = Math.floor((apptDateObj.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 90) {
      const eligibleDate = new Date(lastDate);
      eligibleDate.setDate(eligibleDate.getDate() + 90);
      return res.status(400).json({
        message: `Clinical recovery protocol: A minimum 90-day interval is required between donations. You will be eligible after ${eligibleDate.toISOString().slice(0, 10)}.`,
      });
    }
  }

  const newDonation: DonationRecord = {
    id: donations.length > 0 ? Math.max(...donations.map((d) => d.id)) + 1 : 1,
    donorId: donorProf.id,
    donorName: user.fullName,
    bloodGroup: donorProf.bloodGroup,
    bloodBankId: bank.id,
    bloodBankName: bank.name,
    appointmentDate,
    appointmentTime: slot,
    status: 'SCHEDULED',
    unitsDonated: 0,
    hemoglobinLevel: null,
    bloodPressure: null,
    screeningNotes: medicalDeclaration || 'Voluntary blood donation appointment.',
    createdAt: new Date().toISOString(),
  };

  donations.unshift(newDonation);

  notifications.unshift({
    id: notifications.length + 1,
    userId: user.id,
    title: 'Donation Appointment Confirmed',
    message: `Your appointment at ${bank.name} on ${appointmentDate} (${slot}) is confirmed.`,
    type: 'APPOINTMENT',
    isRead: false,
    referenceUrl: '/donor/appointments',
    createdAt: new Date().toISOString(),
  });

  logAudit(user, 'APPOINTMENT_SCHEDULED', 'Donation', String(newDonation.id), `Scheduled at ${bank.name} on ${appointmentDate} for slot ${slot}`);

  return res.status(201).json(newDonation);
});

app.get('/api/donations', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user || (user.role !== 'BLOOD_BANK_STAFF' && user.role !== 'ADMIN')) {
    return res.status(403).json({ message: 'Only authorized blood bank staff or administrators can access facility donation appointments.' });
  }

  const { bloodBankId, status, date } = req.query;
  let list = [...donations];

  if (bloodBankId) {
    list = list.filter((d) => d.bloodBankId === parseInt(String(bloodBankId), 10));
  }
  if (status) {
    list = list.filter((d) => d.status.toUpperCase() === String(status).toUpperCase());
  }
  if (date) {
    list = list.filter((d) => d.appointmentDate === String(date));
  }

  list.sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime());

  const enriched = list.map((d) => {
    const prof = donorProfiles.find((p) => p.id === d.donorId);
    const donorUser = prof ? users.find((u) => u.id === prof.userId) : null;
    return {
      ...d,
      donorEmail: donorUser?.email || '',
      donorPhone: donorUser?.phoneNumber || '',
    };
  });

  return res.json(enriched);
});

app.post('/api/donations/:id/screen-and-collect', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user || (user.role !== 'BLOOD_BANK_STAFF' && user.role !== 'ADMIN')) {
    return res.status(403).json({ message: 'Only authorized blood bank staff or administrators can record screening and collection.' });
  }

  const donationId = parseInt(req.params.id, 10);
  const donation = donations.find((d) => d.id === donationId);
  if (!donation) {
    return res.status(404).json({ message: 'Donation record not found with ID: ' + donationId });
  }

  if (donation.status === 'COMPLETED') {
    return res.status(400).json({ message: 'Donation #' + donationId + ' has already been verified and marked COMPLETED.' });
  }
  if (donation.status === 'CANCELLED') {
    return res.status(400).json({ message: 'Cannot perform screening or collection on a cancelled appointment.' });
  }
  if (donation.status === 'DEFERRED') {
    return res.status(400).json({ message: 'Appointment #' + donationId + ' has already been clinically DEFERRED.' });
  }

  const { screeningOutcome, hemoglobinLevel, bloodPressure, unitsDonated, componentType, storageLocation, screeningNotes, issueCertificate } = req.body || {};

  const hb = parseFloat(hemoglobinLevel);
  if (isNaN(hb) || hb <= 0) {
    return res.status(400).json({ message: 'Valid hemoglobin level reading (g/dL) is mandatory for clinical screening.' });
  }
  if (!bloodPressure || String(bloodPressure).trim() === '') {
    return res.status(400).json({ message: 'Valid blood pressure reading is mandatory for clinical screening.' });
  }

  const outcome = (screeningOutcome || 'PASSED').trim().toUpperCase();

  // Clinical safety standard: Voluntary blood donation requires Hb >= 12.5 g/dL
  if (outcome === 'PASSED' && hb < 12.5) {
    return res.status(400).json({
      message: `Clinical safety standard violation: Hemoglobin level (${hb} g/dL) is below the regulatory threshold of 12.5 g/dL. Donor must be clinically deferred.`,
    });
  }

  const donorProf = donorProfiles.find((p) => p.id === donation.donorId);
  const donorUser = donorProf ? users.find((u) => u.id === donorProf.userId) : null;
  const bank = bloodBanks.find((b) => b.id === donation.bloodBankId);

  if (outcome === 'DEFERRED') {
    donation.status = 'DEFERRED';
    donation.unitsDonated = 0;
    donation.hemoglobinLevel = hb;
    donation.bloodPressure = String(bloodPressure).trim();
    const deferralReason = screeningNotes ? String(screeningNotes).trim() : `Did not meet clinical screening criteria (Hb: ${hb} g/dL, BP: ${bloodPressure})`;
    donation.screeningNotes = 'CLINICALLY DEFERRED: ' + deferralReason;

    if (donorUser) {
      notifications.unshift({
        id: notifications.length + 1,
        userId: donorUser.id,
        title: 'Clinical Screening Result: Deferral',
        message: `Your pre-donation screening at ${donation.bloodBankName} resulted in clinical deferral. Reason: ${deferralReason}`,
        type: 'APPOINTMENT',
        isRead: false,
        referenceUrl: '/donor/appointments',
        createdAt: new Date().toISOString(),
      });
    }

    logAudit(user, 'DONOR_SCREENING_DEFERRED', 'Donation', String(donation.id), `Donor deferred: ${deferralReason}`);

    return res.json(donation);
  }

  // Outcome is PASSED -> Complete Donation
  const units = unitsDonated ? parseInt(unitsDonated, 10) : 1;
  donation.status = 'COMPLETED';
  donation.unitsDonated = units;
  donation.hemoglobinLevel = hb;
  donation.bloodPressure = String(bloodPressure).trim();
  const notes = screeningNotes ? String(screeningNotes).trim() : `Pre-donation clinical vitals verified: Hb ${hb} g/dL, BP ${bloodPressure}`;
  donation.screeningNotes = 'SCREENING VERIFIED: ' + notes;

  if (donorProf) {
    donorProf.lastDonationDate = donation.appointmentDate;
  }

  // Inward Blood Unit
  const comp = (componentType || 'WHOLE_BLOOD').toUpperCase();
  const validComp = ['WHOLE_BLOOD', 'PACKED_RBC', 'PLATELETS', 'FRESH_FROZEN_PLASMA', 'CRYOPRECIPITATE'].includes(comp) ? comp : 'WHOLE_BLOOD';
  const shelfDays = validComp === 'PLATELETS' ? 5 : (validComp === 'PACKED_RBC' ? 42 : 35);
  const colDate = new Date(donation.appointmentDate);
  const expDate = new Date(colDate.getTime() + shelfDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const bgClean = donation.bloodGroup.replace('+', 'POS').replace('-', 'NEG');
  const barcode = `BU-${colDate.getFullYear()}-${bgClean}-${Math.floor(1000 + Math.random() * 9000)}`;

  const newUnit: BloodUnitRecord = {
    id: bloodUnits.length + 1,
    unitBarcode: barcode,
    bloodBankId: donation.bloodBankId,
    bloodBankName: donation.bloodBankName,
    donationId: donation.id,
    bloodGroup: donation.bloodGroup,
    componentType: validComp as any,
    volumeMl: 450,
    collectionDate: donation.appointmentDate,
    expiryDate: expDate,
    status: 'AVAILABLE',
    hivTested: true,
    hbvTested: true,
    hcvTested: true,
    syphilisTested: true,
    malariaTested: true,
    screenedSafe: true,
    storageLocation: storageLocation || 'Cold Storage Vault A-01',
    createdAt: new Date().toISOString(),
  };
  bloodUnits.push(newUnit);

  inventoryTransactions.unshift({
    id: inventoryTransactions.length + 1,
    bloodUnitId: newUnit.id,
    unitBarcode: newUnit.unitBarcode,
    bloodBankId: donation.bloodBankId,
    bloodBankName: donation.bloodBankName,
    transactionType: 'INWARD_DONATION',
    quantity: 1,
    previousStatus: 'NEW',
    newStatus: 'AVAILABLE',
    referenceType: 'DONATION',
    referenceId: String(donation.id),
    remarks: `Inward registered from verified voluntary donation #${donation.id} by ${donation.donorName}`,
    performedBy: user.fullName || 'Authorized Blood Bank Staff',
    createdAt: new Date().toISOString(),
  });

  if (donorUser) {
    notifications.unshift({
      id: notifications.length + 1,
      userId: donorUser.id,
      title: 'Donation Completed & Verified',
      message: `Thank you! Your donation of ${units} unit(s) at ${donation.bloodBankName} has been verified and registered.`,
      type: 'APPOINTMENT',
      isRead: false,
      referenceUrl: '/donor/history',
      createdAt: new Date().toISOString(),
    });
  }

  logAudit(user, 'DONATION_COLLECTED', 'Donation', String(donation.id), `Verified collection of ${units} unit(s) (${validComp}). Barcode: ${barcode}`);

  // Issue Certificate if requested and not duplicate
  if (issueCertificate !== false) {
    const existingCert = certificates.find((c) => c.donationId === donation.id);
    if (!existingCert) {
      const year = colDate.getFullYear() || 2026;
      const certNum = `CERT-${year}-LF-${String(donation.id).padStart(6, '0')}`;
      const verificationCode = `VRF-LF-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

      certificates.unshift({
        id: certificates.length > 0 ? Math.max(...certificates.map((c) => c.id)) + 1 : 1,
        certificateNumber: certNum,
        donationId: donation.id,
        donorId: donation.donorId,
        donorName: donation.donorName || (donorUser ? donorUser.fullName : 'Voluntary Donor'),
        donorBloodGroup: donation.bloodGroup,
        bloodBankId: donation.bloodBankId,
        bloodBankName: donation.bloodBankName,
        bloodBankCity: bank ? bank.city : 'Metro City',
        bloodBankState: bank ? bank.state : 'CA',
        donationDate: donation.appointmentDate,
        issueDate: new Date().toISOString().slice(0, 10),
        verificationCode,
        verifiedByStaffName: user.fullName || 'Elena Rostova (Lab Technologist)',
        notes: notes,
        unitsDonated: units,
        createdAt: new Date().toISOString(),
      });
    }
  }

  return res.json(donation);
});

app.get('/api/donations/my', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  const donorProf = donorProfiles.find((p) => p.userId === user.id);
  const myDonations = donorProf ? donations.filter((d) => d.donorId === donorProf.id) : [];
  return res.json(myDonations);
});

app.get('/api/donations/history', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  const donorProf = donorProfiles.find((p) => p.userId === user.id);
  const history = donorProf
    ? donations
        .filter((d) => d.donorId === donorProf.id && d.status === 'COMPLETED')
        .sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())
    : [];
  return res.json(history);
});

app.get('/api/donations/appointments', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  const donorProf = donorProfiles.find((p) => p.userId === user.id);
  const myAppointments = donorProf
    ? donations
        .filter((d) => d.donorId === donorProf.id)
        .sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())
    : [];
  return res.json(myAppointments);
});

app.patch('/api/donations/:id/cancel', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  const donorProf = donorProfiles.find((p) => p.userId === user.id);
  const donationId = parseInt(req.params.id, 10);
  const donation = donations.find((d) => d.id === donationId);

  if (!donation) {
    return res.status(404).json({ message: 'Appointment record not found.' });
  }
  if (donorProf && donation.donorId !== donorProf.id && user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'You are not authorized to cancel this appointment.' });
  }
  if (donation.status === 'CANCELLED') {
    return res.status(400).json({ message: 'Appointment is already cancelled.' });
  }
  if (donation.status === 'COMPLETED') {
    return res.status(400).json({ message: 'Completed donations cannot be cancelled.' });
  }

  donation.status = 'CANCELLED';

  notifications.unshift({
    id: notifications.length + 1,
    userId: user.id,
    title: 'Appointment Cancelled',
    message: `Your appointment on ${donation.appointmentDate} at ${donation.bloodBankName} has been cancelled.`,
    type: 'APPOINTMENT',
    isRead: false,
    referenceUrl: '/donor/appointments',
    createdAt: new Date().toISOString(),
  });

  logAudit(user, 'APPOINTMENT_CANCELLED', 'Donation', String(donation.id), `Cancelled appointment at ${donation.bloodBankName}`);

  return res.json(donation);
});

app.patch('/api/donations/:id/reschedule', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  const donorProf = donorProfiles.find((p) => p.userId === user.id);
  const donationId = parseInt(req.params.id, 10);
  const donation = donations.find((d) => d.id === donationId);

  if (!donation) {
    return res.status(404).json({ message: 'Appointment record not found.' });
  }
  if (donorProf && donation.donorId !== donorProf.id && user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'You are not authorized to reschedule this appointment.' });
  }
  if (donation.status !== 'SCHEDULED') {
    return res.status(400).json({ message: 'Only scheduled appointments can be rescheduled.' });
  }

  const { appointmentDate, appointmentTime, bloodBankId } = req.body;
  if (!appointmentDate || !appointmentTime) {
    return res.status(400).json({ message: 'New appointment date and time slot are required.' });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const newDateObj = new Date(appointmentDate);
  newDateObj.setHours(0, 0, 0, 0);
  if (isNaN(newDateObj.getTime()) || newDateObj < today) {
    return res.status(400).json({ message: 'Rescheduled date cannot be in the past.' });
  }

  if (donorProf) {
    const conflict = donations.find(
      (d) => d.id !== donationId && d.donorId === donorProf.id && d.status === 'SCHEDULED' && d.appointmentDate === appointmentDate
    );
    if (conflict) {
      return res.status(409).json({
        message: `You already have another active appointment scheduled on ${appointmentDate} at ${conflict.bloodBankName}.`,
      });
    }
  }

  if (bloodBankId) {
    const bank = bloodBanks.find((b) => b.id === parseInt(bloodBankId, 10));
    if (!bank) return res.status(404).json({ message: 'Selected blood bank not found.' });
    if (!bank.isApproved) {
      return res.status(400).json({ message: `${bank.name} is currently pending regulatory accreditation.` });
    }
    donation.bloodBankId = bank.id;
    donation.bloodBankName = bank.name;
  }

  const slot = normalizeSlot(appointmentTime);
  if (!AUTHORITATIVE_DONATION_SLOTS.includes(slot)) {
    return res.status(400).json({
      message: `Unsupported appointment time slot: '${appointmentTime}'. Please select a valid clinical operating slot.`,
    });
  }

  const rescheduleBankId = bloodBankId ? parseInt(bloodBankId, 10) : donation.bloodBankId;
  const rescheduleBank = bloodBanks.find((b) => b.id === rescheduleBankId);
  const rescheduleBankName = rescheduleBank ? rescheduleBank.name : donation.bloodBankName;

  const isSameSlot = donation.bloodBankId === rescheduleBankId &&
    donation.appointmentDate === appointmentDate &&
    donation.appointmentTime === slot;

  if (!isSameSlot) {
    const activeSlotBookings = donations.filter(
      (d) => d.id !== donationId && d.bloodBankId === rescheduleBankId && d.status === 'SCHEDULED' && d.appointmentDate === appointmentDate && d.appointmentTime === slot
    ).length;
    if (activeSlotBookings >= 5) {
      return res.status(400).json({
        message: `The time slot '${slot}' on ${appointmentDate} at ${rescheduleBankName} is fully booked. Please select another time slot or date.`,
      });
    }
  }
  donation.appointmentDate = appointmentDate;
  donation.appointmentTime = slot;

  notifications.unshift({
    id: notifications.length + 1,
    userId: user.id,
    title: 'Appointment Rescheduled',
    message: `Your appointment at ${donation.bloodBankName} has been rescheduled to ${appointmentDate} (${slot}).`,
    type: 'APPOINTMENT',
    isRead: false,
    referenceUrl: '/donor/appointments',
    createdAt: new Date().toISOString(),
  });

  logAudit(user, 'APPOINTMENT_RESCHEDULED', 'Donation', String(donation.id), `Rescheduled to ${appointmentDate} for slot ${slot}`);

  return res.json(donation);
});

// -----------------------------------------------------------------------------
// Certificates Endpoints
// -----------------------------------------------------------------------------
app.get('/api/certificates/my', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  const donorProf = donorProfiles.find((p) => p.userId === user.id);
  const myCerts = donorProf ? certificates.filter((c) => c.donorId === donorProf.id) : [];
  return res.json(myCerts);
});

app.get('/api/certificates/:id', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.id === 4) || users[0];
  const donorProf = donorProfiles.find((p) => p.userId === user.id);
  const certId = parseInt(req.params.id, 10);
  const cert = certificates.find((c) => c.id === certId);

  if (!cert) {
    return res.status(404).json({ message: 'Certificate not found.' });
  }

  // Strict ownership check: donor can only access their own certificate
  const isStaffOrAdmin = user.role === 'ADMIN' || user.role === 'BLOOD_BANK_STAFF';
  if (!isStaffOrAdmin) {
    if (!donorProf || cert.donorId !== donorProf.id) {
      return res.status(403).json({ message: "Access denied: You are not authorized to view another donor's certificate." });
    }
  }

  return res.json(cert);
});

app.get('/api/certificates/verify/:code', (req: Request, res: Response) => {
  const code = req.params.code;
  const cert = certificates.find((c) => c.verificationCode === code || c.certificateNumber === code);
  if (!cert) {
    return res.status(404).json({ message: 'Certificate not found with provided verification code.' });
  }
  return res.json(cert);
});

app.post('/api/donations/:id/verify-completion', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req) || users.find((u) => u.role === 'BLOOD_BANK_STAFF') || users[1];
  const donationId = parseInt(req.params.id, 10);
  const donation = donations.find((d) => d.id === donationId);

  if (!donation) {
    return res.status(404).json({ message: 'Donation record not found.' });
  }

  // Role validation
  if (user.role !== 'BLOOD_BANK_STAFF' && user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Only authorized blood bank staff or administrators can verify donations.' });
  }

  // Duplicate check
  const existing = certificates.find((c) => c.donationId === donationId);
  if (existing) {
    return res.status(400).json({
      message: `A certificate has already been issued for this donation (Certificate ID: ${existing.certificateNumber}).`,
    });
  }

  // Cannot issue certificate for CANCELLED or DEFERRED
  if (donation.status === 'CANCELLED' || donation.status === 'DEFERRED') {
    return res.status(400).json({
      message: `Cannot issue a certificate for a ${donation.status} donation.`,
    });
  }

  const { unitsDonated, notes } = req.body || {};
  const units = unitsDonated ? parseInt(unitsDonated, 10) : (donation.unitsDonated > 0 ? donation.unitsDonated : 1);

  // Transition status to COMPLETED if it was SCHEDULED
  donation.status = 'COMPLETED';
  donation.unitsDonated = units;

  const donorProf = donorProfiles.find((p) => p.id === donation.donorId);
  if (donorProf) {
    donorProf.lastDonationDate = donation.appointmentDate;
  }

  const donorUser = donorProf ? users.find((u) => u.id === donorProf.userId) : null;
  const bank = bloodBanks.find((b) => b.id === donation.bloodBankId);

  const year = new Date(donation.appointmentDate).getFullYear() || 2026;
  const certNum = `CERT-${year}-LF-${String(donation.id).padStart(6, '0')}`;
  const verificationCode = `VRF-LF-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

  const newCert: CertificateRecord = {
    id: certificates.length > 0 ? Math.max(...certificates.map((c) => c.id)) + 1 : 1,
    certificateNumber: certNum,
    donationId: donation.id,
    donorId: donation.donorId,
    donorName: donation.donorName || (donorUser ? donorUser.fullName : 'Voluntary Donor'),
    donorBloodGroup: donation.bloodGroup,
    bloodBankId: donation.bloodBankId,
    bloodBankName: donation.bloodBankName,
    bloodBankCity: bank ? bank.city : 'Metro City',
    bloodBankState: bank ? bank.state : 'CA',
    donationDate: donation.appointmentDate,
    issueDate: new Date().toISOString().slice(0, 10),
    verificationCode,
    verifiedByStaffName: user.fullName || 'Elena Rostova (Lab Technologist)',
    notes: notes || 'Voluntary blood donation verified by clinical blood bank staff',
    unitsDonated: units,
    createdAt: new Date().toISOString(),
  };

  certificates.unshift(newCert);

  if (donorUser) {
    notifications.unshift({
      id: notifications.length + 1,
      userId: donorUser.id,
      title: 'Donation Certificate Issued',
      message: `Your Certificate of Appreciation (${certNum}) for your donation at ${donation.bloodBankName} is now available.`,
      type: 'APPOINTMENT',
      isRead: false,
      referenceUrl: '/donor/certificates',
      createdAt: new Date().toISOString(),
    });
  }

  logAudit(user, 'CERTIFICATE_ISSUED', 'Certificate', certNum, `Issued certificate ${certNum} for donation #${donation.id}`);

  return res.status(201).json(newCert);
});

// -----------------------------------------------------------------------------
// In-App Notifications Endpoints
// -----------------------------------------------------------------------------
app.get('/api/notifications', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  let userId = 1;
  if (authHeader) {
    const parts = authHeader.replace('Bearer ', '').split('_');
    userId = parseInt(parts[2], 10) || 1;
  }
  const userNotifs = notifications.filter((n) => n.userId === userId || n.userId === 1);
  return res.json(userNotifs);
});

app.patch('/api/notifications/:id/read', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const notif = notifications.find((n) => n.id === id);
  if (notif) notif.isRead = true;
  return res.json({ success: true });
});

// -----------------------------------------------------------------------------
// Administrator Analytics & Governance Endpoints
// -----------------------------------------------------------------------------
app.get('/api/admin/dashboard', (req: Request, res: Response) => {
  const availableUnits = bloodUnits.filter((u) => u.status === 'AVAILABLE').length;
  const expiredOrQuarantined = bloodUnits.filter((u) => u.status === 'EXPIRED' || u.status === 'QUARANTINED').length;
  const activeRequests = bloodRequests.filter((r) => r.status !== 'FULFILLED' && r.status !== 'CANCELLED' && r.status !== 'REJECTED').length;
  const pendingRequests = bloodRequests.filter((r) => r.status === 'PENDING').length;
  const fulfilledRequests = bloodRequests.filter((r) => r.status === 'FULFILLED').length;
  const totalRequests = bloodRequests.length;

  const fulfillmentRate = totalRequests > 0 ? Math.round((fulfilledRequests / totalRequests) * 1000) / 10 : 100;

  // Blood group stock count
  const bloodGroupDistribution: Record<string, number> = {};
  const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  for (const bg of groups) {
    bloodGroupDistribution[bg] = bloodUnits.filter((u) => u.bloodGroup === bg && u.status === 'AVAILABLE').length;
  }

  // Component distribution
  const componentDistribution: Record<string, number> = {};
  const components = ['WHOLE_BLOOD', 'PACKED_RBC', 'PLATELETS', 'FRESH_FROZEN_PLASMA', 'CRYOPRECIPITATE'];
  for (const comp of components) {
    componentDistribution[comp] = bloodUnits.filter((u) => u.componentType === comp && u.status === 'AVAILABLE').length;
  }

  return res.json({
    totalDonors: donorProfiles.length,
    registeredHospitals: hospitals.length,
    registeredBloodBanks: bloodBanks.length,
    totalBloodUnitsAvailable: availableUnits,
    totalActiveRequests: activeRequests,
    pendingRequests,
    fulfilledRequests,
    expiredOrQuarantinedStock: expiredOrQuarantined,
    fulfillmentRatePercentage: fulfillmentRate,
    bloodGroupDistribution,
    componentDistribution,
    recentAuditLogs: auditLogs.slice(0, 5),
  });
});

app.get('/api/admin/users', (req: Request, res: Response) => {
  return res.json(users);
});

app.patch('/api/admin/users/:id/status', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const user = users.find((u) => u.id === id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  user.isActive = req.body.isActive !== undefined ? req.body.isActive : !user.isActive;
  logAudit(null, 'USER_STATUS_TOGGLED', 'User', String(id), `Active status set to ${user.isActive}`);
  return res.json(user);
});

app.get('/api/admin/audit-logs', (req: Request, res: Response) => {
  return res.json(auditLogs);
});

// Swagger / OpenAPI Specification JSON Endpoint
app.get('/api/docs/spec', (req: Request, res: Response) => {
  return res.json({
    openapi: '3.0.3',
    info: {
      title: 'Online Blood Bank Management Portal REST API',
      version: '1.0.0',
      description: 'Production OpenAPI 3.0 specification for B.Tech Computer Science Engineering final-year project.',
    },
    paths: {
      '/api/auth/login': { post: { summary: 'User login with JWT generation' } },
      '/api/auth/register': { post: { summary: 'Register user with role' } },
      '/api/inventory/availability': { get: { summary: 'Public and authenticated search for blood stock' } },
      '/api/requests': { post: { summary: 'Submit blood request' }, get: { summary: 'List blood requests' } },
      '/api/requests/{id}/reservations': { post: { summary: 'Atomic reservation of units' } },
      '/api/requests/{id}/issue': { post: { summary: 'Official blood issuance' } },
      '/api/donations': { post: { summary: 'Schedule donation appointment' } },
      '/api/admin/dashboard': { get: { summary: 'Aggregated analytics' } },
      '/api/admin/audit-logs': { get: { summary: 'Audit trail records' } },
    },
  });
});

// Vite Middleware integration for dev mode
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`[LifeFlow Blood Bank Portal] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
