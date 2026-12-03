import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, Send, X } from 'lucide-react';
import {
  CONTACT_DETAILS,
  ENQUIRY_TYPES,
  REGIONS,
} from '../config/siteConfig.ts';
import type { EnquiryRegion, EnquiryType } from '../config/siteConfig.ts';
import {
  submitContactEnquiry,
  validateContactFormClient,
} from '../services/contactService.ts';
import type { ContactFormPayload, ContactSubmissionResult } from '../services/contactService.ts';
import { Button } from './Button.tsx';

export interface ConfiguredScopeNote {
  technicalContext: string;
  suggestedMessage: string;
  nonce: number;
}

interface ContactFormProps {
  preselectedEnquiryType?: EnquiryType | '';
  preselectedRegion?: EnquiryRegion | '';
  configuredScope?: ConfiguredScopeNote | null;
}

const INITIAL_VALUES: ContactFormPayload = {
  fullName: '',
  email: '',
  company: '',
  role: '',
  enquiryType: '',
  region: '',
  message: '',
  technicalContext: '',
  website: '',
};

export function ContactForm({
  preselectedEnquiryType = '',
  preselectedRegion = '',
  configuredScope = null,
}: ContactFormProps) {
  const formId = useId();
  const [values, setValues] = useState<ContactFormPayload>({
    ...INITIAL_VALUES,
    enquiryType: preselectedEnquiryType,
    region: preselectedRegion,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<ContactSubmissionResult | null>(null);

  useEffect(() => {
    if (preselectedEnquiryType) {
      setValues((prev) => ({ ...prev, enquiryType: preselectedEnquiryType }));
      setFieldErrors((prev) => {
        if (!prev.enquiryType) return prev;
        const next = { ...prev };
        delete next.enquiryType;
        return next;
      });
    }
  }, [preselectedEnquiryType]);

  useEffect(() => {
    if (preselectedRegion) {
      setValues((prev) => ({ ...prev, region: preselectedRegion }));
    }
  }, [preselectedRegion]);

  useEffect(() => {
    if (!configuredScope) return;
    setValues((prev) => ({
      ...prev,
      technicalContext: configuredScope.technicalContext,
      message: prev.message.trim().length > 0 ? prev.message : configuredScope.suggestedMessage,
    }));
  }, [configuredScope]);

  const updateField = <K extends keyof ContactFormPayload>(
    key: K,
    value: ContactFormPayload[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const clientErrors = validateContactFormClient(values);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setSubmissionResult({
        success: false,
        message: 'Please review the highlighted fields before submitting.',
        errors: clientErrors,
      });
      return;
    }

    setSubmitting(true);
    setSubmissionResult(null);

    const result = await submitContactEnquiry(values);
    setSubmitting(false);
    setSubmissionResult(result);

    if (result.success) {
      setFieldErrors({});
      setValues({
        ...INITIAL_VALUES,
        enquiryType: preselectedEnquiryType,
        region: preselectedRegion,
      });
    } else if (result.errors) {
      setFieldErrors(result.errors);
    }
  };

  const inputBaseClass =
    'mt-1.5 block w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0B1424] placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20';

  const getFieldClass = (fieldName: string) =>
    `${inputBaseClass} ${
      fieldErrors[fieldName]
        ? 'border-red-500 focus:border-red-600'
        : 'border-slate-300 focus:border-[#1D4ED8]'
    }`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-busy={submitting}>
      {/* Hidden Honeypot Field for Automated Spam Filtering */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor={`${formId}-website`}>Website URL</label>
        <input
          id={`${formId}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website ?? ''}
          onChange={(e) => updateField('website', e.target.value)}
        />
      </div>

      {/* Submission Status Feedback */}
      {submissionResult ? (
        <div
          role="alert"
          aria-live="polite"
          className={`rounded-xl border p-4 text-sm ${
            submissionResult.success
              ? submissionResult.emailDeliveryStatus === 'sent'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-amber-200 bg-amber-50 text-amber-950'
              : 'border-red-200 bg-red-50 text-red-950'
          }`}
        >
          <div className="flex items-start gap-3">
            {submissionResult.success ? (
              submissionResult.emailDeliveryStatus === 'sent' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              ) : (
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              )
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
            )}

            <div className="space-y-1.5">
              <p className="font-semibold">
                {submissionResult.success
                  ? submissionResult.emailDeliveryStatus === 'sent'
                    ? 'Enquiry Submitted & Advisory Team Notified'
                    : 'Enquiry Recorded — Direct Email Available'
                  : 'Enquiry Could Not Be Submitted'}
              </p>
              <p className="leading-relaxed">{submissionResult.message}</p>
              {submissionResult.reference ? (
                <p className="font-mono text-xs tabular-nums">
                  Reference ID: <span className="font-semibold">{submissionResult.reference}</span>
                </p>
              ) : null}
              {!submissionResult.success || submissionResult.emailDeliveryStatus !== 'sent' ? (
                <p className="pt-1 text-xs">
                  Direct email:{' '}
                  <a
                    href={`mailto:${CONTACT_DETAILS.email}`}
                    className="font-semibold underline underline-offset-2"
                  >
                    {CONTACT_DETAILS.email}
                  </a>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {values.technicalContext ? (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-[#0B1424]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-[#1D4ED8]">Attached Configured Scope</p>
              <p className="mt-1 leading-relaxed text-slate-700">{values.technicalContext}</p>
            </div>
            <button
              type="button"
              onClick={() => updateField('technicalContext', '')}
              aria-label="Remove attached scope framing"
              className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-slate-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor={`${formId}-fullName`}
            className="block text-sm font-semibold text-[#0B1424]"
          >
            Full Name <span className="text-red-600" aria-hidden="true">*</span>
          </label>
          <input
            id={`${formId}-fullName`}
            name="fullName"
            type="text"
            required
            autoComplete="name"
            disabled={submitting}
            value={values.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? `${formId}-fullName-error` : undefined}
            placeholder="Alex Morgan"
            className={getFieldClass('fullName')}
          />
          {fieldErrors.fullName ? (
            <p id={`${formId}-fullName-error`} className="mt-1.5 text-xs font-medium text-red-600">
              {fieldErrors.fullName}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor={`${formId}-email`} className="block text-sm font-semibold text-[#0B1424]">
            Business Email <span className="text-red-600" aria-hidden="true">*</span>
          </label>
          <input
            id={`${formId}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            disabled={submitting}
            value={values.email}
            onChange={(e) => updateField('email', e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? `${formId}-email-error` : undefined}
            placeholder="name@company.com"
            className={getFieldClass('email')}
          />
          {fieldErrors.email ? (
            <p id={`${formId}-email-error`} className="mt-1.5 text-xs font-medium text-red-600">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor={`${formId}-company`}
            className="block text-sm font-semibold text-[#0B1424]"
          >
            Company <span className="text-red-600" aria-hidden="true">*</span>
          </label>
          <input
            id={`${formId}-company`}
            name="company"
            type="text"
            required
            autoComplete="organization"
            disabled={submitting}
            value={values.company}
            onChange={(e) => updateField('company', e.target.value)}
            aria-invalid={Boolean(fieldErrors.company)}
            aria-describedby={fieldErrors.company ? `${formId}-company-error` : undefined}
            placeholder="Company or Organization"
            className={getFieldClass('company')}
          />
          {fieldErrors.company ? (
            <p id={`${formId}-company-error`} className="mt-1.5 text-xs font-medium text-red-600">
              {fieldErrors.company}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor={`${formId}-role`} className="block text-sm font-semibold text-[#0B1424]">
            Role / Designation <span className="text-xs font-normal text-slate-500">(Optional)</span>
          </label>
          <input
            id={`${formId}-role`}
            name="role"
            type="text"
            autoComplete="organization-title"
            disabled={submitting}
            value={values.role}
            onChange={(e) => updateField('role', e.target.value)}
            aria-invalid={Boolean(fieldErrors.role)}
            aria-describedby={fieldErrors.role ? `${formId}-role-error` : undefined}
            placeholder="VP Infrastructure / CTO / MEP Lead"
            className={getFieldClass('role')}
          />
          {fieldErrors.role ? (
            <p id={`${formId}-role-error`} className="mt-1.5 text-xs font-medium text-red-600">
              {fieldErrors.role}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor={`${formId}-enquiryType`}
            className="block text-sm font-semibold text-[#0B1424]"
          >
            Enquiry Type <span className="text-red-600" aria-hidden="true">*</span>
          </label>
          <select
            id={`${formId}-enquiryType`}
            name="enquiryType"
            required
            disabled={submitting}
            value={values.enquiryType}
            onChange={(e) => updateField('enquiryType', e.target.value as EnquiryType | '')}
            aria-invalid={Boolean(fieldErrors.enquiryType)}
            aria-describedby={fieldErrors.enquiryType ? `${formId}-enquiryType-error` : undefined}
            className={getFieldClass('enquiryType')}
          >
            <option value="">Select enquiry type</option>
            {ENQUIRY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          {fieldErrors.enquiryType ? (
            <p
              id={`${formId}-enquiryType-error`}
              className="mt-1.5 text-xs font-medium text-red-600"
            >
              {fieldErrors.enquiryType}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`${formId}-region`}
            className="block text-sm font-semibold text-[#0B1424]"
          >
            Geographic Region{' '}
            <span className="text-xs font-normal text-slate-500">(Optional)</span>
          </label>
          <select
            id={`${formId}-region`}
            name="region"
            disabled={submitting}
            value={values.region}
            onChange={(e) => updateField('region', e.target.value as EnquiryRegion | '')}
            aria-invalid={Boolean(fieldErrors.region)}
            aria-describedby={fieldErrors.region ? `${formId}-region-error` : undefined}
            className={getFieldClass('region')}
          >
            <option value="">Select target region</option>
            {REGIONS.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
          {fieldErrors.region ? (
            <p id={`${formId}-region-error`} className="mt-1.5 text-xs font-medium text-red-600">
              {fieldErrors.region}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor={`${formId}-message`} className="block text-sm font-semibold text-[#0B1424]">
          Message <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <textarea
          id={`${formId}-message`}
          name="message"
          rows={4}
          required
          disabled={submitting}
          value={values.message}
          onChange={(e) => updateField('message', e.target.value)}
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={fieldErrors.message ? `${formId}-message-error` : undefined}
          placeholder="Share brief context regarding your thermal, power, or facility AI technology or your active site deployment constraints..."
          className={getFieldClass('message')}
        />
        {fieldErrors.message ? (
          <p id={`${formId}-message-error`} className="mt-1.5 text-xs font-medium text-red-600">
            {fieldErrors.message}
          </p>
        ) : null}
      </div>

      <p className="text-xs leading-relaxed text-slate-500">
        Privacy Notice: Submitted enquiry details are used strictly to evaluate and respond to your
        commercial infrastructure enquiry and are retained securely without public exposure.
      </p>

      <div className="pt-1">
        <Button type="submit" variant="primary" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Submitting Enquiry...</span>
            </>
          ) : (
            <>
              <span>Submit Enquiry</span>
              <Send className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
