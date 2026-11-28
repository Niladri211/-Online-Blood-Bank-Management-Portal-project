import {
  BloodBank,
  Hospital,
  BloodUnit,
  BloodRequest,
  DonorProfile,
  Donation,
  DonationCertificate,
  InventoryTransaction,
  NotificationItem,
  AuditLog,
  DashboardStats,
  Role,
  FacilitySlotsResponse,
  ScreenAndCollectRequest,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';
let currentAuthToken = localStorage.getItem('lifeflow_token') || '';

export function setToken(token: string) {
  currentAuthToken = token;
  localStorage.setItem('lifeflow_token', token);
}

export function getToken(): string {
  return currentAuthToken;
}

export function clearToken() {
  currentAuthToken = '';
  localStorage.removeItem('lifeflow_token');
}

export function getActiveExecutionMode(): 'INTEGRATED' | 'DEMO' {
  const mode = import.meta.env.VITE_API_MODE;
  if (mode === 'DEMO') return 'DEMO';
  if (API_BASE.includes('8080') || mode === 'INTEGRATED') return 'INTEGRATED';
  return 'INTEGRATED';
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  if (currentAuthToken) {
    headers.set('Authorization', `Bearer ${currentAuthToken}`);
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMessage = `Request failed with status ${response.status}`;
      try {
        const text = await response.text();
        try {
          const json = JSON.parse(text);
          errorMessage = json.message || json.error || errorMessage;
        } catch {
          if (text && text.length < 200) {
            errorMessage = text;
          }
        }
      } catch {
        // Fallback to status error
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (err: any) {
    if (err.name === 'TypeError' && (err.message.includes('fetch') || err.message.includes('Failed to fetch'))) {
      throw new Error(`Cannot connect to backend at ${url}. Please verify that the Spring Boot server or Express dev server is running.`);
    }
    throw err;
  }
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; id: number; email: string; fullName: string; phoneNumber?: string; role: Role }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    }),

  register: (data: any) =>
    request<{ token: string; id: number; email: string; fullName: string; phoneNumber?: string; role: Role }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMe: () => request<any>('/api/auth/me'),

  // Public & Availability
  getAvailability: (params: { bloodGroup?: string; componentType?: string; city?: string; bloodBankId?: number }) => {
    const query = new URLSearchParams();
    if (params.bloodGroup) query.set('bloodGroup', params.bloodGroup);
    if (params.componentType) query.set('componentType', params.componentType);
    if (params.city) query.set('city', params.city);
    if (params.bloodBankId) query.set('bloodBankId', String(params.bloodBankId));
    return request<{
      totalAvailable: number;
      lastUpdated: string;
      clinicalDisclaimer: string;
      units: BloodUnit[];
      matrix: Record<string, Record<string, number>>;
    }>(`/api/inventory/availability?${query.toString()}`);
  },

  // Blood Banks
  getBloodBanks: (city?: string) => {
    const q = city ? `?city=${encodeURIComponent(city)}` : '';
    return request<BloodBank[]>(`/api/blood-banks${q}`);
  },

  createBloodBank: (data: Partial<BloodBank>) =>
    request<BloodBank>('/api/blood-banks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  verifyBloodBank: (id: number, isApproved: boolean) =>
    request<BloodBank>(`/api/blood-banks/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved }),
    }),

  // Hospitals
  getHospitals: (city?: string) => {
    const q = city ? `?city=${encodeURIComponent(city)}` : '';
    return request<Hospital[]>(`/api/hospitals${q}`);
  },

  createHospital: (data: Partial<Hospital>) =>
    request<Hospital>('/api/hospitals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  verifyHospital: (id: number, isApproved: boolean) =>
    request<Hospital>(`/api/hospitals/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved }),
    }),

  // Inventory & Blood Units
  getInventory: (status?: string, bloodGroup?: string, bloodBankId?: number) => {
    const q = new URLSearchParams();
    if (status) q.set('status', status);
    if (bloodGroup) q.set('bloodGroup', bloodGroup);
    if (bloodBankId) q.set('bloodBankId', String(bloodBankId));
    return request<BloodUnit[]>(`/api/inventory?${q.toString()}`);
  },

  registerBloodUnit: (data: any) =>
    request<BloodUnit>('/api/inventory/units', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateUnitStatus: (
    id: number,
    status: string,
    remarks?: string,
    screeningTests?: {
      hivTested?: boolean;
      hbvTested?: boolean;
      hcvTested?: boolean;
      syphilisTested?: boolean;
      malariaTested?: boolean;
    },
    quarantineReason?: string
  ) =>
    request<BloodUnit>(`/api/inventory/units/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, remarks, quarantineReason, ...screeningTests }),
    }),

  getInventoryTransactions: () => request<InventoryTransaction[]>('/api/inventory/transactions'),

  // Blood Requests
  getRequests: (params?: { status?: string; bloodBankId?: number }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.bloodBankId) q.set('bloodBankId', String(params.bloodBankId));
    return request<BloodRequest[]>(`/api/requests?${q.toString()}`);
  },

  getMyRequests: () => request<BloodRequest[]>('/api/requests/my'),

  createRequest: (data: any) =>
    request<BloodRequest>('/api/requests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateRequestStatus: (id: number, status: string, notes?: string) =>
    request<BloodRequest>(`/api/requests/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    }),

  reserveUnitsForRequest: (requestId: number, bloodUnitIds: number[]) =>
    request<{ message: string; request: BloodRequest; reservedUnits: BloodUnit[] }>(
      `/api/requests/${requestId}/reservations`,
      {
        method: 'POST',
        body: JSON.stringify({ bloodUnitIds }),
      }
    ),

  issueUnitsForRequest: (requestId: number, bloodUnitIds?: number[], crossMatchNotes?: string) =>
    request<{ message: string; request: BloodRequest; issuedUnits: BloodUnit[] }>(
      `/api/requests/${requestId}/issue`,
      {
        method: 'POST',
        body: JSON.stringify({ bloodUnitIds, crossMatchNotes }),
      }
    ),

  // Donors & Appointments
  getDonors: (bloodGroup?: string, city?: string) => {
    const q = new URLSearchParams();
    if (bloodGroup) q.set('bloodGroup', bloodGroup);
    if (city) q.set('city', city);
    return request<DonorProfile[]>(`/api/donors?${q.toString()}`);
  },

  getMyDonorProfile: () => request<DonorProfile>('/api/donors/me'),

  scheduleDonation: (data: { bloodBankId: number; appointmentDate: string; appointmentTime: string; medicalDeclaration?: string }) =>
    request<Donation>('/api/donations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMyDonations: () => request<Donation[]>('/api/donations/my'),
  getMyDonationHistory: () => request<Donation[]>('/api/donations/history'),
  getMyAppointments: () => request<Donation[]>('/api/donations/appointments'),

  cancelDonation: (id: number) =>
    request<Donation>(`/api/donations/${id}/cancel`, {
      method: 'PATCH',
    }),

  rescheduleDonation: (id: number, data: { appointmentDate: string; appointmentTime: string; bloodBankId?: number }) =>
    request<Donation>(`/api/donations/${id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getDonationSlots: (bloodBankId?: number, date?: string) => {
    const q = new URLSearchParams();
    if (bloodBankId) q.set('bloodBankId', String(bloodBankId));
    if (date) q.set('date', date);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return request<FacilitySlotsResponse>(`/api/donations/slots${qs}`);
  },

  getFacilityDonations: (bloodBankId?: number, status?: string, date?: string) => {
    const q = new URLSearchParams();
    if (bloodBankId) q.set('bloodBankId', String(bloodBankId));
    if (status) q.set('status', status);
    if (date) q.set('date', date);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return request<Donation[]>(`/api/donations${qs}`);
  },

  screenAndCollectDonation: (id: number, data: ScreenAndCollectRequest) =>
    request<Donation>(`/api/donations/${id}/screen-and-collect`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Certificates
  getMyCertificates: () => request<DonationCertificate[]>('/api/certificates/my'),

  getCertificateById: (id: number) => request<DonationCertificate>(`/api/certificates/${id}`),

  verifyCertificate: (code: string) =>
    request<DonationCertificate>(`/api/certificates/verify/${encodeURIComponent(code)}`),

  verifyDonationCompletion: (donationId: number, data?: { unitsDonated?: number; notes?: string }) =>
    request<DonationCertificate>(`/api/donations/${donationId}/verify-completion`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    }),

  // Notifications
  getNotifications: () => request<NotificationItem[]>('/api/notifications'),

  markNotificationRead: (id: number) =>
    request<{ success: boolean }>(`/api/notifications/${id}/read`, {
      method: 'PATCH',
    }),

  // Admin
  getAdminDashboard: () => request<DashboardStats>('/api/admin/dashboard'),

  getUsers: () => request<any[]>('/api/admin/users'),

  toggleUserStatus: (id: number, isActive: boolean) =>
    request<any>(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  getAuditLogs: () => request<AuditLog[]>('/api/admin/audit-logs'),
};
