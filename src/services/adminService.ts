import { getApiBaseUrl } from './contactService.ts';

export type AdminAuthMode = 'env' | 'claimed' | 'unclaimed';

export interface AdminAuthStatus {
  mode: AdminAuthMode;
  requiresSetup: boolean;
  emailConfigured: boolean;
}

export interface AdminEnquiryRecord {
  id: number;
  reference: string;
  fullName: string;
  email: string;
  company: string;
  role: string | null;
  enquiryType: string;
  region: string | null;
  message: string;
  technicalContext: string | null;
  advisoryNotes: string | null;
  emailDeliveryStatus: 'pending' | 'sent' | 'failed' | 'unconfigured';
  attemptCount: number;
  lastDeliveryErrorCategory: string | null;
  lastDeliveryAttemptAt: string | null;
  processingStatus: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface AdminSummaryStats {
  total: number;
  notified: number;
  inReview: number;
  qualified: number;
  retryScheduled: number;
  requiresFollowup: number;
  unconfigured: number;
}

export interface AdminAuditEntry {
  id: number;
  enquiryId: number;
  action: string;
  detail: string | null;
  actor: string;
  createdAt: string;
}

export async function getAdminAuthStatus(): Promise<AdminAuthStatus> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/auth/status`, {
    headers: { Accept: 'application/json' },
  });
  const data = (await res.json()) as AdminAuthStatus & { success?: boolean; message?: string };
  if (!res.ok) {
    throw new Error(data.message || 'Unable to verify advisory desk configuration.');
  }
  return {
    mode: data.mode,
    requiresSetup: Boolean(data.requiresSetup),
    emailConfigured: Boolean(data.emailConfigured),
  };
}

export async function setupAdminPasscode(
  passcode: string
): Promise<{ success: boolean; token?: string; message?: string }> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    token?: string;
    message?: string;
  };
  return {
    success: res.ok && Boolean(data.success),
    token: data.token,
    message: data.message,
  };
}

export async function loginAdmin(
  passcode: string
): Promise<{ success: boolean; token?: string; message?: string; requiresSetup?: boolean }> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    token?: string;
    message?: string;
    requiresSetup?: boolean;
  };
  return {
    success: res.ok && Boolean(data.success),
    token: data.token,
    message: data.message,
    requiresSetup: data.requiresSetup,
  };
}

export async function fetchAdminEnquiries(
  token: string,
  filters: { status?: string; search?: string } = {}
): Promise<{ items: AdminEnquiryRecord[]; total: number; summary: AdminSummaryStats }> {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters.search && filters.search.trim()) params.set('search', filters.search.trim());

  const queryString = params.toString();
  const url = `${getApiBaseUrl()}/api/admin/enquiries${queryString ? `?${queryString}` : ''}`;

  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    items?: AdminEnquiryRecord[];
    total?: number;
    summary?: AdminSummaryStats;
    message?: string;
  };

  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to load enquiries.');
  }

  return {
    items: data.items ?? [],
    total: data.total ?? 0,
    summary: data.summary ?? {
      total: 0,
      notified: 0,
      inReview: 0,
      qualified: 0,
      retryScheduled: 0,
      requiresFollowup: 0,
      unconfigured: 0,
    },
  };
}

export async function updateAdminEnquiry(
  token: string,
  reference: string,
  updates: { processingStatus?: string; advisoryNotes?: string | null }
): Promise<AdminEnquiryRecord> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/admin/enquiries/${encodeURIComponent(reference)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    enquiry?: AdminEnquiryRecord;
    message?: string;
  };

  if (!res.ok || !data.success || !data.enquiry) {
    throw new Error(data.message || 'Unable to update enquiry.');
  }

  return data.enquiry;
}

export async function retryAdminEnquiryEmail(
  token: string,
  reference: string
): Promise<{ sent: boolean; enquiry?: AdminEnquiryRecord; message?: string }> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/admin/enquiries/${encodeURIComponent(reference)}/retry-email`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    sent?: boolean;
    enquiry?: AdminEnquiryRecord;
    message?: string;
  };
  if (!res.ok && res.status !== 502) {
    throw new Error(data.message || 'Unable to trigger retry.');
  }
  return {
    sent: Boolean(data.sent),
    enquiry: data.enquiry,
    message: data.message,
  };
}

export async function fetchAdminAuditTrail(
  token: string,
  reference: string
): Promise<AdminAuditEntry[]> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/admin/enquiries/${encodeURIComponent(reference)}/audit`,
    {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    entries?: AdminAuditEntry[];
    message?: string;
  };
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Unable to load audit log.');
  }
  return data.entries ?? [];
}

export async function downloadAdminCsv(
  token: string,
  filters: { status?: string; search?: string } = {}
): Promise<string> {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters.search && filters.search.trim()) params.set('search', filters.search.trim());
  const queryString = params.toString();

  const res = await fetch(
    `${getApiBaseUrl()}/api/admin/enquiries/export${queryString ? `?${queryString}` : ''}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  if (!res.ok) {
    throw new Error('Failed to export CSV.');
  }
  return res.text();
}
