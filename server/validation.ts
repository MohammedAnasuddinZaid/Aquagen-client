export const ENQUIRY_TYPES = [
  'Technology Innovator / Solution Provider',
  'Data Center Operator / Builder',
  'Strategic Partner',
  'Other',
] as const;

export const REGIONS = [
  'North America',
  'Middle East / GCC',
  'APAC',
  'Other / Global',
] as const;

export const WORKFLOW_STATUSES = [
  'accepted',
  'notified',
  'in_review',
  'qualified',
  'retry_scheduled',
  'requires_manual_followup',
  'archived',
] as const;

export type EnquiryType = (typeof ENQUIRY_TYPES)[number];
export type EnquiryRegion = (typeof REGIONS)[number];
export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number];

export interface NormalizedEnquiryInput {
  fullName: string;
  email: string;
  company: string;
  role: string | null;
  enquiryType: EnquiryType;
  region: EnquiryRegion | null;
  message: string;
  technicalContext: string | null;
}

export type ValidationResult<T = NormalizedEnquiryInput> =
  | {
      ok: true;
      data: T;
    }
  | {
      ok: false;
      status: number;
      message: string;
      errors: Record<string, string>;
    };

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/;
const REFERENCE_PATTERN = /^AQG-\d{8}-[A-F0-9]{6}$/;

function isValidEmailAddress(email: string): boolean {
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return false;
  if (email.includes('..')) return false;
  const [localPart, domainPart] = email.split('@');
  if (!localPart || !domainPart) return false;
  if (localPart.startsWith('.') || localPart.endsWith('.')) return false;
  if (domainPart.startsWith('.') || domainPart.endsWith('.') || domainPart.startsWith('-')) return false;
  return true;
}

function stripSingleLineControlChars(value: string): string {
  return value
    .replace(/[\r\n\t\0\x0B\x0C\x1F\x7F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeMultilineText(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export function validateAndNormalizeEnquiry(rawBody: unknown): ValidationResult<NormalizedEnquiryInput> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return {
      ok: false,
      status: 400,
      message: 'Request payload must be a JSON object.',
      errors: {},
    };
  }

  const body = rawBody as Record<string, unknown>;

  // Honeypot check: bots often populate hidden website/company_url fields
  const honeypotValue = asString(body.website) ?? asString(body.companyUrl);
  if (honeypotValue && honeypotValue.trim().length > 0) {
    return {
      ok: false,
      status: 400,
      message: 'Unable to process this submission.',
      errors: {},
    };
  }

  const errors: Record<string, string> = {};

  const rawFullName = asString(body.fullName);
  const fullName = rawFullName ? stripSingleLineControlChars(rawFullName) : '';
  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Full name must be between 2 and 120 characters.';
  }

  const rawEmail = asString(body.email);
  const email = rawEmail ? stripSingleLineControlChars(rawEmail).toLowerCase() : '';
  if (!email) {
    errors.email = 'Business email is required.';
  } else if (!isValidEmailAddress(email)) {
    errors.email = 'Enter a valid business email address.';
  }

  const rawCompany = asString(body.company);
  const company = rawCompany ? stripSingleLineControlChars(rawCompany) : '';
  if (!company) {
    errors.company = 'Company name is required.';
  } else if (company.length < 2 || company.length > 150) {
    errors.company = 'Company name must be between 2 and 150 characters.';
  }

  let role: string | null = null;
  if (body.role !== undefined && body.role !== null && body.role !== '') {
    const rawRole = asString(body.role);
    if (rawRole === null) {
      errors.role = 'Role / designation must be text.';
    } else {
      const cleanedRole = stripSingleLineControlChars(rawRole);
      if (cleanedRole.length > 120) {
        errors.role = 'Role / designation must be 120 characters or fewer.';
      } else if (cleanedRole.length > 0) {
        role = cleanedRole;
      }
    }
  }

  const rawEnquiryType = asString(body.enquiryType);
  const enquiryTypeTrimmed = rawEnquiryType ? stripSingleLineControlChars(rawEnquiryType) : '';
  if (!enquiryTypeTrimmed) {
    errors.enquiryType = 'Please select an enquiry type.';
  } else if (!ENQUIRY_TYPES.includes(enquiryTypeTrimmed as EnquiryType)) {
    errors.enquiryType = 'Selected enquiry type is not supported.';
  }

  let region: EnquiryRegion | null = null;
  if (body.region !== undefined && body.region !== null && body.region !== '') {
    const rawRegion = asString(body.region);
    if (rawRegion === null) {
      errors.region = 'Geographic region must be text.';
    } else {
      const cleanedRegion = stripSingleLineControlChars(rawRegion);
      if (cleanedRegion.length > 0) {
        if (!REGIONS.includes(cleanedRegion as EnquiryRegion)) {
          errors.region = 'Selected geographic region is not supported.';
        } else {
          region = cleanedRegion as EnquiryRegion;
        }
      }
    }
  }

  const rawMessage = asString(body.message);
  const message = rawMessage ? sanitizeMultilineText(rawMessage) : '';
  if (!message) {
    errors.message = 'Please include brief details about your enquiry.';
  } else if (message.length < 10) {
    errors.message = 'Message must be at least 10 characters.';
  } else if (message.length > 4000) {
    errors.message = 'Message must be 4,000 characters or fewer.';
  }

  let technicalContext: string | null = null;
  if (body.technicalContext !== undefined && body.technicalContext !== null && body.technicalContext !== '') {
    const rawTechnicalContext = asString(body.technicalContext);
    if (rawTechnicalContext === null) {
      errors.technicalContext = 'Technical context must be text.';
    } else {
      const cleanedContext = sanitizeMultilineText(rawTechnicalContext);
      if (cleanedContext.length > 800) {
        errors.technicalContext = 'Technical context must be 800 characters or fewer.';
      } else if (cleanedContext.length > 0) {
        technicalContext = cleanedContext;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      status: 400,
      message: 'Please check the submitted information.',
      errors,
    };
  }

  return {
    ok: true,
    data: {
      fullName,
      email,
      company,
      role,
      enquiryType: enquiryTypeTrimmed as EnquiryType,
      region,
      message,
      technicalContext,
    },
  };
}

export function validateStatusLookupInput(
  rawBody: unknown
): ValidationResult<{ reference: string; email: string }> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return {
      ok: false,
      status: 400,
      message: 'Request payload must be a JSON object.',
      errors: {},
    };
  }

  const body = rawBody as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const rawRef = asString(body.reference);
  const reference = rawRef ? stripSingleLineControlChars(rawRef).toUpperCase() : '';
  if (!reference) {
    errors.reference = 'Reference ID is required.';
  } else if (!REFERENCE_PATTERN.test(reference)) {
    errors.reference = 'Enter a valid reference ID (e.g. AQG-20261203-AB12CD).';
  }

  const rawEmail = asString(body.email);
  const email = rawEmail ? stripSingleLineControlChars(rawEmail).toLowerCase() : '';
  if (!email) {
    errors.email = 'Business email is required.';
  } else if (!isValidEmailAddress(email)) {
    errors.email = 'Enter the business email address used during submission.';
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      status: 400,
      message: 'Please provide both a valid Reference ID and Business Email.',
      errors,
    };
  }

  return {
    ok: true,
    data: { reference, email },
  };
}

export function validateAdminPasscodeInput(
  rawBody: unknown,
  options: { isInitialSetup?: boolean } = {}
): ValidationResult<{ passcode: string }> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return {
      ok: false,
      status: 400,
      message: 'Request payload must be a JSON object.',
      errors: {},
    };
  }

  const body = rawBody as Record<string, unknown>;
  const rawPasscode = asString(body.passcode);
  const passcode = rawPasscode ? rawPasscode.trim() : '';

  if (!passcode) {
    return {
      ok: false,
      status: 400,
      message: 'Passcode is required.',
      errors: { passcode: 'Passcode is required.' },
    };
  }

  if (options.isInitialSetup && passcode.length < 8) {
    return {
      ok: false,
      status: 400,
      message: 'Passcode must be at least 8 characters.',
      errors: { passcode: 'Passcode must be at least 8 characters.' },
    };
  }

  if (passcode.length > 128) {
    return {
      ok: false,
      status: 400,
      message: 'Passcode must be 128 characters or fewer.',
      errors: { passcode: 'Passcode must be 128 characters or fewer.' },
    };
  }

  return { ok: true, data: { passcode } };
}

export function validateAdminPatchInput(
  rawBody: unknown
): ValidationResult<{ processingStatus?: WorkflowStatus; advisoryNotes?: string | null }> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return {
      ok: false,
      status: 400,
      message: 'Request payload must be a JSON object.',
      errors: {},
    };
  }

  const body = rawBody as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const result: { processingStatus?: WorkflowStatus; advisoryNotes?: string | null } = {};

  if (body.processingStatus !== undefined) {
    const rawStatus = asString(body.processingStatus);
    const trimmedStatus = rawStatus ? stripSingleLineControlChars(rawStatus) : '';
    if (!WORKFLOW_STATUSES.includes(trimmedStatus as WorkflowStatus)) {
      errors.processingStatus = 'Invalid workflow status value.';
    } else {
      result.processingStatus = trimmedStatus as WorkflowStatus;
    }
  }

  if (body.advisoryNotes !== undefined) {
    if (body.advisoryNotes === null || body.advisoryNotes === '') {
      result.advisoryNotes = null;
    } else {
      const rawNotes = asString(body.advisoryNotes);
      if (rawNotes === null) {
        errors.advisoryNotes = 'Advisory notes must be text.';
      } else {
        const cleanedNotes = sanitizeMultilineText(rawNotes);
        if (cleanedNotes.length > 2000) {
          errors.advisoryNotes = 'Advisory notes must be 2,000 characters or fewer.';
        } else {
          result.advisoryNotes = cleanedNotes || null;
        }
      }
    }
  }

  if (result.processingStatus === undefined && result.advisoryNotes === undefined && Object.keys(errors).length === 0) {
    return {
      ok: false,
      status: 400,
      message: 'Provide processingStatus or advisoryNotes to update.',
      errors: {},
    };
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      status: 400,
      message: 'Invalid update parameters.',
      errors,
    };
  }

  return { ok: true, data: result };
}
