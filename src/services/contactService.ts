import { ENQUIRY_TYPES, REGIONS } from '../config/siteConfig.ts';
import type { EnquiryRegion, EnquiryType } from '../config/siteConfig.ts';

export interface ContactFormPayload {
  fullName: string;
  email: string;
  company: string;
  role: string;
  enquiryType: EnquiryType | '';
  region: EnquiryRegion | '';
  message: string;
  technicalContext?: string;
  website?: string;
}

export interface ContactSubmissionResult {
  success: boolean;
  persisted?: boolean;
  deduplicated?: boolean;
  emailDeliveryStatus?: 'sent' | 'failed' | 'unconfigured' | 'pending';
  reference?: string;
  message: string;
  errors?: Record<string, string>;
  networkError?: boolean;
}

export interface EnquiryStatusSnapshot {
  reference: string;
  enquiryType: string;
  region: string | null;
  processingStatus: string;
  emailDeliveryStatus: string;
  attemptCount: number;
  submittedAt: string;
  updatedAt: string;
}

export interface EnquiryStatusLookupResult {
  success: boolean;
  enquiry?: EnquiryStatusSnapshot;
  message?: string;
  errors?: Record<string, string>;
}

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/;
const REFERENCE_PATTERN = /^AQG-\d{8}-[A-F0-9]{6}$/;

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '';
}

export function validateContactFormClient(values: ContactFormPayload): Record<string, string> {
  const errors: Record<string, string> = {};

  const fullName = values.fullName.trim();
  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Full name must be between 2 and 120 characters.';
  }

  const email = values.email.trim();
  if (!email) {
    errors.email = 'Business email is required.';
  } else if (email.length > 254 || !EMAIL_PATTERN.test(email) || email.includes('..')) {
    errors.email = 'Enter a valid business email address.';
  }

  const company = values.company.trim();
  if (!company) {
    errors.company = 'Company name is required.';
  } else if (company.length < 2 || company.length > 150) {
    errors.company = 'Company name must be between 2 and 150 characters.';
  }

  if (values.role.trim().length > 120) {
    errors.role = 'Role / designation must be 120 characters or fewer.';
  }

  if (!values.enquiryType) {
    errors.enquiryType = 'Please select an enquiry type.';
  } else if (!ENQUIRY_TYPES.includes(values.enquiryType as EnquiryType)) {
    errors.enquiryType = 'Selected enquiry type is not supported.';
  }

  if (values.region && !REGIONS.includes(values.region as EnquiryRegion)) {
    errors.region = 'Selected geographic region is not supported.';
  }

  const message = values.message.trim();
  if (!message) {
    errors.message = 'Please include brief details about your enquiry.';
  } else if (message.length < 10) {
    errors.message = 'Message must be at least 10 characters.';
  } else if (message.length > 4000) {
    errors.message = 'Message must be 4,000 characters or fewer.';
  }

  return errors;
}

export async function submitContactEnquiry(
  payload: ContactFormPayload,
  options: { timeoutMs?: number; fetchFn?: typeof fetch } = {}
): Promise<ContactSubmissionResult> {
  const { timeoutMs = 15_000, fetchFn = fetch } = options;
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/contact`;

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const bodyPayload: Record<string, string> = {
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      company: payload.company.trim(),
      role: payload.role.trim(),
      enquiryType: payload.enquiryType,
      region: payload.region,
      message: payload.message.trim(),
      website: payload.website ?? '',
    };

    if (payload.technicalContext && payload.technicalContext.trim().length > 0) {
      bodyPayload.technicalContext = payload.technicalContext.trim();
    }

    const response = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });

    let data: Record<string, unknown> | null = null;
    try {
      data = (await response.json()) as Record<string, unknown>;
    } catch {
      data = null;
    }

    if (!response.ok) {
      return {
        success: false,
        message:
          typeof data?.message === 'string'
            ? data.message
            : 'Unable to submit your enquiry right now. Please try again or email aquagen.ventures@gmail.com.',
        errors:
          data?.errors && typeof data.errors === 'object'
            ? (data.errors as Record<string, string>)
            : undefined,
      };
    }

    if (!data || data.success !== true || typeof data.reference !== 'string') {
      return {
        success: false,
        message:
          'Received an unexpected response from the server. Please contact aquagen.ventures@gmail.com directly.',
      };
    }

    return {
      success: true,
      persisted: Boolean(data.persisted),
      deduplicated: Boolean(data.deduplicated),
      emailDeliveryStatus:
        typeof data.emailDeliveryStatus === 'string'
          ? (data.emailDeliveryStatus as ContactSubmissionResult['emailDeliveryStatus'])
          : undefined,
      reference: data.reference,
      message:
        typeof data.message === 'string'
          ? data.message
          : 'Your enquiry has been recorded.',
    };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === 'AbortError';
    return {
      success: false,
      networkError: true,
      message: isAbort
        ? 'The submission timed out. Please retry or email aquagen.ventures@gmail.com directly.'
        : 'Unable to reach the Aquagen enquiry service. Please check your connection or email aquagen.ventures@gmail.com directly.',
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}

export async function checkEnquiryStatus(
  params: { reference: string; email: string },
  options: { timeoutMs?: number; fetchFn?: typeof fetch } = {}
): Promise<EnquiryStatusLookupResult> {
  const reference = params.reference.trim().toUpperCase();
  const email = params.email.trim().toLowerCase();

  const clientErrors: Record<string, string> = {};
  if (!reference) {
    clientErrors.reference = 'Reference ID is required.';
  } else if (!REFERENCE_PATTERN.test(reference)) {
    clientErrors.reference = 'Enter a valid reference ID (e.g. AQG-20261203-AB12CD).';
  }
  if (!email) {
    clientErrors.email = 'Business email is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    clientErrors.email = 'Enter the business email used during submission.';
  }

  if (Object.keys(clientErrors).length > 0) {
    return {
      success: false,
      message: 'Please provide both a valid Reference ID and Business Email.',
      errors: clientErrors,
    };
  }

  const { timeoutMs = 12_000, fetchFn = fetch } = options;
  const endpoint = `${getApiBaseUrl()}/api/contact/status`;
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ reference, email }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok || !data || data.success !== true || !data.enquiry) {
      return {
        success: false,
        message:
          typeof data?.message === 'string'
            ? data.message
            : 'No matching enquiry was found.',
        errors:
          data?.errors && typeof data.errors === 'object'
            ? (data.errors as Record<string, string>)
            : undefined,
      };
    }

    return {
      success: true,
      enquiry: data.enquiry as EnquiryStatusSnapshot,
    };
  } catch {
    return {
      success: false,
      message: 'Unable to reach the status verification service right now.',
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}
